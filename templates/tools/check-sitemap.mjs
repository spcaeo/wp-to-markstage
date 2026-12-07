#!/usr/bin/env node
// Final address check: compares the OLD site's list of addresses with the NEW built site (dist/ and its sitemap).
// It fails when a page is lost, when an address differs (even by a trailing slash), when a redirect was not carried
// over, when a noindex page is not noindex any more (or sits in the sitemap), or when an extra market's copy of a
// page is missing or does not list the full hreflang set in the sitemap.
//
//   node tools/check-sitemap.mjs --old inventory/urls.csv --dist dist --site-url https://www.example.com
//   node tools/check-sitemap.mjs --old old-sitemap.xml --old extra-urls.txt --dist dist \
//        --redirects public/_redirects --markets en-US:,en-CA:/en-ca --x-default en-US
//
// --old <file>        the old site's addresses; repeat it. A CSV with a `url` column (the inventory's urls.csv; the
//                     columns status, final_url, robots, seo_robots, in_sitemap are used when present), a sitemap XML
//                     file, or a text file with one address per line. Redirect rules in the inventory's
//                     redirects.csv (`exact:/from/` rows) can be added with --old-redirects.
// --dist <folder>     the built site (default dist)
// --sitemap <file>    the new sitemap (default: dist/sitemap-index.xml, else dist/sitemap-0.xml; an index is followed)
// --site-url <url>    the live address (only used to say when a sitemap uses another host)
// --redirects <file>  the new site's redirects: a Netlify-style _redirects file, a JSON file ({"/from/":"/to/"} or a
//                     list of {from,to}) or a CSV (from,to). Pages written by Astro as a "refresh" page count too.
// --old-redirects <f> the old site's redirect rules (inventory/redirects.csv); only `exact:` rules can be checked
// --markets <list>    the markets as code:folder pairs, root market with an empty folder: en-US:,en-CA:/en-ca
//                     (omit for a one-market site)
// --x-default <code>  the market x-default points at (default: the root market)
// --gone <list>       comma-separated address patterns that are meant to disappear (regular expressions)
// --all               show every problem, not the first 10 of each kind
// --json              print the result as JSON
// Exit code: 0 all good, 1 something is wrong, 2 the check could not run.
//
// The new sitemap normally comes from the Astro sitemap integration (@astrojs/sitemap). For extra markets give it its
// `i18n` option so each entry lists its xhtml:link alternates, and add the x-default link with its `serialize`
// option (the integration does not write x-default by itself; check its docs for the exact option names).
//
// ADAPT: DEFAULT_GONE below (old addresses that are not pages: WordPress internals). Nothing else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Old addresses that are not pages of the site and are allowed to be gone (regular expressions on the path).
export const DEFAULT_GONE = ['^/wp-(json|admin|login|content|includes)', '^/xmlrpc\\.php', '^/feed/?$', '/feed/?$', '^/comments/', '\\?replytocom=', '^/author/.+/feed'];

// ---- readers ----------------------------------------------------------------------------------------------
/** Small CSV reader (quotes, doubled quotes, line breaks inside quotes). Returns an array of row objects. */
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== '')) rows.push(row);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

const decodeXml = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
const isTrue = (v) => /^(true|1|yes|y)$/i.test(String(v ?? '').trim());

/** A sitemap's <url> entries: { loc, alternates: [{hreflang, href}] }, plus the <sitemap> locs of an index. */
export function parseSitemapXml(xml) {
  const urls = [];
  for (const m of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([\s\S]*?)\s*<\/loc>/.exec(m[1])?.[1];
    if (!loc) continue;
    const alternates = [];
    for (const l of m[1].matchAll(/<xhtml:link\b([^>]*)>/g)) {
      const attr = (n) => new RegExp(`\\b${n}\\s*=\\s*"([^"]*)"`).exec(l[1])?.[1];
      if ((attr('rel') ?? 'alternate') === 'alternate' && attr('hreflang')) alternates.push({ hreflang: attr('hreflang'), href: decodeXml(attr('href') ?? '') });
    }
    urls.push({ loc: decodeXml(loc), alternates });
  }
  const children = [...xml.matchAll(/<sitemap\b[^>]*>[\s\S]*?<loc>\s*([\s\S]*?)\s*<\/loc>[\s\S]*?<\/sitemap>/g)].map((m) => decodeXml(m[1]));
  return { urls, children };
}

