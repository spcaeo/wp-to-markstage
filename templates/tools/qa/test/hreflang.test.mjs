// node --test tools/qa/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHead, expectedSet, marketOf, checkHreflang } from '../lib/hreflang.mjs';

const ORIGIN = 'https://www.example.com';
const markets = [{ code: 'en-US', prefix: '' }, { code: 'en-CA', prefix: '/en-ca' }];
const cfg = { markets, xDefault: 'en-US', liveOrigin: ORIGIN };

function html({ lang, canonical, robots, set, og }) {
  return `<!doctype html><html lang="${lang}"><head>
    ${canonical ? `<link rel="canonical" href="${canonical}">` : ''}
    ${robots ? `<meta name="robots" content="${robots}">` : ''}
    ${(set ?? []).map(([c, p]) => `<link rel="alternate" hreflang="${c}" href="${ORIGIN}${p}">`).join('\n')}
    ${og ? `<meta property="og:locale" content="${og}">` : ''}
  </head><body></body></html>`;
}
const SET = (p) => expectedSet(markets, 'en-US', p);
const good = (lang, path, extra = {}) => html({ lang, canonical: `${ORIGIN}${path}`, set: SET(path), og: lang.replace('-', '_'), ...extra });
const site = (pages) => async (p) => (pages[p] ? { status: 200, html: pages[p] } : { status: 404, html: '' });

test('parseHead reads lang, canonical, robots, hreflang, og:locale in any attribute order', () => {
  const h = parseHead(`<html lang='fr'><head><link href="/a/" rel="canonical"><link hreflang="en" href="/x/" rel="alternate"><meta content="NOINDEX" name="robots"><meta content="fr_CA" property="og:locale"></head></html>`);
  assert.equal(h.lang, 'fr');
  assert.deepEqual(h.canonical, ['/a/']);
  assert.deepEqual(h.hreflang, [{ hreflang: 'en', href: '/x/' }]);
  assert.equal(h.robots, 'noindex');
  assert.equal(h.ogLocale, 'fr_CA');
});

test('expectedSet and marketOf', () => {
  assert.deepEqual(SET('/en-ca/a/'), [['en-US', '/a/'], ['en-CA', '/en-ca/a/'], ['x-default', '/a/']]);
  assert.equal(marketOf(markets, '/en-ca/').code, 'en-CA');
  assert.equal(marketOf(markets, '/en-cat/').code, 'en-US');
});

test('a correct pair of pages passes, from either copy', async () => {
  const pages = { '/a/': good('en-US', '/a/'), '/en-ca/a/': good('en-CA', '/en-ca/a/') };
  for (const p of ['/a/', '/en-ca/a/']) {
    const r = await checkHreflang({ path: p, cfg, fetchHtml: site(pages) });
    assert.equal(r.status, 'pass', JSON.stringify(r.data.problems));
  }
});

test('one market only: skipped', async () => {
  const r = await checkHreflang({ path: '/', cfg: { ...cfg, markets: [markets[0]] }, fetchHtml: site({}) });
  assert.equal(r.status, 'skip');
});

test('wrong html lang, missing x-default, wrong target, missing copy are all caught', async () => {
  const wrongSet = SET('/a/').filter(([c]) => c !== 'x-default').map(([c, p]) => (c === 'en-CA' ? [c, '/a/'] : [c, p]));
  const pages = { '/a/': html({ lang: 'en', canonical: `${ORIGIN}/a/`, set: wrongSet }) };
  const r = await checkHreflang({ path: '/a/', cfg, fetchHtml: site(pages) });
  assert.equal(r.status, 'fail');
  const text = r.data.problems.map((x) => x.join(' ')).join('\n');
  assert.match(text, /lang> is "en"/);
  assert.match(text, /no hreflang "x-default"/);
  assert.match(text, /"en-CA" points at \/a\//);
  assert.match(text, /en-CA copy answers 404/);
});

test('a copy that is canonical elsewhere, noindex or lists another set fails', async () => {
  const pages = {
    '/a/': good('en-US', '/a/'),
    '/en-ca/a/': html({ lang: 'en-CA', canonical: `${ORIGIN}/a/`, robots: 'noindex', set: [['en-US', '/a/']] }),
  };
  const r = await checkHreflang({ path: '/a/', cfg, fetchHtml: site(pages) });
  const text = r.data.problems.map((x) => x.join(' ')).join('\n');
  assert.match(text, /copy is noindex/);
  assert.match(text, /not its own canonical/);
  assert.match(text, /different hreflang set/);
});

test('a noindex page must emit no hreflang', async () => {
  const clean = await checkHreflang({ path: '/t/', cfg, fetchHtml: site({ '/t/': html({ lang: 'en-US', canonical: `${ORIGIN}/t/`, robots: 'noindex' }) }) });
  assert.equal(clean.status, 'pass');
  const dirty = await checkHreflang({ path: '/t/', cfg, fetchHtml: site({ '/t/': html({ lang: 'en-US', canonical: `${ORIGIN}/t/`, robots: 'noindex', set: SET('/t/') }) }) });
  assert.equal(dirty.status, 'fail');
});

test('a page whose canonical is another address emits no hreflang', async () => {
  const r = await checkHreflang({ path: '/dup/', cfg, fetchHtml: site({ '/dup/': html({ lang: 'en-US', canonical: `${ORIGIN}/orig/` }) }) });
  assert.equal(r.status, 'pass');
});

test('og:locale of the wrong market fails; a missing canonical fails', async () => {
  const pages = { '/a/': good('en-US', '/a/', { og: 'en_CA' }), '/en-ca/a/': html({ lang: 'en-CA', set: SET('/en-ca/a/') }) };
  const r = await checkHreflang({ path: '/a/', cfg, fetchHtml: site(pages) });
  const text = r.data.problems.map((x) => x.join(' ')).join('\n');
  assert.match(text, /og:locale is "en_CA"/);
  assert.match(text, /not its own canonical \(none\)/);
});
