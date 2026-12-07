// Checks that look at the local page on its own (plus live for accessibility): accessibility,
// console and network, broken links, editor coverage. Same result shape as checks.mjs.
import { normText, normUrl } from './normalize.mjs';
import { table, plural } from './md.mjs';
import { sleep } from './browser.mjs';

const result = (id, title, status, headline, stats, md, data) => ({ id, title, status, headline, stats, md, data });
const IMPACT = ['critical', 'serious', 'moderate', 'minor'];

/* ---------- accessibility (axe-core) ---------- */
export function checkA11y(live, local, cfg) {
  const failOn = new Set(cfg.axeFailImpacts);
  const rows = [];
  const details = [];
  const stats = {};
  let newFail = 0;
  let newAny = 0;
  let already = 0;
  const data = {};
  for (const vp of cfg.viewports) {
    const L = (live[vp.name] || []);
    const R = (local[vp.name] || []);
    const lm = new Map(L.map((v) => [v.id, v]));
    data[vp.name] = [];
    for (const v of R.sort((a, b) => IMPACT.indexOf(a.impact) - IMPACT.indexOf(b.impact))) {
      const l = lm.get(v.id);
      const isNew = !l || v.nodes.length > l.nodes.length;
      if (isNew) { newAny++; if (failOn.has(v.impact)) newFail++; } else already++;
      rows.push([`${vp.width}px`, v.impact, v.id, v.nodes.length, l ? l.nodes.length : 0, isNew ? 'NEW' : 'already on live', v.help]);
      data[vp.name].push({ id: v.id, impact: v.impact, local: v.nodes.length, live: l ? l.nodes.length : 0, isNew, nodes: v.nodes.slice(0, 10) });
      if (isNew) details.push(`**${vp.width}px, ${v.impact}: ${v.id}** (${v.help}) ${v.helpUrl}\n\n` + table(['Element', 'HTML'], v.nodes.slice(0, 8).map((n) => [n.target, n.html]), 260));
    }
    stats[vp.name] = { violations: R.length, onLive: L.length };
  }
  const status = newFail ? 'fail' : rows.length ? 'warn' : 'pass';
  const headline = [
    rows.length ? `${rows.length} accessibility problems on the new page (${newAny} new or worse than live, ${already} already on live).` : 'axe-core found no accessibility problems.',
    newFail ? `${newFail} of the new ones are ${[...failOn].join(' or ')}.` : 'None of the new ones are serious or critical.',
  ];
  let md = `axe-core scan of the whole page at ${cfg.viewports.map((v) => v.width).join(' and ')} px, on live and local. A problem is "NEW" when live does not have it or has fewer affected elements. Only new ${[...failOn].join('/')} problems fail the check.\n\n`;
  md += rows.length ? table(['Width', 'Impact', 'Rule', 'Local elements', 'Live elements', 'Status', 'What it means'], rows, 200) : 'No problems.\n';
  if (details.length) md += `\n#### New problems in detail\n\n${details.join('\n')}`;
  return result('a11y', 'Accessibility (axe-core)', status, headline, { new: newAny, newSeriousOrCritical: newFail, alreadyOnLive: already }, md, data);
}

