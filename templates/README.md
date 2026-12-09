# Templates

Reusable pieces from the real move, with everything site-specific taken out. Copy them into your new site and
adapt the parts marked **ADAPT** at the top of each file. Your AI assistant can do this for you: point it at this
folder in step 04.

## What is here

### Tools you run (templates/tools/ and the progress file)

| File | What it does | What you must adapt | Used in |
|---|---|---|---|
| `tools/pick-port.mjs` (+ `pick-port.test.mjs`) | Picks a random odd 5-digit port N whose N+2 is also free (never a common port, never one another project names). Step 00 prints N; step 04 runs `--port N --write package.json`, which sets dev to N and preview to N+2 and replaces any old port or host flag | nothing | step 00, step 04 |
| `PROGRESS.example.md` | The progress file the wizard keeps in `conversion/PROGRESS.md`: ports, primary and other markets, page count by type, each page's QA result, next step. No secrets | the values | every step |
| `tools/qa/` (`README.md` inside) | Per-page QA: compares a converted page with the live page (text, headings, links, pictures, SEO tags, header and footer, layout at 1440 and 390, accessibility, console, editor coverage, hreflang). `--built` checks the built site | `config.mjs`: the live and local addresses, the main-content and band selectors, the fade-in classes, the markets | step 05, step 07, step 08, step 09 |
| `tools/check-sitemap.mjs` (+ test) | The final address check: old addresses against the new `dist/` and sitemap. Zero lost pages, identical addresses (trailing slash too), redirects carried, noindex kept, every market's copy listed with hreflang | the command-line options only (`--old`, `--markets`, ...) | step 09, step 10 |
| `site/tools/check-components.mjs` (+ `site/test/check-components.test.mjs` and `site/test/fixtures/`) | Fails the build when a component, layout or page writes its own design value: colour, font size, line height, font, weight, letter spacing, radius, shadow, motion time, or a literal px/rem in padding, margin or gap (use the `--space-*` scale). Also fails on a `var(--x)` the theme does not define, and when a theme file lacks a token the components use. **Rule 6, colours in the theme:** a hex, `rgb()` or `hsl()` colour may stand only in a token named `--p-*`, `--color-*` or `--shadow-*`; every component token must be `var(--color-...)` or `color-mix()` of those (`url()` is ignored; the exemption list `allowThemeColours` is empty by default). **Rule 7, duplicate tokens:** the same custom property set twice in one block of a theme file (or in two blocks with the same selector) fails the build, because the later one silently wins. A short commented allow-list covers resets such as `line-height: 1`. A folder that does not exist yet is skipped. Markstage 0.6.0's own `markstage check tokens` (`npm run check:tokens`) runs beside it; this one covers what it does not (fonts, weights, motion, a complete theme, the spacing scale, duplicates) | the `SETTINGS` block at the top (folders, theme folder, allow-list) | step 04, step 08, step 11 |
| `site/tools/tracking-switch.mjs` (+ `site/test/tracking.test.mjs`) | Tracking is OFF in every build unless `SITE_ENV=production`: it sets Markstage's `MARKSTAGE_NO_TRACKING=1` otherwise. Import it first in `astro.config.mjs`. Only the real deploy (the Markstage server's `commands.env`) sets `SITE_ENV=production`. A plain build, which the tools and tests run, is the safe one | nothing | step 04, step 10 |
| `site/tools/check-tracking.mjs` (+ test) | Looks for tracking code (tag manager, analytics, pixels) in a built folder or a live page. `--expect none` for a default build (`npm run test:tracking`), `--expect present` for the live page after go-live | `SIGNS`, the tools your site uses | step 04, step 10 |
| `site/tools/snapshot-head.mjs` (+ `site/test/snapshot-head.test.mjs`) | Saves each built page's `<head>` (one sorted line per tag, one line per structured-data node) and the built `_redirects`, `robots.txt` and sitemap into a folder, so a switch from a stop-gap to a Markstage feature can be diffed: run before, switch, build, run after, `diff -r`, explain every difference (lesson 23) | nothing | step 04, any upgrade |
| `site/tools/theme-swap-test.mjs` | Builds the site with a throw-away loud theme and proves the look of every page, header, footer and popup changes (so nothing is hard-wired); builds again with the real theme and compares with a saved baseline (`--save-baseline`, before you move values into tokens). `--update-fixture` rewrites the loud theme | the `SETTINGS` block (theme file, pages, selectors of header, footer, popups) | step 08, step 11 |

### Site pieces and scripts (copy into the new site)

