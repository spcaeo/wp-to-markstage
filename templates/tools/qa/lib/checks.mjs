// The comparing. Every check takes the facts from the live page and the local page and returns
//   { id, title, status: 'pass'|'warn'|'fail'|'skip', headline: [plain sentences], stats, md, data }
import { normText, normUrl, isInternal, imageStem, diceWords, diffSeq, wordDiff, containsPhrase } from './normalize.mjs';
import { table, code, plural } from './md.mjs';

const uniqueNorm = (arr) => {
  const m = new Map();
  for (const raw of arr) {
    const t = normText(raw);
    // Symbols without letters or digits (a close cross, a tick) are decoration, not content.
    if (t && /[\p{L}\p{N}]/u.test(t)) m.set(t, (m.get(t) || 0) + 1);
  }
  return m;
};
const result = (id, title, status, headline, stats, md, data) => ({ id, title, status, headline, stats, md, data });

/* ---------- text blocks (used for main, header, footer) ---------- */
export function compareBlocks(liveRaw, localRaw, minSim, liveBodyRaw = [], localBodyRaw = []) {
  const live = uniqueNorm(liveRaw);
  const local = uniqueNorm(localRaw);
  const liveRest = [...live.keys()].filter((t) => !local.has(t));
  const localRest = [...local.keys()].filter((t) => !live.has(t));
  const joinedLive = ` ${[...live.keys()].join(' ')} `;
  const joinedLocal = ` ${[...local.keys()].join(' ')} `;

  const restructured = [];
  const stillLive = [];
  const stillLocal = [];
  for (const t of liveRest) {
    if (t.length >= 15 && containsPhrase(joinedLocal, t)) restructured.push({ side: 'live', text: t });
    else stillLive.push(t);
  }
  for (const t of localRest) {
    if (t.length >= 15 && containsPhrase(joinedLive, t)) restructured.push({ side: 'local', text: t });
    else stillLocal.push(t);
  }

  // Text that is not in main but is somewhere else on the other page (for example a popup that moved).
  const bodyLive = uniqueNorm(liveBodyRaw);
  const bodyLocal = uniqueNorm(localBodyRaw);
  const joinedBodyLive = ` ${[...bodyLive.keys()].join(' ')} `;
  const joinedBodyLocal = ` ${[...bodyLocal.keys()].join(' ')} `;
  const movedOut = [];
  const found = (t, set, joined) => set.has(t) || (t.length >= 15 && containsPhrase(joined, t));
  for (const t of [...stillLive]) if (found(t, bodyLocal, joinedBodyLocal)) { movedOut.push({ side: 'live', text: t }); stillLive.splice(stillLive.indexOf(t), 1); }
  for (const t of [...stillLocal]) if (found(t, bodyLive, joinedBodyLive)) { movedOut.push({ side: 'local', text: t }); stillLocal.splice(stillLocal.indexOf(t), 1); }

  const pairs = [];
  for (const a of stillLive) for (const b of stillLocal) {
    const s = diceWords(a, b);
    if (s >= minSim) pairs.push({ a, b, s });
  }
  pairs.sort((x, y) => y.s - x.s);
  const usedA = new Set();
  const usedB = new Set();
  const changed = [];
  for (const p of pairs) {
    if (usedA.has(p.a) || usedB.has(p.b)) continue;
    usedA.add(p.a);
    usedB.add(p.b);
    changed.push({ live: p.a, local: p.b, similarity: Math.round(p.s * 100), diff: wordDiff(p.a, p.b) });
  }
  return {
    liveCount: live.size,
    localCount: local.size,
    same: live.size - liveRest.length,
    missing: stillLive.filter((t) => !usedA.has(t)),
    extra: stillLocal.filter((t) => !usedB.has(t)),
    changed,
    restructured,
    movedOut,
  };
}

