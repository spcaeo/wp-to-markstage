# Building this site: rules for every change

<!-- TEMPLATE. ADAPT: the site name, the paths, the two ports (from conversion/PROGRESS.md), and the list of
     shared files. Keep the rules. -->

Phase A rebuilds the live site as it looks today, in Astro, fully edited in Markstage. Phase B will restyle it by
changing the theme and the shared components only. Every rule below protects phase B.

## The rules that never bend

1. **Everything goes through Markstage. No shortcuts.** Every visible word, image and link comes from a content
   file Markstage edits (`src/content/pages/*.json`, `navigation/main.json`, `settings/site.json`). No copy in an
   `.astro` file. No raw HTML blobs stored as a page section. If something cannot be edited in Markstage, stop and
   say so.
2. **Tokens only.** Components read CSS custom properties from `src/styles/theme/<theme>.css`, in three layers
   (primitives, semantic roles, component tokens; components read only the last two). No literal design value
   inside a component, layout or page: no colour, font family, font size, line height, letter spacing, weight,
   radius, shadow, motion time or easing, and no px or rem in padding, margin or gap (use a `--space-*` step;
   0, auto, % and em are fine). **Colours in the theme file:** a raw colour (hex, `rgb()`, `hsl()`) may stand only in
   a primitive (`--p-*`), a semantic colour name (`--color-*`) or a shadow (`--shadow-*`). A component token
   (`--btn-*`, `--card-*`, `--sec-*`) is `var(--color-...)` or `color-mix()` of those, never a raw colour, so
   changing "border grey" once in the theme changes every border. Need a new value? Add a token in your area of the theme file (below
   your `@tokens:` anchor line), then use it. **Search the theme for the name first**: a name already there, set
   again in the same block, silently overrides the old one and moves every section that read it (the check fails
   on it, rule 7). `markstage check tokens` and `tools/check-components.mjs` fail the build otherwise; do not add
   to the allow-list to get past it. The theme-swap test (`npm run test:theme`) must keep passing.
3. **One component per pattern.** A section type is a folder `src/components/sections/<type>/` with `schema.ts`
   (zod, `export default z.object({...})`) and `Section.astro`. Folders register themselves. Use **named variants**
   (`z.enum([...])`) for real layout differences, never free-text style words, never a one-off copy of a component.
4. **Bind every field for the editor.** Section components get `b` (binder) and `mark` as props
   (`_shared/types.ts`). Text: `{...b('heading')}`; rich HTML: `{...b('lead','rich')}`; lists: `{...b('items','list')}`;
   items inside lists: `b(\`items.${i}.title\`)`, or pass `field={b.path('button')}` to `Img` and `Button`. Spread
   `mark` on the section's outer element.
5. **Write every field in the file.** Markstage learns a page's fields from the file. A value that only comes from
   a schema default is invisible in the editor. `src/lib/cms/explicit.ts` stops the build when one is missing;
   fix the converter, not the check.
6. **Reuse the shared parts:** `_shared/Section.astro` (band, container, eyebrow, heading, lead),
   `ui/Button.astro`, `ui/Img.astro`, and the field shapes in `src/lib/cms/fields.ts` (image `{src, alt, width,
   height}`, link `{text, href}`, button, tone, section head).
