// International SEO check for one page: <html lang>, a canonical that is the page itself, the full hreflang set
// (every market plus x-default), and the same set coming back from every other copy. Works on plain HTML text, so it
// needs no browser. Skipped when `markets` in config.mjs lists fewer than two markets.
//
// What passes:
//   - <html lang> equals the market's code ("en-CA");
//   - the canonical is this page's own address on the live site (unless the page is meant to be canonical elsewhere,
//     or is noindex: those emit no hreflang at all, and the check says so if they do);
//   - hreflang links: one per market and x-default, each pointing at the right address, none duplicated;
//   - every other copy answers 200, is not noindex, is its own canonical and lists the SAME set (both ways);
//   - og:locale matches the market.
import { table, plural } from './md.mjs';

const result = (id, title, status, headline, stats, md, data) => ({ id, title, status, headline, stats, md, data });

const attr = (tag, name) => new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)?.slice(1).find((x) => x !== undefined);

/** Reads what the check needs from an HTML page: lang, canonical, robots, hreflang links, og:locale. */
export function parseHead(html) {
  const head = /<head\b[\s\S]*?<\/head>/i.exec(html)?.[0] ?? html;
  const tags = (re) => [...head.matchAll(re)].map((m) => m[0]);
  const links = tags(/<link\b[^>]*>/gi);
  const metas = tags(/<meta\b[^>]*>/gi);
  const meta = (key, by = 'name') => metas.filter((m) => (attr(m, by) ?? '').toLowerCase() === key).map((m) => attr(m, 'content') ?? '');
  const htmlTag = /<html\b[^>]*>/i.exec(html)?.[0] ?? '';
  return {
    lang: attr(htmlTag, 'lang') ?? '',
    canonical: links.filter((l) => (attr(l, 'rel') ?? '').toLowerCase().split(/\s+/).includes('canonical')).map((l) => attr(l, 'href') ?? ''),
    hreflang: links.filter((l) => (attr(l, 'rel') ?? '').toLowerCase().split(/\s+/).includes('alternate') && attr(l, 'hreflang')).map((l) => ({ hreflang: attr(l, 'hreflang'), href: attr(l, 'href') ?? '' })),
    robots: meta('robots').join(',').toLowerCase(),
    ogLocale: meta('og:locale', 'property')[0] ?? '',
  };
}

const pathOf = (u, base) => { try { const x = new URL(u, base); return x.pathname + x.search; } catch { return u; } };

/** The locale a path belongs to: longest folder prefix first, else the root market. */
export function marketOf(markets, path) {
  const prefixed = markets.filter((m) => m.prefix).sort((a, b) => b.prefix.length - a.prefix.length);
  return prefixed.find((m) => path === m.prefix || path.startsWith(`${m.prefix}/`)) ?? markets.find((m) => !m.prefix) ?? markets[0];
}
const baseOf = (markets, path) => { const m = marketOf(markets, path); return m.prefix ? path.slice(m.prefix.length) || '/' : path; };
const inMarket = (markets, m, path) => `${m.prefix}${baseOf(markets, path)}`;

/** Expected hreflang set of a page (every market, then x-default) as [hreflang, path] pairs. */
export function expectedSet(markets, xDefault, path) {
  const x = markets.find((m) => m.code === xDefault) ?? markets.find((m) => !m.prefix) ?? markets[0];
  return [...markets.map((m) => [m.code, inMarket(markets, m, path)]), ['x-default', inMarket(markets, x, path)]];
}

const sameSet = (a, b) => a.length === b.length && a.every(([k, v]) => b.some(([k2, v2]) => k === k2 && v === v2));

/**
 * Checks one page. `fetchHtml(path)` returns { status, html }. `cfg` needs markets, xDefault, liveOrigin
 * (and optionally canonicalOrigin). Returns a result in the same shape as the other checks.
 */
