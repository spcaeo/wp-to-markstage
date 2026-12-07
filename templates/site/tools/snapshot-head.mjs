// TEMPLATE. Saves what the built site says to search engines, in a form that diffs well, so a change of tool can be
// proved harmless: run it BEFORE you switch a stop-gap to a Markstage feature, build, run it again AFTER, and diff.
// Every difference must be explained (a missing tag is a bug; a new one needs a reason; a moved one is nothing).
//
//   node tools/snapshot-head.mjs dist /path/to/scratch/before      (keep the folder outside the site)
//   ...switch to the Markstage feature, then: npm run build ...
//   node tools/snapshot-head.mjs dist /path/to/scratch/after
//   diff -r /path/to/scratch/before /path/to/scratch/after
//
// What it writes into <out>:
//   head/<page>.txt   one line per tag of the page's <head>, sorted (so a change of order is not a difference). The
//                     structured data (JSON-LD) is one line per graph node, "jsonld <Type> {...}", so a node that is
//                     missing, doubled or changed shows as its own line.
//   _redirects, robots.txt, sitemap*.xml   copies of the built files, when the build wrote them (redirects sorted).
// Use `--pages /,/services/example/` to take only some pages (default: every page of the built folder).
// Pure Node; reads the built folder as text. It never starts a server or opens a browser.
import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'node-html-parser';

/** The head of one built page as sorted lines (a pure function, tested in test/snapshot-head.test.mjs). */
export function headLines(html) {
  const head = parse(html, { comment: false, blockTextElements: { script: true, style: false } }).querySelector('head');
  if (!head) return ['(no <head>)'];
  const lines = [];
  for (const el of head.childNodes.filter((n) => n.nodeType === 1)) {
    const tag = el.rawTagName?.toLowerCase();
    if (tag === 'script' && /ld\+json/i.test(el.getAttribute('type') ?? '')) {
      let json;
      try { json = JSON.parse(el.text); } catch { lines.push(`jsonld (does not parse) ${el.text.replace(/\s+/g, ' ').trim().slice(0, 200)}`); continue; }
      const nodes = Array.isArray(json?.['@graph']) ? json['@graph'] : Array.isArray(json) ? json : [json];
      for (const n of nodes) lines.push(`jsonld ${[].concat(n?.['@type'] ?? '(no type)').join('+')} ${JSON.stringify(n)}`);
      continue;
    }
    lines.push(el.toString().replace(/\s+/g, ' ').trim());
  }
  return lines.sort();
}

/** `/services/example/index.html` -> `services--example`; the home page -> `home` */
export const slugOf = (rel) => rel.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '').replace(/^\/+|\/+$/g, '').replace(/\//g, '--') || 'home';

async function* htmlFiles(dir, base = dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p, base);
    else if (e.name.endsWith('.html')) yield path.relative(base, p);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--pages');
  const only = at >= 0 ? new Set(args[at + 1].split(',').map((p) => p.trim()).filter(Boolean)) : null;
  const [built, out] = args.filter((a, i) => !a.startsWith('--') && !(at >= 0 && i === at + 1));
  if (!built || !out) { console.error('usage: node tools/snapshot-head.mjs <built-folder> <out-folder> [--pages /,/about/]'); process.exit(2); }
  if (path.resolve(out).startsWith(path.resolve(built) + path.sep)) { console.error('snapshot-head: put <out-folder> outside the built folder'); process.exit(2); }
  await fs.mkdir(path.join(out, 'head'), { recursive: true });
  let pages = 0;
  for await (const rel of htmlFiles(built)) {
    const url = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
    if (only && !only.has(url)) continue;
    const lines = headLines(await fs.readFile(path.join(built, rel), 'utf8'));
    await fs.writeFile(path.join(out, 'head', `${slugOf(rel)}.txt`), lines.join('\n') + '\n');
    pages++;
  }
  const copied = [];
  for (const f of ['_redirects', 'robots.txt', ...(await fs.readdir(built)).filter((n) => /^sitemap.*\.xml$/.test(n))]) {
    try {
      const text = await fs.readFile(path.join(built, f), 'utf8');
      await fs.writeFile(path.join(out, f), f === '_redirects' ? text.split('\n').filter(Boolean).sort().join('\n') + '\n' : text);
      copied.push(f);
    } catch { /* the build did not write it */ }
  }
  console.log(`snapshot-head: ${pages} page head(s)${copied.length ? `, ${copied.join(', ')}` : ''} -> ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) await main();
