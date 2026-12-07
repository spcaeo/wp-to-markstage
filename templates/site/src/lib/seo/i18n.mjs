// International SEO helpers: which markets (countries or languages) the site has, where each copy of a page lives,
// and the hreflang set every copy must list. The recommended default: the PRIMARY market is at the root (prefix ''),
// every extra market is a copy of each page under its own folder (e.g. en-CA under /en-ca/). Nothing redirects by
// the visitor's country or language; people switch with a plain link (see components/region/CountrySwitch.astro).
//
// ADAPT: the SETTINGS block below. Keep it identical to `locales`, `xDefault` and `hreflang` in markstage.config.mjs
// (the test `i18n.test.mjs` fails when the two differ). Nothing else in this file is site-specific.
//
// The functions match the ones in @markstage/core (localePath, alternates, localeOfPath, emitsHreflang), so what the
// editor shows in "Languages and regions" is what the site emits.
//
// Since Markstage 0.6.0 the page's head tags (canonical, hreflang, x-default, og:locale) are written by `<Head>` from
// `@markstage/astro/seo`, and `langOf(path)` from `@markstage/astro/seo/data` gives <html lang>: the LocaleHead
// component that used these helpers was a stop-gap and is gone. What is left here is `switchLinks`, which the footer
// country switch (components/region/CountrySwitch.astro) uses and Markstage has no feature for yet.

// ---- SETTINGS ------------------------------------------------------------------------------------------------
export const SETTINGS = {
  // `ogLocale` is for the og:locale meta tag (language_COUNTRY with an underscore). Add it if the code differs
  // from the usual pattern; otherwise it is made from `code`.
  locales: [
    { code: 'en-US', prefix: '', default: true, label: 'United States' },
    { code: 'en-CA', prefix: '/en-ca', label: 'Canada' },
  ],
  xDefault: 'en-US', // the copy search engines pick for people in no listed market: normally the primary market
  // which frontmatter keys say "noindex" and "canonical" (same as markstage.config `hreflang`)
  hreflang: { robots: 'seo.robots', canonical: 'seo.canonical' },
};
// --------------------------------------------------------------------------------------------------------------

const withSlash = (p) => (p.startsWith('/') ? p : `/${p}`);
const at = (data, key) => (key ? key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data) : undefined);

/** Builds the helpers for one settings object (the default set below uses SETTINGS). Pure: no files, no Astro. */
export function createI18n(settings) {
  const list = settings.locales.map((l) => ({ ...l, prefix: (l.prefix ?? '').replace(/\/+$/, ''), ogLocale: l.ogLocale ?? l.code.replace('-', '_') }));
  const root = list.find((l) => l.default) ?? list.find((l) => !l.prefix) ?? list[0];
  const xDefault = list.find((l) => l.code === settings.xDefault) ?? root;
  const byLongestPrefix = list.filter((l) => l.prefix).sort((a, b) => b.prefix.length - a.prefix.length);
  const byCode = (code) => list.find((l) => l.code === code);

  /** every locale (code, prefix, label, ogLocale) */
  const locales = () => list.slice();

  /** The locale a site path belongs to: its folder prefix (longest first), else the root locale. */
  function localeOfPath(path = '/') {
    const p = withSlash(path);
    return byLongestPrefix.find((l) => p === l.prefix || p.startsWith(`${l.prefix}/`)) ?? root;
  }

  /** The path without its locale folder ('/en-ca/about/' becomes '/about/'). */
  function basePath(path = '/') {
    const p = withSlash(path);
    const l = localeOfPath(p);
    return l.prefix ? p.slice(l.prefix.length) || '/' : p;
  }

  /** The address of page `path` (with or without a locale folder) in `locale` (a code or a locale object). */
  function localePath(locale, path) {
    const l = typeof locale === 'string' ? byCode(locale) : locale;
    if (!l) throw new Error(`Unknown locale "${locale}". Known: ${list.map((x) => x.code).join(', ')}`);
    return `${l.prefix}${basePath(path)}`;
  }

  /** hreflang set of a page: one link per locale (self included) then x-default. The same set on every copy. */
  function alternates(path) {
    return [...list.map((l) => ({ hreflang: l.code, path: localePath(l, path) })), { hreflang: 'x-default', path: localePath(xDefault, path) }];
  }

  /**
   * Whether a page emits hreflang, from its frontmatter `data`: not when robots has noindex, and not when its
   * canonical is another address. Returns { ok, reason }.
   */
  function emitsHreflang(data, path, siteUrl = '') {
    const keys = settings.hreflang ?? {};
    const robots = at(data, keys.robots);
    const flags = (Array.isArray(robots) ? robots : typeof robots === 'string' ? robots.split(',') : []).map((r) => String(r).trim().toLowerCase());
    if (flags.includes('noindex')) return { ok: false, reason: 'noindex page: no hreflang, and no other copy points at it' };
    const canonical = at(data, keys.canonical);
    if (typeof canonical === 'string' && canonical.trim()) {
      const own = [path, `${siteUrl.replace(/\/+$/, '')}${path}`];
      if (!own.includes(canonical.trim())) return { ok: false, reason: 'canonical is another address: no hreflang' };
    }
    return { ok: true, reason: null };
  }

  /** `lang` for <html>: the locale's code, e.g. 'en-CA'. */
  const htmlLang = (path) => localeOfPath(path).code;

  /** Links for the country switch: the same page in every market, the current one marked. */
  function switchLinks(path) {
    const current = localeOfPath(path);
    return list.map((l) => ({ code: l.code, label: l.label ?? l.code, href: localePath(l, path), current: l.code === current.code }));
  }

  return { locales, root, xDefault, localeOfPath, basePath, localePath, alternates, emitsHreflang, htmlLang, switchLinks };
}

const i18n = createI18n(SETTINGS);
export const { locales, localeOfPath, basePath, localePath, alternates, emitsHreflang, htmlLang, switchLinks } = i18n;
export const rootLocale = i18n.root;
export const xDefaultLocale = i18n.xDefault;
