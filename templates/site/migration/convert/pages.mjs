// WordPress pages -> src/content/pages/<slug>.json (pages made of sections). Run:
//   node migration/convert/pages.mjs /                 (one page by its uri)
//   node migration/convert/pages.mjs / /about-us/      (several)
//   node migration/convert/pages.mjs --all             (every page in the export files)
//   node migration/convert/pages.mjs / --dry           (print what it would write, write nothing)
//   node migration/convert/pages.mjs / --partial       (development only: write what converts, list the rest, exit 1)
//   node migration/convert/pages.mjs / --force         (replace a page even if it was edited in Markstage)
//
// How it works: the page `content` (WordPress block HTML, from migration/export/*.json made by export_content.py) is
// split into its top-level sections (SECTION_ROOT_CLASSES in ../config.mjs). Each section type has a converter in
// migration/convert/sections/<type>.mjs exporting
//   match(el)            -> true when this element is that section (by its classes)
//   convert(el, ctx)     -> the section's `value` object (fields as in src/components/sections/<type>/schema.ts)
// The file name is the section type, the same as the folder name in src/components/sections/.
// The converter fails loudly. A section no converter claims, and any other block of the page that has text or a
// picture and is neither a section nor known page furniture (SKIP_BLOCKS in ../config.mjs, each with a reason),
// stops the run and is listed with its classes and first words: no silent drop and no raw-HTML fallback, because
// every field must be editable in Markstage. What was skipped on purpose is printed too, with its reason.
//
// Pictures are downloaded once (lib/media.mjs), then every picture gets its real width and height from the file
// (lib/sizes.mjs), so pages do not jump while pictures load.
//
// Never overwrites a page edited in Markstage unless --force is given: the page's file is compared with what the
// converter last wrote (kept in STAMP_DIR).
//
// ADAPT: seoOf() for your SEO plugin, and the page fields at "const page = {...}" to match your page schema
// (src/lib/cms/schemas.ts).
import fs from 'node:fs/promises';
import path from 'node:path';
import { flush } from '../lib/media.mjs';
import { sizeImages } from '../lib/sizes.mjs';
import { ctxFor } from '../lib/html.mjs';
import { parse, splitPage, skippedSummary } from '../lib/split.mjs';
import { SECTION_ROOT_CLASSES, SKIP_BLOCKS, EXPORT_FILES, PAGES_DIR, STAMP_DIR } from '../config.mjs';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const force = args.includes('--force');
const partial = args.includes('--partial');
const all = args.includes('--all');
let uris = args.filter((a) => !a.startsWith('--'));
if (!uris.length && !all) { console.error('usage: node migration/convert/pages.mjs <uri> [...] | --all  [--dry] [--force] [--partial]'); process.exit(2); }

// section converters register themselves by file name
const convDir = path.join(ROOT, 'migration/convert/sections');
const converters = [];
for (const f of (await fs.readdir(convDir)).filter((f) => f.endsWith('.mjs') && !f.startsWith('_')).sort()) {
  const mod = await import(path.join(convDir, f));
  converters.push({ kind: path.basename(f, '.mjs'), ...mod });
}

const nodes = [];
for (const f of EXPORT_FILES) {
  const data = JSON.parse(await fs.readFile(path.join(ROOT, 'migration/export', f), 'utf8'));
  nodes.push(...(Array.isArray(data) ? data : data.data?.pages?.nodes ?? []));
}
if (all) uris = nodes.map((n) => n.uri);

/** ADAPT: the SEO fields your plugin exports (this is Rank Math's shape from export_content.py). */
function seoOf(wp) {
  const seo = wp.seo ?? {};
  return {
    title: seo.title ?? '',
    description: seo.description ?? '',
    robots: seo.robots ?? [],
    focusKeywords: seo.focusKeywords ? String(seo.focusKeywords).split(',').map((s) => s.trim()).filter(Boolean) : [],
    ...(seo.breadcrumbTitle ? { breadcrumbTitle: seo.breadcrumbTitle } : {}),
  };
}

/**
 * Stored JSON-LD minus what the site builds from fields itself. Example: the FAQ section builds FAQPage from its
 * own questions, so a stored FAQPage would be a second, drifting copy (Google may flag duplicates).
 * Use it if your pages keep a JSON-LD graph in WordPress: extraJsonLd: stripBuilt(raw).
 */