| File | What it does | What you must adapt | Used in |
|---|---|---|---|
| `inventory/build_inventory.py` | Step 02: sitemaps, WordPress GraphQL and a crawl, into CSV files and `INVENTORY.md`. Python standard library only | `--site`, `--graphql`, `--seo` (Rank Math or none); drafts are counted by hand in the admin | step 02 |
| `inventory/export_content.py` | Exports every published item with its full content, one JSON file per type, for the converters | `--graphql`; `EXTRA_FIELDS` if your pages use custom fields (ACF) | step 02, step 09 |
| `inventory/test_build_inventory.py` | Runs both scripts against a fake site on your own computer | nothing | step 02 |
| `site/docs/BUILDING.md` | The rules every builder follows (Markstage only, tokens only, one component per pattern, bindings, who commits) | site name, paths, the shared-file list | step 04 |
| `site/docs/AUDIT-CHECKLIST.md`, `site/docs/AUDIT-BRIEF.md` | The final audit (lesson 36): a 53-point numbered checklist (addresses, head, structured data, pictures, content and UI, accessibility, forms, performance, Markstage, and old-site errors to fix) and the brief you give each fresh auditor, including the re-check | the angle-bracket names, the accepted differences | step 08, before step 10 |
| `site/markstage.config.example.mjs` | Pages, menus and settings collections, locks, media, editor CSS, design tokens and `markstage check tokens`, the head kit (`head`), the redirects store (`redirects: true`), a contact form, and the `locales` block for extra markets | names, collections, form fields | step 04, step 06 |
| `site/package.scripts.example.json` | `npm run build` runs the design-value checks (`markstage check tokens` and `check-components.mjs`) first. No release-stamp script: the footer's release line comes from `@markstage/astro/release` | merge into your `package.json`; pin exact versions | step 04 |
| `site/migration/config.mjs` | Every site-specific value the converters need, in one place, including `SKIP_BLOCKS`: the page furniture the converter may leave out on purpose, each with its reason | **all of it**: your host names, upload hosts, section classes, the furniture list | step 05, step 09 |
| `site/migration/convert/pages.mjs` | Splits each WordPress page into sections, runs one converter per section, downloads pictures, adds picture sizes, protects pages edited in Markstage. **Fails loudly**: any block that is not a section and not in `SKIP_BLOCKS` stops the run and is listed; what it skipped on purpose is printed. `--out <folder>` writes to a scratch folder and touches nothing committed; `--force` refuses a page with uncommitted changes (lesson 24) | `seoOf()` for your SEO plugin; the page fields | step 05, step 09 |
| `site/migration/lib/jsonld.mjs` (+ `site/test/jsonld.test.mjs`), `site/migration/lib/target.mjs` (+ `site/test/target.test.mjs`) | `stripBuilt()`: removes from stored JSON-LD every type Markstage's `<Head>` builds (organization, site, page, breadcrumbs, FAQPage, VideoObject); and the converter's output and `--force` guards | `BUILT_BY_MARKSTAGE`, if your collections map more types in `schema` | step 05, step 09 |
| `site/migration/lib/split.mjs` (+ `site/test/split.test.mjs`) | The page splitter: puts every top-level block of a page into sections, skipped furniture (with the reason) or "not recognised" | nothing (the classes come from `config.mjs`) | step 05, step 09 |
| `site/migration/convert/sections/cta.mjs`, `faq.mjs` | Two example section converters | the classes and selectors of your theme | step 05 |
| `site/migration/lib/html.mjs` | Text, rich text, image, button and heading-level helpers for converters | the highlight class; which links open a popup | step 05 |
| `site/migration/lib/media.mjs` | Copies only the pictures a page uses into `public/uploads/`, once | nothing (hosts come from `config.mjs`) | step 05 |
| `site/migration/lib/sizes.mjs` | Writes each picture's real width and height from the file (no page jump) | nothing (needs `sharp`) | step 05 |
| `site/migration/lib/icons.mjs` | Saves inline SVG icons as files, so writers can replace them | nothing | step 05 |
| `site/src/lib/cms/fields.ts` | Shared field shapes: image, link, button, rich text, band tone, section head, SEO | add your own shared shapes | step 04, step 05 |
| `site/src/lib/cms/schemas.ts` | Finds every section folder by itself and builds the page schema | the page fields | step 04, step 05 |
| `site/src/lib/cms/explicit.ts` | Stops the build when a field is missing from its file (the editor would not see it) | nothing | step 04, step 08 |
| `site/src/lib/cms/live.ts` | One `isLive()` helper: no drafts, no pages scheduled for later | nothing | step 04 |
| `site/src/components/sections/SectionRenderer.astro` | Draws a page's sections in order, with editor bindings | nothing | step 04, step 05 |
| `site/src/components/sections/_shared/` | What every section receives, and the shared band-and-heading shell | the shell's look (tokens) | step 04, step 05 |
| `site/src/components/sections/cta/`, `faq/` | Two example section types (fields plus component); copy a folder to start a new type | everything but the pattern | step 05 |
| `site/src/components/ui/Button.astro`, `Img.astro` | One button and one picture tag for the whole site, bound for the editor | the contact form id in Button | step 05 |
| `site/src/styles/theme/example.css` | The theme file skeleton: primitives, semantic roles, component tokens, builder anchors | **every value**, from your look audit | step 03, step 04, step 11 |
| `site/src/styles/index.css`, `base.css` | Theme import and the global layer | your base styles | step 04 |
| `site/src/pages/index.astro` | The home page route | your layout | step 05 |
| `site/src/lib/seo/i18n.mjs` (+ `i18n.test.mjs`) | International SEO helpers: the markets, `localePath`, `alternates`, `localeOfPath`, `switchLinks`. Since Markstage 0.6.0 the page's head tags come from `<Head>`, so only the footer country switch uses this file now. Same functions as `@markstage/core` | the `SETTINGS` block (market codes, folders, names); keep it equal to `locales` in `markstage.config.mjs` (a test compares) | step 04, step 05 |
| `site/src/components/region/CountrySwitch.astro` | Footer country switch: plain links to the same page in each market. The words come from the settings; no redirect by visitor location | where it sits in the footer | step 06 |

