// EXAMPLE markstage.config.mjs: what Markstage edits in your site, and how the editor draws it.
// ADAPT: siteName, siteUrl, the collections, and the forms block. Markstage's docs/CONFIG.md lists every key.
// Keep it a plain object with no imports: the Markstage server reads this file before the site's packages are
// installed.

/** @type {import('@markstage/astro').MarkstageConfig} */
export default {
  siteName: 'Your Site',
  siteUrl: 'https://www.example.com',
  // Markstage's own features first (the guide, principle 2). Each line below replaces code a site used to write.
  // The head kit (docs/HEAD-KIT.md): tracking codes, llms.txt, a Markdown copy of every page, a sitemap and robots.txt,
  // and the head settings file the owner edits in Site settings > Search & AI (Social, Organization) and Tracking.
  // Your layout's <head> uses `<Head>` from '@markstage/astro/seo' (title, description, robots, canonical, hreflang,
  // icons, Open Graph, Twitter tags and the JSON-LD graph, from the page's own fields): no Seo.astro of your own.
  head: { main: 'main' },
  // The redirects store (docs/REDIRECTS.md, Markstage 0.6.0): redirects.json in the repo, the Redirects screen, the
  // Rank Math or Redirection CSV import (`markstage-server redirects import`), and `_redirects` written at every
  // build with chains followed. No redirects hook of your own. Add `locales: ['en-CA']` inside if every market's
  // pages should get the root's redirects too (`redirects: { locales: [...] }`).
  redirects: true,
  collections: [
    {
      // pages made of sections (home, landing pages): edited on the real page, fields bound with data-ms-*
      id: 'pages',
      label: 'Pages',
      format: 'json',
      dir: 'src/content/pages',
      hasStatus: true,
      url: '{uri}',
      fields: { url: 'uri', date: 'modified' },
      // the `seo` setting also gives every page a "Search and sharing" button (the Google result and the share card).
      // For a card of its own per page add a `social` setting (docs/CONFIG.md "Page settings of a JSON collection").
      settings: [{ type: 'seo', title: 'seo.title', description: 'seo.description' }],
    },
    // the header and footer menus: the Menus screen
    { id: 'navigation', label: 'Menus', format: 'json', dir: 'src/content/navigation' },
    // site-wide words (header, footer, popups, 404) as locked parts in `sections`, drawn by src/pages/site-settings.astro
    // (Markstage only edits fields under sections.<n> on the page; see the guide, step 06)
    { id: 'settings', label: 'Site settings', format: 'json', dir: 'src/content/settings', url: '/site-settings/', fields: { title: 'siteName' } },
  ],
  // International SEO (skip this block for a one-market site). The primary market is at the root (prefix ''),
  // every extra market is a copy of each page under its own folder. Keep it identical to SETTINGS in
  // src/lib/seo/i18n.mjs (its test compares the two; that file now only feeds the footer country switch).
  // `label` is the name on the Region switch in the editor; `variety` is the spelling a writer sees ("Editing the
  // source text (US spelling)"). `<Head>` then emits one hreflang link per market plus x-default, the same set on
  // every copy, a canonical to the copy itself, and og:locale. Nothing of your own is needed for those.
  locales: [
    { code: 'en-US', prefix: '', default: true, label: 'United States', variety: 'US' },
    { code: 'en-CA', prefix: '/en-ca', label: 'Canada', variety: 'Canadian' },
  ],
  xDefault: 'en-US',
  // a noindex page, or one whose canonical is another address, emits no hreflang (the keys the pages use)
  hreflang: { robots: 'seo.robots', canonical: 'seo.canonical' },
  // The parts of the settings page may not be moved or removed (ADAPT: your part names).
  locks: {
    pages: Object.fromEntries(
      ['brand', 'header', 'footer', 'forms', 'notFound'].map((part) => [part, ['move', 'remove']]),
    ),
  },
  // pictures added in the editor are saved here and served as they are (/uploads/...)
  media: { dir: 'public/uploads' },
  editor: {
    // the canvas uses the site's own CSS, so what writers see is the page
    css: ['./src/styles/index.css'],
    canvas: { shell: true },
  },
  // the theme file as colour, font and size pickers (Design & Code). Test it on a copy before relying on it.
  // `markstage check tokens` (Markstage 0.6.0, docs/DESIGN-TOKENS.md; `npm run check:tokens`) fails on a raw colour in a
  // component, an unknown var() and a colour in a component token that is not a --color-* one. `sizes: false` leaves
  // out its size rule for now: a page migration has many layout widths, offsets and outline sizes that are structure,
  // and tools/check-components.mjs holds the type, spacing and motion rules. Turn `sizes` on in phase B if the
  // owner wants the size pickers to reach every length.
  design: { tokens: 'src/styles/theme/example.css', check: { sizes: false } },
  // One lead form. Forms post to /markstage/forms/<id> on the site's own host and only work on the Markstage
  // server, not in `astro dev`. Text only: no file uploads. Spam: honeypot plus a minimum time; Turnstile optional.
  forms: {
    contact: {
      label: 'Contact',
      fields: {
        name: { label: 'Name', required: true, max: 100 },
        email: { label: 'Email', type: 'email', required: true },
        comment: { label: 'Message', type: 'textarea' },
      },
      honeypot: 'hp_website',
      started: 'started',
      message: 'Thank you. Your message was sent.',
      thanks: '/thank-you/',
    },
  },
  ...(process.env.MARKSTAGE_CMS_URL ? { editButton: { cms: process.env.MARKSTAGE_CMS_URL } } : {}),
};