export function stripBuilt(raw, built = ['FAQPage']) {
  const json = JSON.parse(raw.trim().replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, ''));
  if (Array.isArray(json['@graph'])) json['@graph'] = json['@graph'].filter((n) => !built.includes(n['@type']));
  return JSON.stringify(json, null, 2);
}

let failures = 0;
const pending = []; // written once the pictures are on disk (their sizes are read from the files)
for (const uri of uris) {
  const wp = nodes.find((n) => n.uri === uri);
  if (!wp) { console.error(`no WordPress item with uri ${uri}`); failures++; continue; }
  const root = parse(wp.content ?? '', { comment: false });
  root.querySelectorAll('style, script').forEach((e) => e.remove());
  const sections = [];
  const { sections: els, skipped, unknown } = splitPage(root, { rootClasses: SECTION_ROOT_CLASSES, skip: SKIP_BLOCKS });
  // everything the splitter did not recognise is a problem (nothing is dropped quietly)
  const problems = unknown.map((u) => `not recognised: ${u}`);
  if (skipped.length) console.log(`${uri}: left out on purpose (SKIP_BLOCKS): ${skippedSummary(skipped)}`);
  els.forEach((el, i) => {
    const conv = converters.find((c) => c.match(el));
    if (!conv) {
      problems.push(`#${i} [${el.getAttribute('class')}] "${el.text.replace(/\s+/g, ' ').trim().slice(0, 80)}"`);
      return;
    }
    try {
      sections.push({ discriminant: conv.kind, value: conv.convert(el, ctxFor(conv.kind, i)) });
    } catch (e) {
      problems.push(`#${i} ${conv.kind}: ${e.message}`);
    }
  });
  if (!sections.length && !problems.length) problems.push('no sections found (check SECTION_ROOT_CLASSES in migration/config.mjs)');
  if (problems.length) {
    console.error(`${uri}: ${problems.length} block(s) not converted:\n  ` + problems.join('\n  '));
    failures++;
    if (!partial) continue;
  }
  // ADAPT: the page fields of your page schema
  const page = {
    title: wp.title,
    uri: wp.uri,
    draft: false,
    wpId: wp.databaseId,
    modified: wp.modified,
    seo: seoOf(wp),
    sections,
  };
  const slug = uri === '/' ? 'home' : uri.replace(/^\/|\/$/g, '').replace(/\//g, '--');
  const out = path.join(ROOT, PAGES_DIR, `${slug}.json`);
  if (dry) { console.log(`${uri} -> ${path.relative(ROOT, out)}: ${sections.map((s) => s.discriminant).join(', ')}`); continue; }
  const stamp = path.join(ROOT, STAMP_DIR, `${slug}.json`);
  try {
    const [cur, last] = await Promise.all([fs.readFile(out, 'utf8'), fs.readFile(stamp, 'utf8')]);
    if (cur !== last && !force) { console.error(`${uri}: ${path.relative(ROOT, out)} was edited since the last conversion; --force to replace`); failures++; continue; }
  } catch { /* first conversion */ }
  pending.push({ uri, out, stamp, page });
}
if (!dry) {
  const m = await flush();
  console.log(`media: ${m.queued} used, ${m.downloaded} downloaded${m.failed.length ? `, FAILED ${m.failed.length}:\n  ${m.failed.join('\n  ')}` : ''}`);
  if (m.failed.length) failures++;
  for (const { uri, out, stamp, page } of pending) {
    const missing = [];
    const sized = await sizeImages(page, missing);
    if (missing.length) { console.error(`${uri}: no size for ${missing.length} picture(s):\n  ${[...new Set(missing)].join('\n  ')}`); failures++; }
    const json = JSON.stringify(sized, null, 2) + '\n';
    await fs.mkdir(path.dirname(out), { recursive: true });
    await fs.mkdir(path.dirname(stamp), { recursive: true });
    await fs.writeFile(out, json);
    await fs.writeFile(stamp, json);
    console.log(`${uri} -> ${path.relative(ROOT, out)} (${page.sections.length} sections: ${page.sections.map((s) => s.discriminant).join(', ')})`);
  }
}
process.exit(failures ? 1 : 0);