function blocksMd(r, who = 'local') {
  let md = '';
  if (r.changed.length)
    md += `\n#### Text that changed (${r.changed.length})\nWords only on the live page are in [-brackets-]. Words only on the ${who} page are in {+braces+}.\n\n` +
      table(['Match', 'Difference'], r.changed.map((c) => [`${c.similarity}%`, c.diff]), 900);
  if (r.missing.length)
    md += `\n#### On the live page, missing on the ${who} page (${r.missing.length})\n\n` + table(['Live text'], r.missing.map((t) => [t]), 900);
  if (r.extra.length)
    md += `\n#### On the ${who} page only, not on the live page (${r.extra.length})\n\n` + table(['Local text'], r.extra.map((t) => [t]), 900);
  if (r.movedOut.length)
    md += `\n#### Text that is outside the main content on the other page (${r.movedOut.length})\nThe text exists on the other page, but not inside main (for example a popup).\n\n` +
      table(['Stands in main on', 'Text'], r.movedOut.map((x) => [x.side === 'live' ? 'live page only' : 'local page only', x.text]), 600);
  if (r.restructured.length)
    md += `\n#### Same words, put together differently (${r.restructured.length}) (information only)\nThe text is on both pages but split or joined differently.\n\n` +
      table(['Where it stands alone', 'Text'], r.restructured.map((x) => [x.side === 'live' ? 'live page' : 'local page', x.text]), 600);
  return md;
}

export function checkContent(live, local, cfg) {
  const r = compareBlocks(live.main.blocks, local.main.blocks, cfg.changedMinSimilarity, live.bodyBlocks, local.bodyBlocks);
  const bad = r.missing.length + r.changed.length;
  const status = bad ? 'fail' : r.extra.length || r.movedOut.length ? 'warn' : 'pass';
  const headline = [
    `${r.same} of ${r.liveCount} text blocks on the live page are the same here.`,
    bad ? `${r.missing.length} are missing and ${r.changed.length} have different words.` : 'Nothing is missing or changed.',
    ...(r.movedOut.length ? [`${r.movedOut.length} more are on the page but outside main (for example in a popup).`] : []),
    ...(r.extra.length ? [`${r.extra.length} text blocks exist only here (not on the live page).`] : []),
  ];
  const md = `Live has ${r.liveCount} different text blocks, local has ${r.localCount}. ${r.same} are identical after cleaning up spaces, quotes and dashes.\n` + blocksMd(r);
  return result('content', 'Content (all visible text in main)', status, headline, { live: r.liveCount, local: r.localCount, same: r.same, missing: r.missing.length, extra: r.extra.length, changed: r.changed.length, restructured: r.restructured.length, outsideMain: r.movedOut.length }, md, r);
}