/* ---------- console and network ---------- */
export function checkConsole(entries, cfg) {
  const reqRe = cfg.ignoreRequestPatterns.map((p) => new RegExp(p));
  const conRe = cfg.ignoreConsolePatterns.map((p) => new RegExp(p));
  const seen = new Set();
  const bad = [];
  const ignored = [];
  for (const e of entries) {
    const key = `${e.kind}|${e.text}|${e.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ign = e.url && reqRe.some((r) => r.test(e.url)) || conRe.some((r) => r.test(e.text)) || (e.kind === 'console error' && /Failed to load resource/.test(e.text) && e.url && reqRe.some((r) => r.test(e.url)));
    (ign ? ignored : bad).push(e);
  }
  const status = bad.length ? 'fail' : 'pass';
  const headline = [bad.length ? `${plural(bad.length, 'console error or failed request')} on the new page.` : 'No console errors and no failed requests.', ...(ignored.length ? [`${ignored.length} known dev-only ones were ignored.`] : [])];
  let md = bad.length ? table(['What', 'Detail', 'Address', 'Width'], bad.map((e) => [e.kind, e.text, e.url, e.viewport]), 300) : 'Clean.\n';
  if (ignored.length) md += `\n<details><summary>Ignored dev-only entries (${ignored.length})</summary>\n\n${table(['What', 'Address'], ignored.map((e) => [e.kind, e.url || e.text]), 200)}\n</details>\n`;
  return result('console', 'Console and network (new page)', status, headline, { problems: bad.length, ignored: ignored.length }, md, { bad, ignored });
}

/* ---------- broken links and images ---------- */
async function probe(request, url, timeout = 20000) {
  let r = null;
  try { r = await request.fetch(url, { method: 'HEAD', timeout, failOnStatusCode: false }); } catch { /* fall back to GET */ }
  if (!r || r.status() >= 400) {
    try { r = await request.fetch(url, { method: 'GET', timeout, failOnStatusCode: false }); } catch (e) { return { status: 0, error: String(e.message).split('\n')[0] }; }
  }
  return { status: r.status() };
}

export async function checkBrokenLinks(local, cfg, hosts, ctxLocal, ctxLive, log) {
  const lh = new URL(cfg.localOrigin).host;
  const pageUrl = local.url;
  const mine = (raw) => {
    if (!raw || /^(#|mailto:|tel:|javascript:|data:)/i.test(raw.trim())) return null;
    try { const u = new URL(raw, pageUrl); return u.host === lh ? u : null; } catch { return null; }
  };
  const links = new Map();
  const images = new Map();
  for (const l of local.all.links) { const u = mine(l.raw); if (u) { u.hash = ''; links.set(u.pathname + u.search, u.href); } }
  for (const i of local.all.images) { const u = mine(i.src); if (u) images.set(u.pathname + u.search, u.href); }
  const run = async (map, kind) => {
    const entries = [...map.entries()];
    const out = [];
    let i = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (i < entries.length) {
        const [path, href] = entries[i++];
        out.push({ kind, path, href, ...(await probe(ctxLocal.request, href)) });
      }
    }));
    return out;
  };
  log(`  checking ${links.size} links and ${images.size} images on local`);
  const checked = [...(await run(links, 'link')), ...(await run(images, 'image'))];
  const broken = checked.filter((c) => c.status === 0 || c.status >= 400);
  const notConverted = [];
  const failed = [];
  for (const b of broken) {
    if (b.kind === 'link') {
      await sleep(cfg.linkCheckDelayMs);
      const live = await probe(ctxLive.request, cfg.liveOrigin + b.path);
      b.live = live.status;
      if (live.status === 200) notConverted.push(b); else failed.push(b);
    } else failed.push(b);
  }
  const status = failed.length ? 'fail' : notConverted.length ? 'warn' : 'pass';
  const headline = [
    `${checked.length - broken.length} of ${checked.length} site links and images on the new page answer.`,
    failed.length ? `${failed.length} are broken (not on live either, or an image).` : 'None are broken.',
    ...(notConverted.length ? [`${notConverted.length} links go to pages that are not converted yet (live has them).`] : []),
  ];
  let md = `Every site-relative link and image on the new page was requested once (HEAD, then GET). A link that fails here but answers 200 on the live site counts as "not converted yet", which is only a warning.\n`;
  if (failed.length) md += `\n#### Broken (${failed.length})\n\n` + table(['Type', 'Path', 'Local answer', 'Live answer'], failed.map((b) => [b.kind, b.path, b.status || b.error, b.live ?? '-']), 300);
  if (notConverted.length) md += `\n#### Not converted yet (${notConverted.length})\n\n` + table(['Path', 'Local answer', 'Live answer'], notConverted.map((b) => [b.path, b.status || b.error, b.live]), 300);
  return result('broken-links', 'Broken links and images (new page)', status, headline, { checked: checked.length, broken: failed.length, notConverted: notConverted.length }, md, { failed, notConverted });
}

/* ---------- editor coverage ---------- */
export function checkEditor(local, cfg) {
  const e = local.editor;
  if (!e || !e.fieldCount) {
    return result('editor', 'Editor coverage (data-ms-field)', 'skip', [`No ${cfg.editorFieldAttr} bindings found, so there is nothing to check (the built site has none; use the dev server).`], {}, 'Skipped.\n', {});
  }
  const uniq = (arr, k) => { const m = new Map(); for (const x of arr) { const key = k(x); const t = m.get(key); if (t) t.count++; else m.set(key, { ...x, count: 1 }); } return [...m.values()]; };
  const text = uniq(e.unboundText.map((t) => ({ ...t, text: normText(t.text) })).filter((t) => t.text), (t) => t.text + '|' + t.section);
  const imgs = uniq(e.unboundImages, (i) => i.src);
  const links = uniq(e.unboundLinks.map((l) => ({ ...l, text: normText(l.text) })), (l) => l.text + '|' + l.href);
  const bad = text.length + imgs.length + links.length;
  const status = bad ? (cfg.editorUnboundFails ? 'fail' : 'warn') : 'pass';
  const kinds = Object.entries(e.kinds).map(([k, v]) => `${k} ${v}`).join(', ');
  const headline = [
    `${e.fieldCount} editable fields on the page (${kinds}).`,
    bad ? `${text.length} text blocks, ${imgs.length} images and ${links.length} links have no editable field, so they cannot be changed in the editor.` : 'Every text block, image and link in main is editable.',
  ];
  let md = `Counted ${e.fieldCount} elements with ${e.attr}. In main: ${e.textBlocks} text blocks, ${e.images} images, ${e.links} links.\n`;
  if (text.length) md += `\n#### Text with no editable field (${text.length})\n\n` + table(['Section', 'Text'], text.map((t) => [t.section === '' ? '-' : t.section, t.text + (t.count > 1 ? ` (x${t.count})` : '')]), 400);
  if (imgs.length) md += `\n#### Images with no editable field (${imgs.length})\n\n` + table(['Section', 'Image'], imgs.map((i) => [i.section || '-', i.src]), 300);
  if (links.length) md += `\n#### Links with no editable field (${links.length})\n\n` + table(['Section', 'Text', 'Target'], links.map((l) => [l.section || '-', l.text, l.href]), 300);
  return result('editor', 'Editor coverage (data-ms-field)', status, headline, { fields: e.fieldCount, textBlocks: e.textBlocks, unboundText: text.length, unboundImages: imgs.length, unboundLinks: links.length }, md, { text, imgs, links });
}