/** Any address (absolute or a path) as path + query, percent-decoded where possible. */
export function toPath(u) {
  let p = String(u).trim();
  if (/^https?:\/\//i.test(p)) { try { const x = new URL(p); p = x.pathname + x.search; } catch { /* keep */ } }
  if (!p.startsWith('/')) p = `/${p}`;
  try { return decodeURI(p); } catch { return p; }
}
const hostOf = (u) => { try { return new URL(u).host; } catch { return null; } };

/** Old rows from a file: { path, status, finalPath, noindex, inSitemap }. */
export function readOld(file, text) {
  const t = text.trimStart();
  if (t.startsWith('<')) return parseSitemapXml(text).urls.map((u) => ({ path: toPath(u.loc), host: hostOf(u.loc), status: 200, inSitemap: true }));
  const firstLine = t.split(/\r?\n/, 1)[0] ?? '';
  if (/(^|,)\s*"?url"?\s*(,|$)/i.test(firstLine) && /\.csv$/i.test(file)) {
    return parseCsv(text).filter((r) => r.url).map((r) => {
      const status = r.status ? Number(r.status) : 200;
      const finalPath = r.final_url && toPath(r.final_url) !== toPath(r.url) ? (hostOf(r.final_url) && hostOf(r.final_url) !== hostOf(r.url) ? r.final_url : toPath(r.final_url)) : null;
      const robots = `${r.robots ?? ''} ${r.seo_robots ?? ''}`.toLowerCase();
      return { path: toPath(r.url), host: hostOf(r.url), status, finalPath, noindex: robots.includes('noindex'), inSitemap: 'in_sitemap' in r ? isTrue(r.in_sitemap) : true };
    });
  }
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => ({ path: toPath(l), host: hostOf(l), status: 200, inSitemap: true }));
}

/** Old redirect rules from the inventory's redirects.csv: only `exact:` sources can be checked. */
export function readOldRedirects(text) {
  const out = [], unchecked = [];
  for (const r of parseCsv(text)) {
    if (r.status && !/publish|active|enabled/i.test(r.status)) continue;
    for (const s of (r.sources ?? '').split(';').map((x) => x.trim()).filter(Boolean)) {
      const m = /^exact:(.*)$/.exec(s);
      if (m && r.to) out.push({ from: toPath(m[1]), to: r.to }); else unchecked.push(s);
    }
  }
  return { rules: out, unchecked };
}