/* ---------- headings ---------- */
export function checkHeadings(live, local, cfg) {
  const h = (x) => x.main.headings.map((e) => ({ level: e.level, text: normText(e.text) })).filter((e) => e.text);
  const L = h(live);
  const R = h(local);
  const key = (e) => `${e.level}|${e.text}`;
  const ops = diffSeq(L, R, (a, b) => key(a) === key(b));
  const rows = [];
  const missing = [];
  const extra = [];
  const changed = [];
  let dels = [];
  let adds = [];
  const flush = () => {
    const n = Math.min(dels.length, adds.length);
    for (let i = 0; i < n; i++) {
      const a = dels[i];
      const b = adds[i];
      if (a.text === b.text || diceWords(a.text, b.text) >= 0.5) {
        changed.push({ live: a, local: b });
        rows.push([`H${a.level} ${a.text}`, `H${b.level} ${b.text}`, a.text === b.text ? `level changed (H${a.level} to H${b.level})` : `words changed: ${wordDiff(a.text, b.text)}`]);
      } else {
        missing.push(a);
        extra.push(b);
        rows.push([`H${a.level} ${a.text}`, '', 'missing']);
        rows.push(['', `H${b.level} ${b.text}`, 'only on local']);
      }
    }
    for (const a of dels.slice(n)) { missing.push(a); rows.push([`H${a.level} ${a.text}`, '', 'missing']); }
    for (const b of adds.slice(n)) { extra.push(b); rows.push(['', `H${b.level} ${b.text}`, 'only on local']); }
    dels = [];
    adds = [];
  };
  for (const o of ops) {
    if (o.op === 'same') flush();
    else if (o.op === 'del') dels.push(o.a);
    else adds.push(o.b);
  }
  flush();
  // A heading missing from main may still sit elsewhere on the other page (for example a popup).
  const bodyL = new Set((live.bodyHeadings || []).map(normText));
  const bodyR = new Set((local.bodyHeadings || []).map(normText));
  const movedOut = [];
  for (const m of [...missing]) if (bodyR.has(m.text)) { movedOut.push({ side: 'live', ...m }); missing.splice(missing.indexOf(m), 1); }
  for (const m of [...extra]) if (bodyL.has(m.text)) { movedOut.push({ side: 'local', ...m }); extra.splice(extra.indexOf(m), 1); }
  for (const r of rows) {
    const t = (r[0] || r[1]).replace(/^H\d /, '');
    if (movedOut.some((m) => m.text === t) && /^(missing|only on local)$/.test(r[2])) r[2] = 'not in main, but elsewhere on the other page';
  }
  const h1Live = L.filter((e) => e.level === 1).length;
  const h1Local = R.filter((e) => e.level === 1).length;
  const problems = missing.length + changed.length;
  const status = h1Local !== 1 || problems ? 'fail' : extra.length || movedOut.length ? 'warn' : 'pass';
  const headline = [
    `Live has ${L.length} headings, local has ${R.length}. H1 count: live ${h1Live}, local ${h1Local}${h1Local === 1 ? '' : ' (must be exactly 1)'}.`,
    problems || extra.length || movedOut.length ? `${missing.length} missing, ${changed.length} changed, ${extra.length} only on local${movedOut.length ? `, ${movedOut.length} outside main on the other page (for example a popup)` : ''}.` : 'The outline is the same.',
  ];
  let md = `H1 count: live ${h1Live}, local ${h1Local}.\n`;
  if (rows.length) md += '\n' + table(['Live', 'Local', 'What is different'], rows, 300);
  md += `\n<details><summary>Full outline (live | local)</summary>\n\n` +
    table(['Live', 'Local'], Array.from({ length: Math.max(L.length, R.length) }, (_, i) => [L[i] ? `H${L[i].level} ${L[i].text}` : '', R[i] ? `H${R[i].level} ${R[i].text}` : '']), 200) + '\n</details>\n';
  return result('headings', 'Headings outline', status, headline, { live: L.length, local: R.length, h1Live, h1Local, missing: missing.length, extra: extra.length, changed: changed.length, outsideMain: movedOut.length }, md, { live: L, local: R, missing, extra, changed, movedOut });
}

/* ---------- links ---------- */
/** does the link's own path end with a slash (a site link other than the home page)? */
function hasSlash(raw, base) {
  try { const p = new URL(raw, base).pathname.replace(/\/index\.html?$/i, '/'); return p.length > 1 && p.endsWith('/'); } catch { return false; }
}

export function prepLinks(page, links, cfg, hosts) {
  //   // Menu toggles are not links: href="#", javascript:, or a "#something" link that opens or closes something.
  const toggle = (l) => { const r = l.raw.trim(); return r === '#' || /^javascript:/i.test(r) || (r.startsWith('#') && l.toggle); };
  return links.filter((l) => !toggle(l)).map((l) => ({
    text: normText(l.text),
    href: normUrl(l.raw, page.url, hosts),
    internal: isInternal(l.raw, page.url, hosts),
    slash: hasSlash(l.raw, page.url),
    target: l.target.toLowerCase(),
    rel: l.rel.toLowerCase(),
  }));
}

