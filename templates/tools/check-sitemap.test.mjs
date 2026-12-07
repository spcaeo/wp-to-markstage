// node --test templates/tools/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseCsv, parseSitemapXml, readOld, readRedirects, checkSite, isNoindexHtml, refreshTarget } from './check-sitemap.mjs';

const run = promisify(execFile);
const SCRIPT = new URL('./check-sitemap.mjs', import.meta.url).pathname;
const SITE = 'https://www.example.com';
const MARKETS = [{ code: 'en-US', prefix: '' }, { code: 'en-CA', prefix: '/en-ca' }];

const page = (extra = '') => `<!doctype html><html><head><title>t</title>${extra}</head><body></body></html>`;
const NOINDEX = '<meta name="robots" content="noindex, follow">';
const REFRESH = (to) => `<!doctype html><title>Redirecting</title><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="${to}">`;
const alt = (code, p) => `<xhtml:link rel="alternate" hreflang="${code}" href="${SITE}${p}"/>`;
const entry = (p, alts = []) => `<url><loc>${SITE}${p}</loc>${alts.join('')}</url>`;
const sitemap = (...entries) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('')}</urlset>`;
const fullAlts = (p) => [alt('en-US', p), alt('en-CA', `/en-ca${p}`), alt('x-default', p)];

function site(files) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-dist-'));
  for (const [rel, body] of Object.entries(files)) {
    const f = path.join(dist, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, body);
  }
  return dist;
}
const oldRows = (...p) => p.map((x) => (typeof x === 'string' ? { path: x, status: 200, inSitemap: true } : { status: 200, inSitemap: true, ...x }));
const sm = (xml) => parseSitemapXml(xml);

test('parseCsv handles quotes, commas and blank lines', () => {
  const rows = parseCsv('url,title\r\n/a/,"Hello, ""world"""\n\n/b/,plain\n');
  assert.deepEqual(rows, [{ url: '/a/', title: 'Hello, "world"' }, { url: '/b/', title: 'plain' }]);
});

test('parseSitemapXml reads urls, hreflang links in any attribute order, and index children', () => {
  const x = sitemap(entry('/a/', [`<xhtml:link href="${SITE}/en-ca/a/" hreflang="en-CA" rel="alternate"/>`]));
  const { urls } = parseSitemapXml(x);
  assert.equal(urls[0].loc, `${SITE}/a/`);
  assert.deepEqual(urls[0].alternates, [{ hreflang: 'en-CA', href: `${SITE}/en-ca/a/` }]);
  assert.deepEqual(parseSitemapXml('<sitemapindex><sitemap><loc>https://x.com/sitemap-0.xml</loc></sitemap></sitemapindex>').children, ['https://x.com/sitemap-0.xml']);
});

test('readOld: inventory csv gives status, redirects, noindex and sitemap flags; text and xml give plain pages', () => {
  const csv = 'url,in_sitemap,status,final_url,robots,seo_robots\nhttps://www.example.com/a/,True,200,https://www.example.com/a/,index,\nhttps://www.example.com/old/,False,200,https://www.example.com/new/,,\nhttps://www.example.com/h/,False,200,https://www.example.com/h/,noindex,\n';
  const rows = readOld('urls.csv', csv);
  assert.equal(rows[0].inSitemap, true);
  assert.equal(rows[1].finalPath, '/new/');
  assert.equal(rows[2].noindex, true);
  assert.deepEqual(readOld('list.txt', '# c\n/a/\nhttps://www.example.com/b/\n').map((r) => r.path), ['/a/', '/b/']);
  assert.deepEqual(readOld('s.xml', sitemap(entry('/a/'))).map((r) => r.path), ['/a/']);
});

test('readRedirects reads _redirects, json and csv', () => {
  assert.equal(readRedirects('_redirects', '# x\n/old/ /new/ 301\n').get('/old/'), '/new/');
  assert.equal(readRedirects('r.json', '{"/a/":"/b/"}').get('/a/'), '/b/');
  assert.equal(readRedirects('r.json', '[{"from":"/a/","to":"/b/"}]').get('/a/'), '/b/');
  assert.equal(readRedirects('r.csv', 'from,to\n/a/,/b/\n').get('/a/'), '/b/');
});

test('html helpers', () => {
  assert.equal(isNoindexHtml(page(NOINDEX)), true);
  assert.equal(isNoindexHtml(page('<meta name="robots" content="index,follow">')), false);
  assert.equal(refreshTarget(REFRESH('/new/')), '/new/');
});

test('a clean one-market site passes', () => {
  const dist = site({ 'index.html': page(), 'about/index.html': page() });
  const r = checkSite({ old: oldRows('/', '/about/'), sitemap: sm(sitemap(entry('/'), entry('/about/'))), dist });
  assert.deepEqual(r.problems, {});
});

test('lost page, missing sitemap address and trailing slash difference are reported', () => {
  const dist = site({ 'index.html': page(), 'about/index.html': page(), 'blog/index.html': page() });
  const r = checkSite({ old: oldRows('/', '/about/', '/lost/', '/blog/'), sitemap: sm(sitemap(entry('/'), entry('/about'), entry('/blog/'))), dist });
  assert.equal(r.problems.lostPages.length, 1);
  assert.match(r.problems.lostPages[0], /^\/lost\//);
  assert.match(r.problems.sitemapDiffers[0], /\/about\//);
  assert.deepEqual(r.problems.sitemapMissing, ['/lost/: in the old sitemap, not in the new one']);
});

test('an address in the old sitemap but absent from the new one is reported', () => {
  const dist = site({ 'index.html': page(), 'a/index.html': page() });
  const r = checkSite({ old: oldRows('/', '/a/'), sitemap: sm(sitemap(entry('/'))), dist });
  assert.match(r.problems.sitemapMissing[0], /^\/a\//);
});

test('WordPress internals listed as gone are not failures; pages with a query are skipped', () => {
  const dist = site({ 'index.html': page() });
  const r = checkSite({ old: oldRows('/', '/wp-json/x', '/search/?s=a'), sitemap: sm(sitemap(entry('/'))), gone: ['^/wp-json'], dist });
  assert.deepEqual(r.problems, {});
  assert.ok(r.notes.length >= 1);
});

test('noindex stays noindex and stays out of the sitemap', () => {
  const dist = site({ 'index.html': page(), 'thanks/index.html': page(), 'tag/index.html': page(NOINDEX) });
  const r = checkSite({
    old: oldRows('/', { path: '/thanks/', noindex: true, inSitemap: false }, { path: '/tag/', noindex: true, inSitemap: false }),
    sitemap: sm(sitemap(entry('/'), entry('/tag/'))),
    dist,
  });
  assert.match(r.problems.noindexLost[0], /^\/thanks\//);
  assert.match(r.problems.noindexInSitemap[0], /\/tag\//);
});

test('redirects: carried via file, via refresh page; lost; wrong target; replaced by a page', () => {
  const dist = site({ 'index.html': page() });
  fs.mkdirSync(path.join(dist, 'viarefresh'));
  fs.writeFileSync(path.join(dist, 'viarefresh/index.html'), REFRESH('/new/'));
  fs.mkdirSync(path.join(dist, 'wrongrefresh'));
  fs.writeFileSync(path.join(dist, 'wrongrefresh/index.html'), REFRESH('/elsewhere/'));
  fs.mkdirSync(path.join(dist, 'nowpage'));
  fs.writeFileSync(path.join(dist, 'nowpage/index.html'), page());
  const old = oldRows('/',
    { path: '/viafile/', finalPath: '/new/' }, { path: '/viarefresh/', finalPath: '/new/' }, { path: '/wrongrefresh/', finalPath: '/new/' },
    { path: '/gone/', finalPath: '/new/' }, { path: '/nowpage/', finalPath: '/new/' }, { path: '/ext/', finalPath: 'https://other.com/x' });
  const r = checkSite({ old, sitemap: sm(sitemap(entry('/'))), redirects: new Map([['/viafile/', '/new/'], ['/ext/', 'https://other.com/x']]), dist });
  assert.equal(r.problems.redirectLost.length, 2);
  assert.ok(r.problems.redirectLost.some((m) => m.startsWith('/gone/')));
  assert.ok(r.problems.redirectLost.some((m) => m.startsWith('/nowpage/')));
  assert.equal(r.problems.redirectWrong.length, 1);
  assert.match(r.problems.redirectWrong[0], /^\/wrongrefresh\//);
});

test('a redirect that only adds a trailing slash is a note, not a failure', () => {
  const dist = site({ 'index.html': page(), 'about/index.html': page() });
  const r = checkSite({ old: oldRows('/', { path: '/about', finalPath: '/about/' }), sitemap: sm(sitemap(entry('/'))), dist });
  assert.equal(r.problems.redirectLost, undefined);
  assert.ok(r.notes.some((n) => /trailing slash/.test(n)));
});

test('sitemap entries must have a page, not be noindex, not be a redirect', () => {
  const dist = site({ 'index.html': page(), 'n/index.html': page(NOINDEX), 'r/index.html': REFRESH('/x/') });
  const r = checkSite({ old: oldRows('/'), sitemap: sm(sitemap(entry('/'), entry('/n/'), entry('/r/'), entry('/ghost/'))), dist });
  assert.equal(r.problems.sitemapNoPage.length, 1);
  assert.equal(r.problems.noindexInSitemap.length, 1);
  assert.equal(r.problems.sitemapRedirect.length, 1);
});

test('two markets: complete site passes', () => {
  const dist = site({ 'index.html': page(), 'en-ca/index.html': page(), 'about/index.html': page(), 'en-ca/about/index.html': page() });
  const homeAlts = [alt('en-US', '/'), alt('en-CA', '/en-ca/'), alt('x-default', '/')];
  const x = sitemap(entry('/', homeAlts), entry('/en-ca/', homeAlts), entry('/about/', fullAlts('/about/')), entry('/en-ca/about/', fullAlts('/about/')));
  const r = checkSite({ old: oldRows('/', '/about/'), sitemap: sm(x), markets: MARKETS, xDefault: 'en-US', dist });
  assert.deepEqual(r.problems, {});
});

test('two markets: missing copy, missing from sitemap, missing and wrong hreflang', () => {
  const dist = site({ 'index.html': page(), 'en-ca/index.html': page(), 'about/index.html': page(), 'en-ca/about/index.html': page(), 'blog/index.html': page() });
  const x = sitemap(
    entry('/', [alt('en-US', '/'), alt('en-CA', '/en-ca/'), alt('x-default', '/')]),
    entry('/en-ca/', [alt('en-US', '/'), alt('en-CA', '/en-ca/'), alt('x-default', '/')]),
    entry('/about/', [alt('en-US', '/about/'), alt('x-default', '/about/')]), // en-CA link missing
    // /en-ca/about/ is built but not in the sitemap
    entry('/blog/', [alt('en-US', '/blog/'), alt('en-CA', '/blog/'), alt('x-default', '/blog/')]), // en-CA points at the wrong page; /en-ca/blog/ not built
  );
  const r = checkSite({ old: oldRows('/', '/about/', '/blog/'), sitemap: sm(x), markets: MARKETS, xDefault: 'en-US', dist });
  assert.match(r.problems.marketMissing[0], /^\/en-ca\/blog\//);
  assert.match(r.problems.marketNotInSitemap[0], /^\/en-ca\/about\//);
  assert.match(r.problems.hreflangMissing[0], /\/about\/.*en-CA/);
  assert.match(r.problems.hreflangWrong[0], /\/blog\/.*en-CA/);
});

test('two markets: a noindex old page needs no market copy', () => {
  const dist = site({ 'index.html': page(), 'en-ca/index.html': page(), 'thanks/index.html': page(NOINDEX) });
  const homeAlts = [alt('en-US', '/'), alt('en-CA', '/en-ca/'), alt('x-default', '/')];
  const x = sitemap(entry('/', homeAlts), entry('/en-ca/', homeAlts));
  const r = checkSite({ old: oldRows('/', { path: '/thanks/', noindex: true, inSitemap: false }), sitemap: sm(x), markets: MARKETS, xDefault: 'en-US', dist });
  assert.deepEqual(r.problems, {});
});

test('x-default can point at another market', () => {
  const dist = site({ 'index.html': page(), 'en-ca/index.html': page() });
  const alts = [alt('en-US', '/'), alt('en-CA', '/en-ca/'), alt('x-default', '/en-ca/')];
  const r = checkSite({ old: oldRows('/'), sitemap: sm(sitemap(entry('/', alts), entry('/en-ca/', alts))), markets: MARKETS, xDefault: 'en-CA', dist });
  assert.deepEqual(r.problems, {});
});

test('command line: pass exits 0, fail exits 1, a missing dist exits 2', async () => {
  const dist = site({
    'index.html': page(), 'about/index.html': page(), 'sitemap-index.xml': `<sitemapindex><sitemap><loc>${SITE}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
    'sitemap-0.xml': sitemap(entry('/'), entry('/about/')),
  });
  const csv = path.join(dist, '..', `old-${path.basename(dist)}.csv`);
  fs.writeFileSync(csv, 'url,in_sitemap,status,final_url,robots\nhttps://www.example.com/,True,200,https://www.example.com/,\nhttps://www.example.com/about/,True,200,https://www.example.com/about/,\n');
  const ok = await run(process.execPath, [SCRIPT, '--old', csv, '--dist', dist, '--site-url', SITE]);
  assert.match(ok.stdout, /Result: PASS/);
  fs.appendFileSync(csv, 'https://www.example.com/lost/,True,200,https://www.example.com/lost/,\n');
  await assert.rejects(run(process.execPath, [SCRIPT, '--old', csv, '--dist', dist]), (e) => e.code === 1 && /Old pages that are lost/.test(e.stdout) && /Result: FAIL/.test(e.stdout));
  await assert.rejects(run(process.execPath, [SCRIPT, '--old', csv, '--dist', path.join(dist, 'nope')]), (e) => e.code === 2);
  const json = await run(process.execPath, [SCRIPT, '--old', csv, '--dist', dist, '--gone', '^/lost/', '--json']);
  assert.equal(JSON.parse(json.stdout).ok, true);
});