export async function checkHreflang({ path, cfg, fetchHtml }) {
  const markets = (cfg.markets ?? []).map((m) => ({ ...m, prefix: (m.prefix ?? '').replace(/\/+$/, '') }));
  if (markets.length < 2) return result('hreflang', 'Markets and hreflang', 'skip', ['One market only, nothing to check.'], {}, 'Skipped: `markets` in config.mjs lists fewer than two markets.\n', {});
  const origin = (cfg.canonicalOrigin || cfg.liveOrigin).replace(/\/+$/, '');
  const abs = (p) => origin + p;
  const problems = [];
  const warn = [];
  const bad = (where, msg) => problems.push([where, msg]);
  const copies = [];

  const mine = marketOf(markets, path);
  const here = await fetchHtml(path);
  if (here.status !== 200) return result('hreflang', 'Markets and hreflang', 'fail', [`${path} answered ${here.status}.`], {}, `The page did not answer 200.\n`, {});
  const head = parseHead(here.html);
  const noindex = head.robots.includes('noindex');
  const want = expectedSet(markets, cfg.xDefault, path);
  const ownCanonical = head.canonical.length === 1 && pathOf(head.canonical[0], origin) === path && new URL(head.canonical[0], origin).origin === new URL(origin).origin;
  const canonicalElsewhere = head.canonical.length === 1 && !ownCanonical;

  // 1. html lang, og:locale
  if (head.lang !== mine.code) bad(path, `<html lang> is "${head.lang}", should be "${mine.code}"`);
  if (head.ogLocale && head.ogLocale.replace('_', '-').toLowerCase() !== mine.code.toLowerCase()) bad(path, `og:locale is "${head.ogLocale}", should be "${mine.code.replace('-', '_')}"`);

  // 2. canonical
  if (head.canonical.length !== 1) bad(path, `${plural(head.canonical.length, 'canonical link')} (need exactly one)`);

  // 3. noindex or canonical elsewhere: no hreflang at all
  if (noindex || canonicalElsewhere) {
    if (head.hreflang.length) bad(path, `${noindex ? 'noindex page' : 'page canonical elsewhere'} still lists ${plural(head.hreflang.length, 'hreflang link')}`);
    return finish();
  }

  // 4. the page's own hreflang set
  const have = head.hreflang.map((h) => [h.hreflang, pathOf(h.href, origin)]);
  const dupes = head.hreflang.map((h) => h.hreflang).filter((c, i, a) => a.indexOf(c) !== i);
  if (dupes.length) bad(path, `hreflang listed twice: ${[...new Set(dupes)].join(', ')}`);
  for (const [code, p] of want) {
    const got = have.find(([c]) => c === code);
    if (!got) bad(path, `no hreflang "${code}" (should point at ${abs(p)})`);
    else if (got[1] !== p) bad(path, `hreflang "${code}" points at ${got[1]}, should be ${p}`);
  }
  for (const [code] of have) if (!want.some(([c]) => c === code)) bad(path, `unexpected hreflang "${code}"`);
  for (const h of head.hreflang) if (!/^https?:\/\//i.test(h.href)) bad(path, `hreflang "${h.hreflang}" is not a full address (${h.href})`);

  // 5. every other copy: 200, indexable, own canonical, the same set back
  for (const m of markets.filter((x) => x.code !== mine.code)) {
    const p = inMarket(markets, m, path);
    const r = await fetchHtml(p);
    if (r.status !== 200) { bad(p, `${m.code} copy answers ${r.status}`); copies.push([m.code, p, r.status, '-', '-']); continue; }
    const h = parseHead(r.html);
    if (h.lang !== m.code) bad(p, `<html lang> is "${h.lang}", should be "${m.code}"`);
    if (h.robots.includes('noindex')) bad(p, 'copy is noindex but this page points at it with hreflang');
    if (!(h.canonical.length === 1 && pathOf(h.canonical[0], origin) === p)) bad(p, `copy is not its own canonical (${h.canonical.join(', ') || 'none'})`);
    const back = h.hreflang.map((x) => [x.hreflang, pathOf(x.href, origin)]);
    if (!sameSet(back, want)) bad(p, `lists a different hreflang set than ${path} (${back.length} links; the sets must be identical on every copy)`);
    copies.push([m.code, p, r.status, h.lang, sameSet(back, want) ? 'same set' : 'DIFFERENT']);
  }

  return finish();

  function finish() {
    const status = problems.length ? 'fail' : warn.length ? 'warn' : 'pass';
    const headline = [
      problems.length ? `${plural(problems.length, 'problem')} with markets and hreflang.` : noindex || canonicalElsewhere ? 'This page is noindex or canonical elsewhere and correctly emits no hreflang.' : `${mine.code} page: lang, canonical, ${want.length} hreflang links and ${plural(copies.length, 'other copy', 'other copies')} all agree.`,
    ];
    let md = `Market of this page: ${mine.code}. Expected set: ${want.map(([c, p]) => `${c} ${p}`).join(', ')}.\n`;
    if (problems.length) md += `\n#### Problems\n\n${table(['Page', 'Problem'], problems, 300)}`;
    if (warn.length) md += `\n#### Warnings\n\n${table(['Page', 'Note'], warn, 300)}`;
    if (copies.length) md += `\n#### Other copies\n\n${table(['Market', 'Path', 'Answer', 'html lang', 'hreflang set'], copies, 200)}`;
    return result('hreflang', 'Markets and hreflang', status, headline, { problems: problems.length, copies: copies.length }, md, { problems, warn, want });
  }
}