export function compareLinks(L, R, opts = {}) {
  const slashRule = opts.trailingSlash || 'keep';
  const k = (l) => `${l.text}\u0001${l.href}`;
  const mapR = new Map(R.map((l) => [k(l), l]));
  const mapL = new Map(L.map((l) => [k(l), l]));
  let missing = [...mapL.values()].filter((l) => !mapR.has(k(l)));
  let extra = [...mapR.values()].filter((l) => !mapL.has(k(l)));
  const changed = [];
  // same words, different target
  for (const m of [...missing]) {
    const i = extra.findIndex((e) => e.text === m.text);
    if (i >= 0) { changed.push({ kind: 'target', text: m.text, live: m.href, local: extra[i].href }); extra.splice(i, 1); missing = missing.filter((x) => x !== m); }
  }
  // same target, different words
  for (const m of [...missing]) {
    const i = extra.findIndex((e) => e.href === m.href);
    if (i >= 0) { changed.push({ kind: 'text', text: m.text, live: m.text, local: extra[i].text, href: m.href }); extra.splice(i, 1); missing = missing.filter((x) => x !== m); }
  }
  // the same page, but with and without a trailing slash: a URL difference (rule 'keep') or a note (rule 'ignore')
  const slashNotes = [];
  for (const l of mapL.values()) {
    const r = mapR.get(k(l));
    if (!r || !l.internal || !!l.slash === !!r.slash) continue;
    const entry = { kind: 'slash', text: l.text, live: l.href + (l.slash ? '/' : ''), local: r.href + (r.slash ? '/' : '') };
    (slashRule === 'ignore' ? slashNotes : changed).push(entry);
  }
  // new tab / nofollow on external links, matched by target
  const attr = [];
  for (const l of mapL.values()) {
    if (l.internal) continue;
    const r = mapR.get(k(l));
    if (!r) continue;
    const lb = l.target === '_blank';
    const rb = r.target === '_blank';
    const ln = /nofollow|sponsored|ugc/.test(l.rel);
    const rn = /nofollow|sponsored|ugc/.test(r.rel);
    if (lb !== rb) attr.push({ text: l.text, href: l.href, what: `opens in new tab: live ${lb ? 'yes' : 'no'}, local ${rb ? 'yes' : 'no'}` });
    if (ln !== rn) attr.push({ text: l.text, href: l.href, what: `nofollow: live ${ln ? 'yes' : 'no'}, local ${rn ? 'yes' : 'no'}` });
  }
  return { liveCount: mapL.size, localCount: mapR.size, same: mapL.size - missing.length - changed.length, missing, extra, changed, attr, slashNotes };
}

export function linksMd(r) {
  let md = '';
  if (r.missing.length) md += `\n#### On the live page, missing on local (${r.missing.length})\n\n` + table(['Link text', 'Live target'], r.missing.map((l) => [l.text || '(no text)', l.href]), 300);
  if (r.changed.length) md += `\n#### Changed (${r.changed.length})\n\n` + table(['Link text', 'What changed', 'Live', 'Local'], r.changed.map((c) => [c.text || '(no text)', c.kind === 'target' ? 'goes somewhere else' : c.kind === 'slash' ? 'same page, trailing slash differs (URL difference)' : 'different words', c.live, c.local]), 300);
  if (r.attr.length) md += `\n#### External link settings differ (${r.attr.length})\n\n` + table(['Link text', 'Target', 'Difference'], r.attr.map((a) => [a.text || '(no text)', a.href, a.what]), 300);
  if (r.slashNotes && r.slashNotes.length) md += `\n#### Trailing slash differs, accepted by the rule (${r.slashNotes.length})\n\n` + table(['Link text', 'Live', 'Local'], r.slashNotes.map((c) => [c.text || '(no text)', c.live, c.local]), 300);
  if (r.extra.length) md += `\n#### On local only (${r.extra.length})\n\n` + table(['Link text', 'Local target'], r.extra.map((l) => [l.text || '(no text)', l.href]), 300);
  return md;
}

export function checkLinks(live, local, cfg, hosts) {
  const r = compareLinks(prepLinks(live, live.main.links, cfg, hosts), prepLinks(local, local.main.links, cfg, hosts), cfg);
  const bad = r.missing.length + r.changed.length + r.attr.length;
  const status = bad ? 'fail' : r.extra.length ? 'warn' : 'pass';
  const headline = [
    `${r.same} of ${r.liveCount} different links on the live page are the same here.`,
    bad ? `${r.missing.length} missing, ${r.changed.length} changed, ${r.attr.length} with different new-tab or nofollow settings.` : 'No link is missing or changed.',
    ...(r.extra.length ? [`${r.extra.length} links exist only here.`] : []),
  ];
  const md = `Links are cleaned up first: links to our own hosts (siteHosts in config.mjs) become site paths; a trailing slash only decides whether two links are the same page (trailingSlash in config.mjs). Live: ${r.liveCount} different links, local: ${r.localCount}.\n` + linksMd(r);
  return result('links', 'Links (every href in main)', status, headline, { live: r.liveCount, local: r.localCount, same: r.same, missing: r.missing.length, extra: r.extra.length, changed: r.changed.length, attributes: r.attr.length }, md, r);
}

