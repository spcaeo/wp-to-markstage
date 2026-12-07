// QA settings. Nothing here is specific to one page. Every value can be changed with a flag
// (see run.mjs --help) or with a JSON file passed as --config <file>.
// ADAPT: liveOrigin, siteHosts, mainSelectors, bandSelector, revealSelectors, iconSelectors, toggleSelector,
// trailingSlash, storage, the ignore lists, markets.
// The dev and preview ports are read from this site's package.json (written once by
// `node tools/pick-port.mjs --port <N> --write package.json`).
import fs from 'node:fs';

const pkg = (() => {
  try { return JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')); } catch { return {}; }
})();
const portOf = (script) => /--port[ =](\d{4,5})\b/.exec(pkg.scripts?.[script] ?? '')?.[1];
const local = (script) => (portOf(script) ? `http://127.0.0.1:${portOf(script)}` : '');

export const defaults = {
  // The two sites to compare. A path such as "/about" is appended to each.
  liveOrigin: 'https://www.example.com', // ADAPT: the address of the site as it is today
  localOrigin: local('dev'), // the dev server (empty = no port in package.json yet)

  // Hosts that count as "our own site" when links are turned into site-relative paths.
  // The live and local hosts are added automatically.
  siteHosts: ['www.example.com', 'example.com', 'wp.example.com'], // ADAPT: every host that means our own site (wp. = a separate WordPress host; remove if none)

  // First selector that matches is the "main content".
  mainSelectors: ['main#main-content', 'main', 'body'],
  // Top-level bands (sections) of the page, measured for the layout check. Empty = find them
  // automatically: go down through single wrapper boxes in main, then take that level's children.
  bandSelector: '',
  minBandHeight: 10, // thinner things (progress bars, empty wrappers) are not bands
  // Header and footer (outside the main content). Compared once per run.
  headerSelector: 'header:not(main header)',
  footerSelector: 'footer:not(main footer)',
  // One match per visible FAQ question (used to compare with the FAQPage JSON-LD).
  faqSelector: '[class*="faq" i] details, [id*="faq" i] details',
  // Icons drawn by CSS (mask-image or background-image) count as images automatically. Elements matching
  // these selectors count as icons too; their address is also read from the attributes in iconSrcAttrs.
  // ADAPT: icons drawn as CSS masks would otherwise show as "missing images"; list their class here, e.g. ['.icon', '.card__ic'].
  iconSelectors: [],
  iconSrcAttrs: ['data-icon', 'data-src'],
  // A "#something" link matching this is a menu toggle, not a link (href="#" and javascript: always are).
  toggleSelector: '[aria-controls],[aria-expanded],[role="button"],[data-toggle],[data-bs-toggle]',
  // Anything inside main that matches this is ignored by the content checks.
  excludeSelector: '',
  // Footer links whose text or href matches this are listed as "legal links".
  legalPattern: 'privacy|terms|cookie|legal|disclaimer|gdpr|accessib|sitemap|refund|imprint',

  // Fade-in / reveal helpers. Forced visible and un-moved before anything is measured.
  revealSelectors: [
    // ADAPT: add the classes your theme (old and new) uses for fade-ins
    '[data-reveal]', '.reveal', '[data-aos]', '.aos-init', '.wow',
    '.fade-in', '.fadeIn', '.animate-on-scroll', '.elementor-invisible', '.is-hidden-until-visible',
  ],
  // localStorage entries set before the page loads, e.g. { popupSeen: '{now}' } to stop an exit-intent popup from
  // opening during the run. The value {now} becomes the current time in milliseconds.
  storage: {}, // ADAPT

  // The built site (`--built`): started with previewCommand, stopped again by its own process group.
  builtOrigin: local('preview'), // `npm run preview`, started and stopped by --built
  previewCommand: ['npm', 'run', 'preview'],
  previewStartTimeoutMs: 45000,

  // Editor coverage: an element with this attribute is editable in the CMS.
  editorFieldAttr: 'data-ms-field',
  // Anything matching these is left out of the accessibility scan (dev toolbars, editor overlays).
  axeExclude: ['astro-dev-toolbar', 'vite-error-overlay', '[data-ms-editor]', '#markstage-editor'],
  axeFailImpacts: ['serious', 'critical'],
  // Console and network on the local page: these are not failures (RegExp source, matched on the URL or message).
  ignoreRequestPatterns: ['/__markstage', '/@vite/', '/@id/', '/@fs/', '/node_modules/\\.vite/', '__astro_dev', '/_markstage', '/__astro'],
  ignoreConsolePatterns: ['\\[vite\\]', 'Download the React DevTools', 'astro-dev-toolbar'],
  // Broken-link check pauses this long between requests to the live site.
  linkCheckDelayMs: 300,
  // Text with no editable field behind it fails the editor check (false = only a warning).
  editorUnboundFails: true,

  viewports: [
    { name: '1440', width: 1440, height: 900 },
    { name: '390', width: 390, height: 844 },
  ],
  layoutTolerancePx: 8,
  // A live block and a local block with at least this word overlap count as "the same text, changed".
  changedMinSimilarity: 0.5,

  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  timezoneId: 'UTC',
  navTimeoutMs: 45000,
  idleWaitMs: 8000,
  politeDelayMs: 1500, // pause between page loads on the live site

  // Trailing slash. 'keep': the new site must keep each link's slash as on live; the same page with and without a slash
  // is reported as a URL difference (not as a missing link). 'ignore': the slash does not matter (only a note).
  // Use 'keep' when the site has a trailing-slash rule (Markstage/Astro `trailingSlash`), so addresses stay identical.
  trailingSlash: 'keep',

  // International SEO (skip with fewer than two markets). Same list as `locales` in markstage.config.mjs: the primary
  // market has an empty folder, every other market is a copy of each page under its folder. Paths under a folder are
  // only checked for markets and hreflang (the live site has no such page to compare with).
  markets: [], // ADAPT, for example [{ code: 'en-US', prefix: '' }, { code: 'en-CA', prefix: '/en-ca' }]
  xDefault: '', // the market x-default points at (empty = the primary market)
  canonicalOrigin: '', // where canonicals and hreflang point (empty = liveOrigin; set it if the address will change)

  outDir: 'qa/reports',
};
