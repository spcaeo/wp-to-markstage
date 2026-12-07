# Templates

Reusable pieces from the real move, with everything site-specific taken out. Copy them into your new site and
adapt the parts marked **ADAPT** at the top of each file. Your AI assistant can do this for you: point it at this
folder in step 04.

## What is here

| File | What it does | What you must adapt |
|---|---|---|
| `inventory/build_inventory.py` | Step 02: sitemaps, WordPress GraphQL and a crawl, into CSV files and `INVENTORY.md`. Python standard library only | `--site`, `--graphql`, `--seo` (Rank Math or none); drafts are counted by hand in the admin |
| `inventory/export_content.py` | Exports every published item with its full content, one JSON file per type, for the converters | `--graphql`; `EXTRA_FIELDS` if your pages use custom fields (ACF) |
| `inventory/test_build_inventory.py` | Runs both scripts against a fake site on your own computer | nothing |
| `site/docs/BUILDING.md` | The rules every builder follows (Markstage only, tokens only, one component per pattern, bindings, who commits) | site name, paths, the shared-file list |
| `site/markstage.config.example.mjs` | Pages, menus and settings collections, locks, media, editor CSS, design tokens, a contact form | names, collections, form fields |
| `site/package.scripts.example.json` | `npm run build` runs the colour check and the release stamp first | merge into your `package.json`; pin exact versions |
| `site/tools/check-components.mjs` | Fails the build when a component writes its own colour | `DIRS` if your folders differ |
| `site/tools/stamp-release.mjs` | The footer release line: `v1.2.0 · build 42 · <date time zone>` | `RELEASE_TZ` (your time zone) |
| `site/migration/config.mjs` | Every site-specific value the converters need, in one place | **all of it**: your host names, upload hosts, section classes |
| `site/migration/convert/pages.mjs` | Splits each WordPress page into sections, runs one converter per section, downloads pictures, adds picture sizes, protects pages edited in Markstage | `seoOf()` for your SEO plugin; the page fields |
| `site/migration/convert/sections/cta.mjs`, `faq.mjs` | Two example section converters | the classes and selectors of your theme |
| `site/migration/lib/html.mjs` | Text, rich text, image, button and heading-level helpers for converters | the highlight class; which links open a popup |
| `site/migration/lib/media.mjs` | Copies only the pictures a page uses into `public/uploads/`, once | nothing (hosts come from `config.mjs`) |
| `site/migration/lib/sizes.mjs` | Writes each picture's real width and height from the file (no page jump) | nothing (needs `sharp`) |
| `site/migration/lib/icons.mjs` | Saves inline SVG icons as files, so writers can replace them | nothing |
| `site/src/lib/cms/fields.ts` | Shared field shapes: image, link, button, rich text, band tone, section head, SEO | add your own shared shapes |
| `site/src/lib/cms/schemas.ts` | Finds every section folder by itself and builds the page schema | the page fields |
| `site/src/lib/cms/explicit.ts` | Stops the build when a field is missing from its file (the editor would not see it) | nothing |
| `site/src/lib/cms/live.ts` | One `isLive()` helper: no drafts, no pages scheduled for later | nothing |
| `site/src/components/sections/SectionRenderer.astro` | Draws a page's sections in order, with editor bindings | nothing |
| `site/src/components/sections/_shared/` | What every section receives, and the shared band-and-heading shell | the shell's look (tokens) |
| `site/src/components/sections/cta/`, `faq/` | Two example section types (fields plus component); copy a folder to start a new type | everything but the pattern |
| `site/src/components/ui/Button.astro`, `Img.astro` | One button and one picture tag for the whole site, bound for the editor | the contact form id in Button |
| `site/src/styles/theme/example.css` | The theme file skeleton: primitives, semantic roles, component tokens, builder anchors | **every value**, from your look audit |
| `site/src/styles/index.css`, `base.css` | Theme import and the global layer | your base styles |
| `site/src/pages/index.astro` | The home page route | your layout |

## Not included, on purpose

- **Site settings as locked parts** (step 06): the settings schema, the `getSettings()` helper and the settings
  page are tied to each site's header and footer. Step 06 describes the shape; ask the AI to build it for your site.
- **Header, footer, popups**: different on every site.
- **Your content and pictures**: they come from your own WordPress through the converter.

## How these were checked

- `inventory/`: `python3 -I -m unittest discover -s templates/inventory -p 'test_*.py'` passes (3 tests against a
  fake site, no network). Not yet run against a second real site.
- `site/`: copied into a scratch Astro 7.4.4 project with Markstage 0.5.0 installed. The page converter turned a
  sample WordPress page into `cta` and `faq` sections, stopped on an unknown section, wrote picture sizes, and
  refused to overwrite an edited page. `astro build` passed with 0 `data-ms-` attributes in the output, and
  deleting one field from the content file made the build stop with that field's path. The colour check and the
  release stamp ran clean.
- Not checked: the templates inside a full Markstage editor session (they come from files that were, on the real
  move, but were made general since).