/* ---------- images ---------- */
export function checkImages(live, local) {
  const prep = (page) => page.main.images.map((i) => ({ stem: imageStem(i.src, page.url), kind: i.kind, alt: i.alt == null ? null : normText(i.alt), src: i.src, broken: i.broken })).filter((i) => i.stem);
  const group = (arr) => {
    const m = new Map();
    for (const i of arr) {
      const e = m.get(i.stem) || { stem: i.stem, kinds: new Set(), alts: new Set(), src: i.src };
      e.kinds.add(i.kind);
      e.alts.add(i.alt == null ? '' : i.alt);
      m.set(i.stem, e);
    }
    return m;
  };
  const L = group(prep(live));
  const R = group(prep(local));
  const missing = [...L.values()].filter((e) => !R.has(e.stem));
  const extra = [...R.values()].filter((e) => !L.has(e.stem));
  const altChanged = [];
  for (const e of L.values()) {
    const r = R.get(e.stem);
    if (!r) continue;
    if (!e.kinds.has('img') || !r.kinds.has('img')) continue;
    const la = [...e.alts].filter((a) => !r.alts.has(a));
    const ra = [...r.alts].filter((a) => !e.alts.has(a));
    if (la.length || ra.length) altChanged.push({ stem: e.stem, live: [...e.alts].join(' / '), local: [...r.alts].join(' / ') });
  }
  const broken = prep(local).filter((i) => i.broken);
  const bad = missing.length + altChanged.length + broken.length;
  const status = bad ? 'fail' : extra.length ? 'warn' : 'pass';
  const headline = [
    `Live has ${L.size} different images, local has ${R.size}.`,
    bad ? `${missing.length} missing, ${altChanged.length} with a different alt text, ${broken.length} broken on local.` : 'No image is missing and alt texts match.',
    ...(extra.length ? [`${extra.length} images exist only here.`] : []),
  ];
  let md = `Images are matched by file name (size suffixes like -300x200, folders, extensions and /_next/image wrappers are ignored). Pictures drawn by CSS are included (bg = background, mask/icon = icon drawn as a mask); alt text is only compared for real img tags.\n`;
  if (missing.length) md += `\n#### On the live page, missing on local (${missing.length})\n\n` + table(['Image', 'Type', 'Live alt', 'Live address'], missing.map((e) => [e.stem, [...e.kinds].join('/'), [...e.alts].join(' / '), e.src]), 300);
  if (altChanged.length) md += `\n#### Alt text changed (${altChanged.length})\n\n` + table(['Image', 'Live alt', 'Local alt'], altChanged.map((e) => [e.stem, e.live, e.local]), 300);
  if (broken.length) md += `\n#### Broken on local (did not load) (${broken.length})\n\n` + table(['Image', 'Address'], broken.map((e) => [e.stem, e.src]), 300);
  if (extra.length) md += `\n#### On local only (${extra.length})\n\n` + table(['Image', 'Type', 'Local alt'], extra.map((e) => [e.stem, [...e.kinds].join('/'), [...e.alts].join(' / ')]), 300);
  return result('images', 'Images (file name and alt text)', status, headline, { live: L.size, local: R.size, missing: missing.length, extra: extra.length, altChanged: altChanged.length, broken: broken.length }, md, { missing, extra, altChanged, broken });
}