## Not included, on purpose

- **Site settings as locked parts** (step 06): the settings schema, the `getSettings()` helper and the settings
  page are tied to each site's header and footer. Step 06 describes the shape; ask the AI to build it for your site.
- **A redirects hook, an SEO head component, a release stamp, a FAQ-data script.** Markstage 0.6.0 ships a feature
  for each (`redirects: true`, `<Head>`, `@markstage/astro/release`, the FAQPage built from `faq` sections), so
  the templates for them were removed (lesson 23). On a Markstage older than 0.6.0, write the small stop-gap and
  mark it temporary (principle 2).
- **Header, footer, popups**: different on every site.
- **Your content and pictures**: they come from your own WordPress through the converter.

## How these were checked

- `inventory/`: `python3 -I -m unittest discover -s templates/inventory -p 'test_*.py'` passes (3 tests against a
  fake site, no network). Not yet run against a second real site.
- Changes for Markstage 0.6.0 (lessons 23 to 26): `node --test` covers `check-components.mjs` rule 7 (duplicates in one block and
  in two blocks of one selector reported with both lines; a media query, a theme switch, a comment and `url()`
  pass), `migration/lib/jsonld.mjs` (`stripBuilt`), `migration/lib/target.mjs` (`--out` and the uncommitted check, in a
  throw-away git folder) and `tools/snapshot-head.mjs` (sorted tags, one line per JSON-LD node, a doubled FAQPage
  visible, a diff of two runs). `markstage check tokens` from the v0.6.0 tag was run on the template's `src/`: it
  passes with `sizes: false`, as in the config example (with sizes on it names 12 layout widths and offsets). **Not
  run:** the templates inside a full Astro and Markstage 0.6.0 build with `<Head>` (the layout is yours, so no
  template of it is here), and `pages.mjs` end to end after the `--out` change (it needs `sharp`; the helpers it uses
  are tested).
- `site/`: copied into a scratch Astro 7.4.4 project with Markstage 0.5.0 installed. The page converter turned a
  sample WordPress page into `cta` and `faq` sections, stopped on an unknown section, wrote picture sizes, and
  refused to overwrite an edited page. `astro build` passed with 0 `data-ms-` attributes in the output, and
  deleting one field from the content file made the build stop with that field's path. The colour check and the
  release stamp (since replaced by Markstage's own) ran clean. This run was on Markstage 0.5.0 and was not repeated on 0.6.0.
- `tools/`: `node --test tools/*.test.mjs "tools/qa/test/*.test.mjs"` passes (port picker, address check, QA
  comparing logic and hreflang check; no browser, no network). The QA tool was run end to end in a scratch Astro
  project against a "live" copy of itself, on the dev server and with `--built`: PASS on a good two-market page,
  FAIL when the other market's copy was set to noindex. The address check was only run on fake sites, not yet on a
  real build with the Astro sitemap integration.
- `site/tools/check-components.mjs` rule 6, `site/tools/tracking-switch.mjs`, `site/tools/check-tracking.mjs`,
  `site/migration/lib/split.mjs`: covered by `node --test` (colours in component tokens reported, `--p-*`,
  `--color-*`, `--shadow-*`, `color-mix()` and `url()` allowed, the exemption list empty by default; tracking off
  in a plain build, left to the head kit with `SITE_ENV=production`, the check on a folder and on a live address;
  the splitter lists blocks it does not know and never hides a section). Not run by this guide's tests inside a full
  Markstage build with the head kit; the flag it sets is the one Markstage's head kit reads (`MARKSTAGE_NO_TRACKING`).
- `site/src/lib/seo/`, `site/src/components/seo/`, `site/src/components/region/`: the helpers pass their tests;
  both components built in a scratch Astro project (self canonical, three hreflang links, `og:locale`, no hreflang
  on a noindex page, the switch with the current market marked) and pass the design-value check.
- Not checked: the templates inside a full Markstage editor session (they come from files that were, on the real
  move, but were made general since).