/** The new site's redirect rules from a _redirects file, JSON or CSV: Map from-path -> target. */
export function readRedirects(file, text) {
  const map = new Map();
  const add = (from, to) => from && to && map.set(toPath(from), /^https?:\/\//i.test(to) ? to : toPath(to));
  if (/\.json$/i.test(file)) {
    const j = JSON.parse(text);
    if (Array.isArray(j)) j.forEach((r) => add(r.from ?? r.source, r.to ?? r.destination ?? r.target));
    else for (const [k, v] of Object.entries(j)) add(k, typeof v === 'string' ? v : v?.destination ?? v?.to);
  } else if (/\.csv$/i.test(file)) {
    parseCsv(text).forEach((r) => add(r.from ?? r.source, r.to ?? r.target ?? r.destination));
  } else {
    for (const line of text.split(/\r?\n/)) {
      const p = line.trim().split(/\s+/);
      if (p.length >= 2 && !line.trim().startsWith('#')) add(p[0], p[1]);
    }
  }
  return map;
}

// ---- the check --------------------------------------------------------------------------------------------
/** The file that serves `p` in dist, or null. A path ending in / is a folder with index.html. */
export function distFile(dist, p, fsx = fs) {
  const clean = p.split('?')[0];
  const rel = clean.replace(/^\/+/, '');
  const tries = clean.endsWith('/') || clean === '' ? [path.join(dist, rel, 'index.html')]
    : path.extname(clean) ? [path.join(dist, rel)]
    : [path.join(dist, `${rel}.html`), path.join(dist, rel, 'index.html')];
  return tries.find((f) => fsx.existsSync(f)) ?? null;
}

const metaRobots = (html) => (/<meta\b[^>]*name\s*=\s*["']robots["'][^>]*>/i.exec(html)?.[0] ?? '');
export const isNoindexHtml = (html) => /content\s*=\s*["'][^"']*noindex/i.test(metaRobots(html));
export const refreshTarget = (html) => /<meta\b[^>]*http-equiv\s*=\s*["']refresh["'][^>]*content\s*=\s*["']\s*\d+\s*;\s*url=([^"']+)["']/i.exec(html)?.[1] ?? null;

/**
 * Runs every check. Inputs are already read: `old` (readOld rows), `sitemap` ({urls}), `redirects` (Map),
 * `oldRedirects` ([{from,to}]), `markets` ([{code,prefix}]), `xDefault` (code), `gone` (RegExp[]), `dist`, `fsx`.
 * Returns { problems: {kind: [..]}, notes: [..], counts }.
 */
export function checkSite({ old, sitemap, redirects = new Map(), oldRedirects = [], markets = [], xDefault, gone = [], dist, fsx = fs }) {
  const problems = {};
  const add = (kind, msg) => (problems[kind] ??= []).push(msg);
  const notes = [];
  const goneRe = gone.map((g) => (g instanceof RegExp ? g : new RegExp(g)));
  const isGone = (p) => goneRe.some((re) => re.test(p));
  const html = (f) => (f ? fsx.readFileSync(f, 'utf8') : '');

  const prefixes = markets.filter((m) => m.prefix).map((m) => m.prefix.replace(/\/+$/, ''));
  const rootMarket = markets.find((m) => !m.prefix);
  const inExtraMarket = (p) => prefixes.some((x) => p === x || p.startsWith(`${x}/`));
  const smap = new Map(sitemap.urls.map((u) => [toPath(u.loc), u]));
  const smapLower = new Map([...smap.keys()].map((k) => [k.replace(/\/+$/, '').toLowerCase(), k]));
  const sameModuloSlash = (p) => smapLower.get(p.replace(/\/+$/, '').toLowerCase());

  // what the old site redirected: from the crawl (urls.csv) and from the plugin's rules
  const wantRedirect = new Map();
  for (const o of old) if (o.finalPath) wantRedirect.set(o.path, o.finalPath);
  for (const r of oldRedirects) if (!wantRedirect.has(r.from)) wantRedirect.set(r.from, /^https?:\/\//i.test(r.to) ? r.to : toPath(r.to));

  const pages = []; // old URLs that were real pages (200, not redirected, not meant to be gone)
  let skippedQuery = 0, skippedGone = 0, skippedStatus = 0;
  for (const o of old) {
    if (o.finalPath) continue;
    if (o.status && o.status >= 400) { skippedStatus++; continue; }
    if (isGone(o.path)) { skippedGone++; continue; }
    if (o.path.includes('?')) { skippedQuery++; continue; }
    pages.push(o);
  }
  if (skippedQuery) notes.push(`${skippedQuery} old address(es) with a ?query were skipped (a query is not a page).`);
  if (skippedGone) notes.push(`${skippedGone} old address(es) matched the "meant to be gone" list.`);
  if (skippedStatus) notes.push(`${skippedStatus} old address(es) already answered 404 or an error on the old site and were skipped.`);

  // 1. every old page exists, and a lost trailing slash is named
  for (const o of pages) {
    const f = distFile(dist, o.path, fsx);
    const redirected = redirects.get(o.path);
    if (!f && !redirected) add('lostPages', `${o.path}: no page in the new site and no redirect`);
    else if (f && !o.path.endsWith('/') && !path.extname(o.path) && o.path !== '/') add('slash', `${o.path}: the old address has no trailing slash; the new site serves it as a folder (/x/): check the address stays identical`);
  }

  // 2. old addresses that were in the old sitemap are in the new one, identical
  for (const o of pages) {
    if (!o.inSitemap || o.noindex) continue;
    if (smap.has(o.path)) continue;
    const near = sameModuloSlash(o.path);
    if (near) add('sitemapDiffers', `${o.path}: the new sitemap lists ${near} (trailing slash or case differs)`);
    else add('sitemapMissing', `${o.path}: in the old sitemap, not in the new one`);
  }

  // 3. noindex pages stay noindex and stay out of the sitemap
  for (const o of pages.filter((x) => x.noindex)) {
    const f = distFile(dist, o.path, fsx);
    if (f && /\.html?$/.test(f) && !isNoindexHtml(html(f))) add('noindexLost', `${o.path}: was noindex, the new page has no noindex robots tag`);
    if (smap.has(o.path)) add('noindexInSitemap', `${o.path}: was noindex, and is in the new sitemap`);
  }

  // 4. redirects carried over, to the same target
  let slashOnly = 0;
  for (const [from, to] of wantRedirect) {
    if (isGone(from)) continue;
    if (from.replace(/\/+$/, '') === toPath(to).replace(/\/+$/, '') && !/^https?:/i.test(to)) { slashOnly++; continue; } // /about -> /about/: the web server adds the slash
    let got = redirects.get(from);
    if (!got) {
      const f = distFile(dist, from, fsx);
      const target = f && /\.html?$/.test(f) ? refreshTarget(html(f)) : null;
      if (target) got = /^https?:\/\//i.test(target) ? target : toPath(target);
    }
    const want = /^https?:\/\//i.test(to) ? to : toPath(to);
    const abs = (x) => /^https?:\/\//i.test(x);
    const same = (a, b) => (abs(a) || abs(b) ? a === b : toPath(a) === toPath(b));
    if (!got) {
      const f = distFile(dist, from, fsx);
      add('redirectLost', f ? `${from}: was a redirect to ${want}; the new site shows a page there instead` : `${from}: redirect to ${want} is missing`);
    } else if (!same(got, want)) add('redirectWrong', `${from}: goes to ${got}, the old site sent it to ${want}`);
  }

  if (slashOnly) notes.push(`${slashOnly} old redirect(s) only added or removed a trailing slash; the web server (step 10) must keep doing that.`);

  // 5. the new sitemap itself: every address has a page, none is noindex, none is a redirect
  for (const [p, u] of smap) {
    const f = distFile(dist, p, fsx);
    if (!f) { add('sitemapNoPage', `${p}: in the new sitemap, but no file in ${path.basename(dist)}/`); continue; }
    if (/\.html?$/.test(f)) {
      const h = html(f);
      if (isNoindexHtml(h)) add('noindexInSitemap', `${p}: the page is noindex but sits in the new sitemap`);
      if (refreshTarget(h)) add('sitemapRedirect', `${p}: in the new sitemap but it is only a redirect page`);
    }
  }
  const oldSet = new Set(old.map((o) => o.path));
  const fresh = [...smap.keys()].filter((p) => !oldSet.has(p) && !inExtraMarket(p));
  if (fresh.length) notes.push(`${fresh.length} address(es) in the new sitemap were not on the old site (new pages are fine, check they are meant).`);

  // 6. extra markets: each indexable old page has a copy, in dist and in the sitemap, with the full hreflang set
  if (prefixes.length) {
    const xd = markets.find((m) => m.code === xDefault) ?? rootMarket ?? markets[0];
    const base = (p) => { const x = prefixes.find((q) => p === q || p.startsWith(`${q}/`)); return x ? p.slice(x.length) || '/' : p; };
    const at = (m, p) => `${m.prefix.replace(/\/+$/, '')}${base(p)}`;
    for (const o of pages.filter((x) => !x.noindex && !inExtraMarket(x.path) && x.path.endsWith('/'))) {
      const rootHtmlFile = distFile(dist, o.path, fsx);
      if (rootHtmlFile && /\.html?$/.test(rootHtmlFile) && refreshTarget(html(rootHtmlFile))) continue; // it is a redirect
      if (o.status && o.status !== 200) continue;
      for (const m of markets.filter((x) => x.prefix)) {
        const copy = at(m, o.path);
        if (!distFile(dist, copy, fsx)) { add('marketMissing', `${copy}: ${m.code} copy of ${o.path} is not built`); continue; }
        if (!smap.has(copy)) { add('marketNotInSitemap', `${copy}: ${m.code} copy of ${o.path} is not in the sitemap`); continue; }
      }
      // the sitemap entry of each copy lists every market and x-default
      for (const m of markets) {
        const copy = m.prefix ? at(m, o.path) : o.path;
        const entry = smap.get(copy);
        if (!entry) continue;
        const have = new Map(entry.alternates.map((a) => [a.hreflang, toPath(a.href)]));
        const want = [...markets.map((x) => [x.code, at(x, o.path)]), ['x-default', at(xd, o.path)]];
        for (const [code, p] of want) {
          if (!have.has(code)) add('hreflangMissing', `${copy}: sitemap entry has no hreflang "${code}" (should point at ${p})`);
          else if (have.get(code) !== p) add('hreflangWrong', `${copy}: hreflang "${code}" points at ${have.get(code)}, should be ${p}`);
        }
      }
    }
  }

  const counts = { oldAddresses: old.length, oldPages: pages.length, redirectsExpected: wantRedirect.size, newSitemapAddresses: smap.size, markets: markets.length };
  return { problems, notes, counts };
}

// ---- command line -----------------------------------------------------------------------------------------
const TITLES = {
  lostPages: 'Old pages that are lost (no page, no redirect)',
  slash: 'Old addresses without a trailing slash',
  sitemapDiffers: 'Sitemap addresses that differ from the old ones',
  sitemapMissing: 'Old sitemap addresses missing from the new sitemap',
  noindexLost: 'Pages that were noindex and are not any more',
  noindexInSitemap: 'noindex pages that sit in the new sitemap',
  redirectLost: 'Redirects that were not carried over',
  redirectWrong: 'Redirects that go somewhere else now',
  sitemapNoPage: 'Sitemap addresses with no built page',
  sitemapRedirect: 'Sitemap addresses that are only redirects',
  marketMissing: 'Market copies that are not built',
  marketNotInSitemap: 'Market copies missing from the sitemap',
  hreflangMissing: 'Sitemap entries missing an hreflang link',
  hreflangWrong: 'Sitemap hreflang links that point at the wrong page',
};

function parseArgs(argv) {
  const o = { old: [], oldRedirects: [], redirects: [], dist: 'dist', gone: [], all: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { if (argv[i + 1] === undefined) throw new Error(`${a} needs a value`); return argv[++i]; };
    if (a === '--old') o.old.push(val());
    else if (a === '--old-redirects') o.oldRedirects.push(val());
    else if (a === '--redirects') o.redirects.push(val());
    else if (a === '--dist') o.dist = val();
    else if (a === '--sitemap') o.sitemap = val();
    else if (a === '--site-url') o.siteUrl = val();
    else if (a === '--markets') o.markets = val();
    else if (a === '--x-default') o.xDefault = val();
    else if (a === '--gone') o.gone.push(...val().split(',').map((x) => x.trim()).filter(Boolean));
    else if (a === '--all') o.all = true;
    else if (a === '--json') o.json = true;
    else if (a === '--help' || a === '-h') o.help = true;
    else throw new Error(`Unknown option ${a}`);
  }
  return o;
}

function loadSitemap(file, dist, seen = new Set()) {
  const f = path.resolve(file);
  if (seen.has(f)) return [];
  seen.add(f);
  const { urls, children } = parseSitemapXml(fs.readFileSync(f, 'utf8'));
  const more = children.flatMap((c) => {
    const local = path.join(dist, toPath(c).replace(/^\//, ''));
    if (!fs.existsSync(local)) throw new Error(`The sitemap index names ${c} but ${local} does not exist`);
    return loadSitemap(local, dist, seen);
  });
  return [...urls, ...more];
}

export function main(argv) {
  const o = parseArgs(argv);
  if (o.help || !o.old.length) {
    const header = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//'));
    console.log(header.slice(0, header.findIndex((l) => l.startsWith('// ADAPT'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return o.help ? 0 : 2;
  }
  const dist = path.resolve(o.dist);
  if (!fs.existsSync(dist)) throw new Error(`${dist} does not exist: build the site first`);
  const sitemapFile = o.sitemap ?? ['sitemap-index.xml', 'sitemap-0.xml', 'sitemap.xml'].map((n) => path.join(dist, n)).find((f) => fs.existsSync(f));
  if (!sitemapFile || !fs.existsSync(sitemapFile)) throw new Error('No sitemap found in dist/. Pass --sitemap <file>, or add a sitemap integration to the site.');
  const sitemap = { urls: loadSitemap(sitemapFile, dist) };
  const old = o.old.flatMap((f) => readOld(f, fs.readFileSync(f, 'utf8')));
  const oldRedirects = o.oldRedirects.flatMap((f) => readOldRedirects(fs.readFileSync(f, 'utf8')).rules);
  const redirects = new Map(o.redirects.flatMap((f) => [...readRedirects(f, fs.readFileSync(f, 'utf8'))]));
  const markets = (o.markets ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [code, ...rest] = s.split(':'); return { code, prefix: rest.join(':') }; });
  const result = checkSite({ old, sitemap, redirects, oldRedirects, markets, xDefault: o.xDefault, gone: [...DEFAULT_GONE, ...o.gone], dist });
  const hosts = new Set(sitemap.urls.map((u) => hostOf(u.loc)).filter(Boolean));
  if (o.siteUrl && hosts.size && ![...hosts].every((h) => h === hostOf(o.siteUrl))) result.notes.push(`The sitemap uses host(s) ${[...hosts].join(', ')}, not ${hostOf(o.siteUrl)}. Check "site" in astro.config.mjs.`);
  const kinds = Object.keys(result.problems);
  const total = kinds.reduce((n, k) => n + result.problems[k].length, 0);
  if (o.json) console.log(JSON.stringify({ ok: total === 0, total, ...result }, null, 2));
  else {
    const c = result.counts;
    console.log(`Old addresses read: ${c.oldAddresses} (${c.oldPages} real pages, ${c.redirectsExpected} redirects). New sitemap: ${c.newSitemapAddresses} addresses.${c.markets > 1 ? ` Markets: ${c.markets}.` : ''}`);
    for (const k of kinds) {
      const list = result.problems[k];
      console.log(`\nFAIL  ${TITLES[k] ?? k}: ${list.length}`);
      for (const m of o.all ? list : list.slice(0, 10)) console.log(`  - ${m}`);
      if (!o.all && list.length > 10) console.log(`  ... and ${list.length - 10} more (use --all)`);
    }
    for (const n of result.notes) console.log(`\nNote: ${n}`);
    console.log(total ? `\nResult: FAIL (${total} problem${total === 1 ? '' : 's'})` : '\nResult: PASS. No old page is lost, addresses are identical, redirects are carried.');
  }
  return total ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exit(main(process.argv.slice(2))); } catch (e) { console.error(`check-sitemap: ${e.message}`); process.exit(2); }
}