/* ---------- SEO / head ---------- */
function ldTypes(blocks) {
  const types = new Map();
  const faq = { questions: 0, hasFaqPage: false };
  const walk = (n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== 'object') return;
    const t = n['@type'];
    for (const x of [].concat(t || [])) {
      types.set(x, (types.get(x) || 0) + 1);
      if (x === 'FAQPage') faq.hasFaqPage = true;
      if (x === 'Question') faq.questions++;
    }
    Object.values(n).forEach(walk);
  };
  const bad = [];
  for (const b of blocks) (b.ok ? walk(b.data) : bad.push(b.error));
  return { types, faq, bad };
}

export function checkSeo(live, local, cfg, hosts) {
  const rows = [];
  const add = (name, a, b, soft = false) => rows.push({ name, live: a ?? '', local: b ?? '', same: (a ?? '') === (b ?? ''), soft });
  add('title', normText(live.title), normText(local.title));
  add('lang', live.lang.toLowerCase(), local.lang.toLowerCase());
  add('meta description', normText(live.meta.description), normText(local.meta.description));
  const robots = (m) => (m ? m.toLowerCase().split(/\s*,\s*/).filter(Boolean).sort().join(', ') : '');
  add('robots', robots(live.meta.robots), robots(local.meta.robots));
  add('canonical', live.canonical ? normUrl(live.canonical, live.url, hosts) : '', local.canonical ? normUrl(local.canonical, local.url, hosts) : '');
  add('og:title', normText(live.meta['og:title']), normText(local.meta['og:title']));
  add('og:description', normText(live.meta['og:description']), normText(local.meta['og:description']));
  add('og:url', live.meta['og:url'] ? normUrl(live.meta['og:url'], live.url, hosts) : '', local.meta['og:url'] ? normUrl(local.meta['og:url'], local.url, hosts) : '');
  add('og:image', imageStem(live.meta['og:image'], live.url), imageStem(local.meta['og:image'], local.url));
  add('og:type', live.meta['og:type'], local.meta['og:type']);
  add('og:site_name', normText(live.meta['og:site_name']), normText(local.meta['og:site_name']));
  add('twitter:card', live.meta['twitter:card'], local.meta['twitter:card']);
  add('twitter:title', normText(live.meta['twitter:title']), normText(local.meta['twitter:title']));
  add('twitter:description', normText(live.meta['twitter:description']), normText(local.meta['twitter:description']));
  add('twitter:image', imageStem(live.meta['twitter:image'], live.url), imageStem(local.meta['twitter:image'], local.url));

  const LL = ldTypes(live.jsonld);
  const LR = ldTypes(local.jsonld);
  const missingTypes = [...LL.types.keys()].filter((t) => !LR.types.has(t));
  const extraTypes = [...LR.types.keys()].filter((t) => !LL.types.has(t));
  const faqRows = [
    ['FAQPage questions in JSON-LD', LL.faq.questions, LR.faq.questions],
    ['FAQ questions shown on the page', live.faqDomCount, local.faqDomCount],
  ];
  const faqBad = LL.faq.questions !== LR.faq.questions || live.faqDomCount !== local.faqDomCount || (LR.faq.hasFaqPage && LR.faq.questions !== local.faqDomCount);

  const diffs = rows.filter((r) => !r.same && (r.live || r.local));
  const jsonBad = LR.bad.length > 0;
  const status = diffs.length || missingTypes.length || faqBad || jsonBad ? 'fail' : extraTypes.length ? 'warn' : 'pass';
  const headline = [
    diffs.length ? `${diffs.length} head fields differ: ${diffs.map((d) => d.name).join(', ')}.` : 'Title, description, canonical, robots, social tags and language match.',
    missingTypes.length ? `JSON-LD types missing locally: ${missingTypes.join(', ')}.` : 'All JSON-LD types from live are here.',
    faqBad ? `FAQ count differs (JSON-LD live ${LL.faq.questions} / local ${LR.faq.questions}, on page live ${live.faqDomCount} / local ${local.faqDomCount}).` : `FAQ questions match (${LL.faq.questions}).`,
  ];
  let md = table(['Field', 'Live', 'Local', 'Result'], rows.filter((r) => r.live || r.local).map((r) => [r.name, r.live, r.local, r.same ? 'same' : 'DIFFERENT']), 300);
  md += `\n#### Structured data (JSON-LD)\n\n` +
    table(['Type', 'Live count', 'Local count'], [...new Set([...LL.types.keys(), ...LR.types.keys()])].sort().map((t) => [t, LL.types.get(t) || 0, LR.types.get(t) || 0]));
  md += `\n` + table(['FAQ', 'Live', 'Local'], faqRows);
  if (jsonBad) md += `\nJSON-LD on local that does not parse: ${LR.bad.join('; ')}\n`;
  if (LL.bad.length) md += `\nJSON-LD on live that does not parse: ${LL.bad.join('; ')}\n`;
  return result('seo', 'SEO and page head', status, headline, { differentFields: diffs.length, missingTypes: missingTypes.length, extraTypes: extraTypes.length, faqMismatch: faqBad ? 1 : 0 }, md, { rows, missingTypes, extraTypes, faq: { live: LL.faq, local: LR.faq, domLive: live.faqDomCount, domLocal: local.faqDomCount } });
}

