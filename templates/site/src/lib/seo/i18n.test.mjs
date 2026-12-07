// node --test src/lib/seo/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createI18n, SETTINGS } from './i18n.mjs';

const settings = {
  locales: [
    { code: 'en-US', prefix: '', default: true, label: 'United States' },
    { code: 'en-CA', prefix: '/en-ca', label: 'Canada' },
    { code: 'fr-CA', prefix: '/en-ca/fr', label: 'Canada (French)' }, // nested folder: longest prefix wins
  ],
  xDefault: 'en-US',
  hreflang: { robots: 'seo.robots', canonical: 'seo.canonical' },
};
const t = createI18n(settings);

test('lists the locales and fills in og:locale', () => {
  assert.deepEqual(t.locales().map((l) => [l.code, l.prefix, l.ogLocale]), [['en-US', '', 'en_US'], ['en-CA', '/en-ca', 'en_CA'], ['fr-CA', '/en-ca/fr', 'fr_CA']]);
});

test('localePath puts a page in each market, with its trailing slash, from a root or a folder path', () => {
  assert.equal(t.localePath('en-US', '/about/'), '/about/');
  assert.equal(t.localePath('en-CA', '/about/'), '/en-ca/about/');
  assert.equal(t.localePath('en-CA', '/en-ca/about/'), '/en-ca/about/');
  assert.equal(t.localePath('en-US', '/en-ca/about/'), '/about/');
  assert.equal(t.localePath('en-CA', '/'), '/en-ca/');
  assert.equal(t.localePath('en-CA', 'about/'), '/en-ca/about/');
  assert.throws(() => t.localePath('de', '/'), /Unknown locale/);
});

test('localeOfPath finds the folder, longest first, else the root market', () => {
  assert.equal(t.localeOfPath('/').code, 'en-US');
  assert.equal(t.localeOfPath('/about/').code, 'en-US');
  assert.equal(t.localeOfPath('/en-ca/').code, 'en-CA');
  assert.equal(t.localeOfPath('/en-ca').code, 'en-CA');
  assert.equal(t.localeOfPath('/en-ca/fr/x/').code, 'fr-CA');
  assert.equal(t.localeOfPath('/en-cat/').code, 'en-US'); // a folder that only starts the same is not the market
  assert.equal(t.basePath('/en-ca/fr/x/'), '/x/');
  assert.equal(t.basePath('/en-ca/'), '/');
});

test('alternates: every market then x-default, the same set from every copy', () => {
  const fromRoot = t.alternates('/about/');
  assert.deepEqual(fromRoot, [
    { hreflang: 'en-US', path: '/about/' },
    { hreflang: 'en-CA', path: '/en-ca/about/' },
    { hreflang: 'fr-CA', path: '/en-ca/fr/about/' },
    { hreflang: 'x-default', path: '/about/' },
  ]);
  assert.deepEqual(t.alternates('/en-ca/about/'), fromRoot);
  assert.deepEqual(t.alternates('/en-ca/fr/about/'), fromRoot);
});

test('x-default can be another market', () => {
  const other = createI18n({ ...settings, xDefault: 'en-CA' });
  assert.equal(other.alternates('/').at(-1).path, '/en-ca/');
});

test('emitsHreflang: not for noindex, not when the canonical is elsewhere', () => {
  assert.equal(t.emitsHreflang({ seo: { robots: 'index,follow' } }, '/a/').ok, true);
  assert.equal(t.emitsHreflang({}, '/a/').ok, true);
  assert.equal(t.emitsHreflang({ seo: { robots: 'noindex, follow' } }, '/a/').ok, false);
  assert.equal(t.emitsHreflang({ seo: { robots: ['NoIndex'] } }, '/a/').ok, false);
  assert.equal(t.emitsHreflang({ seo: { canonical: '/other/' } }, '/a/').ok, false);
  assert.equal(t.emitsHreflang({ seo: { canonical: 'https://x.com/a/' } }, '/a/', 'https://x.com/').ok, true);
  assert.equal(t.emitsHreflang({ seo: { canonical: 'https://x.com/b/' } }, '/a/', 'https://x.com').ok, false);
  assert.ok(t.emitsHreflang({ seo: { robots: 'noindex' } }, '/a/').reason);
});

test('htmlLang and switchLinks', () => {
  assert.equal(t.htmlLang('/en-ca/about/'), 'en-CA');
  const links = t.switchLinks('/en-ca/about/');
  assert.deepEqual(links.map((l) => [l.code, l.href, l.current]), [['en-US', '/about/', false], ['en-CA', '/en-ca/about/', true], ['fr-CA', '/en-ca/fr/about/', false]]);
});

test('SETTINGS here equal the locales in markstage.config.mjs (or the example next to it, in the templates)', async (ctx) => {
  const file = ['markstage.config.mjs', 'markstage.config.example.mjs'].map((n) => new URL(`../../../${n}`, import.meta.url)).find((u) => fs.existsSync(u));
  if (!file) return ctx.skip('no markstage.config.mjs next to this folder');
  const config = (await import(file.href)).default;
  const pick = (ls) => ls.map((l) => ({ code: l.code, prefix: l.prefix ?? '' }));
  assert.deepEqual(pick(config.locales), pick(SETTINGS.locales));
  assert.equal(config.xDefault, SETTINGS.xDefault);
  assert.deepEqual(config.hreflang, SETTINGS.hreflang);
});