7. **Converters, not hand-typing.** Each section type has `migration/convert/sections/<type>.mjs` exporting
   `match(el)` and `convert(el, ctx)` (helpers in `migration/lib/html.mjs`). Content comes from the WordPress export
   (`migration/export/*.json`), never typed by hand. While building, in your scratch copy of the site (see "Working
   with several builders"): `node migration/convert/pages.mjs / --partial --out <scratch>/pages`; the final run has no
   `--partial`. **Never run it with `--force` over committed pages to "prove" it is unchanged**: that replaces
   whatever is uncommitted there. Write to a scratch folder with `--out` and `diff -r` it with `src/content/pages`
   (`--force` now refuses a page with uncommitted changes). **The converter fails loudly:** a block of the page that is not a
   section and not on the `SKIP_BLOCKS` list in `migration/config.mjs` (each entry with its reason) stops the run
   and is listed. Never add an entry to make a failure go away before you have looked at what it matches. A second
   page of the same family should reuse the section types: add an option or variant to a shared section, set by the
   converter from the old page's own styles, not a new type.
8. **Look the same as today.** `npm run qa -- <path>` compares with the live site at 1440 px and 390 px, with
   fade-ins switched off, measuring section edges (more than 8 px is flagged). Keep the original spacing, sizes,
   hover and motion. Respect `prefers-reduced-motion`.
9. **Keep every address.** Same URL, same trailing slash, same redirects, same title, description, canonical,
   robots, Open Graph and structured data. Noindex pages stay noindex and out of the sitemap. The head and the
   structured data come from Markstage's `<Head>`, the redirects from its store, the release line from
   `@markstage/astro/release`: do not hand-build those, and do not store structured data that `<Head>` builds
   (organization, site, page, breadcrumbs, FAQPage from a `faq` section, VideoObject from a `video` section). When a
   new Markstage release covers a stop-gap, switch it (the guide's lesson 23): `tools/snapshot-head.mjs` before and
   after, diff, explain every difference.
10. **Tracking is off unless the real deploy says so.** `tools/tracking-switch.mjs` is imported first in
   `astro.config.mjs` and sets Markstage's `MARKSTAGE_NO_TRACKING=1` in every build where `SITE_ENV` is not
   `production`. Only the Markstage server's build environment (`commands.env`) sets `SITE_ENV=production`. Never
   open a local build or run a browser test with tracking on: it sends real visits into the live analytics.
   `npm run test:tracking` proves a plain build holds none.
11. **Accessible and light.** Real headings in order (one H1 per page), alt text kept, buttons are links or buttons,
   keyboard works, small plain scripts only, `<details>` for accordions.

## Shared files

Owned by the lead: `src/lib/cms/*.ts`, `src/components/sections/SectionRenderer.astro`, `_shared/*`, `ui/*`,
`src/styles/base.css`, `src/layouts/*`, `markstage.config.mjs`, `astro.config.mjs`. If you need a change there, make
the smallest additive edit and list it in your handoff.

## Working with several builders

- **Only the lead commits**, listing paths explicitly. Builders never run `git add`, `commit`, `reset` or `stash`.
- **Only the lead starts or restarts the local server** (127.0.0.1:<dev-port>; the preview server is on
  127.0.0.1:<preview-port>; both listen on 127.0.0.1 only). A new section folder needs a restart:
  ask the lead, and check your work with `npx astro build` meanwhile.
- **Stale content errors** (a field that no longer exists): the lead stops the server, deletes
  `.astro/data-store.json` and `node_modules/.astro/data-store.json`, and starts it again. The lead does the same
  after any change to the schema (a new field or section type), because a server that still has the old schema
  re-reads a changed page and drops its new fields.
- **One dev server per folder.** Two dev servers share one `.astro/data-store.json`. A builder who needs a second
  one works in a separate copy of the site (a git worktree), which has its own `.astro` folder.
- **A half-built page stays out of the shared folder.** One invalid page file stops every build, test and dev
  server for everyone. Build work in progress in your scratch copy; move a page into the shared folder only when
  `npm run build` passes there.
- **One headless browser per builder**, started and closed by that builder, pass or fail. Never close a browser you
  did not open.

### With one worktree per builder (several builders on larger moves)

- Each builder works in its **own git worktree and branch** and commits there. The lead merges batches into main.
- **Merge main into your own branch before each batch**, so the lead never resolves your conflicts.
- **Page ownership lives in one file** (`conversion/OWNERS.md`: page, builder). It overrides any chat message. Do
  not start a page the file gives to someone else; ask the lead to change the file first.
- Before you ask for a merge, `npm run build` and `npm run qa` pass in your worktree. The lead runs every gate and
  a regression check on pages already done, then says "main moved".
- **Spare the old live site**: one live reader at a time (take the lock), read the shared cache of live pages
  (about 12 hours), and take link statuses from the crawl inventory.

## Done means

1. `npm run build` passes (it runs the checks).
2. `grep -c data-ms- dist/index.html` (and the other built pages you touched) is 0.
3. In the editor: change one field on the page, Save, `git diff` shows only that field, then undo it.
4. `npm run qa -- <path>` passes: text, headings, links, pictures, SEO, header and footer, layout at 1440 and
   390 px, accessibility, console, editor coverage. Then once more against the built site on the preview server.
5. **After you change a shared section, a shared component or a token, run QA again on every finished page**, not
   only on the page you were working on. A change in a shared part moves pages you are not looking at (on the real
   move a duplicate token moved sections on two finished pages by up to 400 px).

Every report says per claim: ran, or inferred. End with one line: "Cleaned: ..." (browsers closed, servers you
started stopped by their own pid, scratch files and screenshots deleted).