/* ---------- header / footer / menus ---------- */
export function checkChrome(live, local, cfg, hosts) {
  const parts = [];
  let worst = 'pass';
  const head = [];
  const rank = { pass: 0, warn: 1, fail: 2 };
  const stats = {};
  const data = {};
  for (const area of ['header', 'footer']) {
    const a = live[area];
    const b = local[area];
    if (!a || !b) {
      parts.push(`#### ${area}\n\n${!a ? 'Not found on the live page.' : 'Not found on the local page.'}\n`);
      if (a && !b) { worst = 'fail'; head.push(`The ${area} was not found on the local page.`); }
      continue;
    }
    const lr = compareLinks(prepLinks(live, a.links, cfg, hosts), prepLinks(local, b.links, cfg, hosts), cfg);
    const tr = compareBlocks(a.blocks, b.blocks, cfg.changedMinSimilarity);
    const bad = lr.missing.length + lr.changed.length + lr.attr.length + tr.missing.length + tr.changed.length;
    const st = bad ? 'fail' : lr.extra.length || tr.extra.length ? 'warn' : 'pass';
    if (rank[st] > rank[worst]) worst = st;
    stats[area] = { linksLive: lr.liveCount, linksLocal: lr.localCount, linksMissing: lr.missing.length, linksChanged: lr.changed.length, textMissing: tr.missing.length, textChanged: tr.changed.length };
    head.push(`${area}: ${lr.liveCount} links on live, ${lr.missing.length} missing and ${lr.changed.length} changed here; text: ${tr.missing.length} missing, ${tr.changed.length} changed.`);
    parts.push(`### ${area[0].toUpperCase()}${area.slice(1)} (${st.toUpperCase()})\n\nLinks: live ${lr.liveCount}, local ${lr.localCount}. Text blocks: live ${tr.liveCount}, local ${tr.localCount}.\n${linksMd(lr)}${blocksMd(tr)}`);
    data[area] = { links: lr, text: tr };
    if (area === 'footer') {
      const re = new RegExp(cfg.legalPattern, 'i');
      const legal = (arr) => arr.filter((l) => re.test(l.text) || re.test(l.href));
      const ll = legal(prepLinks(live, a.links, cfg, hosts));
      const lc = legal(prepLinks(local, b.links, cfg, hosts));
      const r = compareLinks(ll, lc, cfg);
      const lbad = r.missing.length + r.changed.length;
      if (lbad && rank.fail > rank[worst]) worst = 'fail';
      head.push(`legal links: ${r.liveCount} on live, ${r.missing.length} missing and ${r.changed.length} changed here.`);
      parts.push(`### Legal links (footer)\n\nLive ${r.liveCount}, local ${r.localCount}.\n` + (lbad || r.extra.length ? linksMd(r) : '\nAll legal links match.\n'));
      data.legal = r;
    }
  }
  return result('chrome', 'Header, footer, menus and legal links', worst, head, stats, parts.join('\n'), data);
}

/* ---------- layout ---------- */
function alignBands(A, B) {
  const sim = (x, y) => {
    const s = diceWords(x.text.slice(0, 4000), y.text.slice(0, 4000));
    return x.heading && x.heading === y.heading ? Math.max(s, 0.9) : s;
  };
  const n = A.length;
  const m = B.length;
  const S = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => sim(A[i], B[j])));
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) {
      let best = Math.max(dp[i + 1][j], dp[i][j + 1]);
      if (S[i][j] >= 0.3) best = Math.max(best, dp[i + 1][j + 1] + S[i][j]);
      dp[i][j] = best;
    }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && S[i][j] >= 0.3 && Math.abs(dp[i][j] - (dp[i + 1][j + 1] + S[i][j])) < 1e-9) { pairs.push([i++, j++]); }
    else if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) pairs.push([i++, null]);
    else pairs.push([null, j++]);
  }
  return pairs;
}

export function checkLayout(layout, cfg) {
  const tol = cfg.layoutTolerancePx;
  const sections = [];
  const stats = {};
  let flagged = 0;
  const data = {};
  const headline = [];
  for (const vp of cfg.viewports) {
    const lv = layout.live[vp.name];
    const rv = layout.local[vp.name];
    if (!lv || !rv) continue;
    const pairs = alignBands(lv.bands, rv.bands);
    const rows = [];
    let prevD = 0;
    let n = 0;
    let maxAbs = 0;
    const recs = [];
    for (const [i, j] of pairs) {
      const a = i == null ? null : lv.bands[i];
      const b = j == null ? null : rv.bands[j];
      const name = (a || b).heading || (a || b).text.slice(0, 40) || (a || b).cls;
      if (!a || !b) {
        flagged++; n++;
        rows.push([name, a ? 'live only' : 'local only', '', '', '', '', 'FLAG']);
        recs.push({ name, onlyOn: a ? 'live' : 'local' });
        continue;
      }
      const dTop = Math.round(b.top - a.top);
      const dH = Math.round(b.height - a.height);
      const shift = dTop - prevD;
      prevD = dTop;
      const flag = Math.abs(dH) > tol || Math.abs(shift) > tol;
      if (flag) { flagged++; n++; }
      maxAbs = Math.max(maxAbs, Math.abs(dH));
      rows.push([name, `${Math.round(a.top)} / ${Math.round(a.height)}`, `${Math.round(b.top)} / ${Math.round(b.height)}`, dTop, dH, shift, flag ? 'FLAG' : 'ok']);
      recs.push({ name, liveTop: Math.round(a.top), liveHeight: Math.round(a.height), localTop: Math.round(b.top), localHeight: Math.round(b.height), dTop, dHeight: dH, newShift: shift, flag });
    }
    const dDoc = Math.round(rv.docHeight - lv.docHeight);
    const dMain = Math.round(rv.mainTop - lv.mainTop);
    stats[vp.name] = { bands: pairs.length, flagged: n, largestHeightDiff: maxAbs, pageHeightDiff: dDoc, mainStartDiff: dMain };
    data[vp.name] = recs;
    headline.push(`At ${vp.width}px: ${n} of ${pairs.length} bands differ by more than ${tol}px (largest height difference ${maxAbs}px, whole page ${dDoc >= 0 ? '+' : ''}${dDoc}px).`);
    sections.push(
      `### ${vp.width}px wide\n\nMain starts at live ${Math.round(lv.mainTop)}px, local ${Math.round(rv.mainTop)}px (difference ${dMain}px). Page height: live ${Math.round(lv.docHeight)}px, local ${Math.round(rv.docHeight)}px (difference ${dDoc}px).\n\n` +
        `Top and height are in px, measured from the top of main. "Top diff" is local minus live and adds up down the page. "New shift" is how much of that top difference appears at this band. A band is flagged when its height difference or its new shift is more than ${tol}px.\n\n` +
        table(['Band', 'Live top / height', 'Local top / height', 'Top diff', 'Height diff', 'New shift', 'Flag'], rows, 120),
    );
  }
  const status = flagged ? 'warn' : 'pass';
  return result('layout', `Layout (bands, flag above ${tol}px)`, status, headline, { flagged, ...Object.fromEntries(Object.entries(stats).map(([k, v]) => [`flagged${k}`, v.flagged])) }, sections.join('\n'), data);
}
