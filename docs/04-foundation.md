---
title: "Step 04. Foundation"
description: "Set up the new site project: the pinned Markstage version, one theme file, the section framework and the build checks."
---

# Step 04. Foundation

**Goal:** a new site project with everything that later work depends on: the pinned Markstage version, one theme
file, a section framework, the converter skeleton, the build checks and a rule file for every builder. No pages
yet beyond a first test.

Build this before any page. Fixing a foundation later stops all page work.

## What you do

Ask for the foundation. Then check four things (below). This step is short for you and long for the AI.

## What you give the AI

```
Build the foundation of the new site in conversion/site. Pages come later.
- Start from Markstage's starter (create-site.mjs), packages in vendor/, and pin the exact Markstage commit.
- Remove the starter's blog content. Content is JSON pages made of sections.
- One theme file with three layers of design tokens: primitives (the raw palette), semantic roles (text,
  surface, brand, heading font) and component tokens (button, card, section padding). Every design value
  (colours, fonts, sizes, line heights, spacing, radii, shadows, motion) lives there, measured from the live
  site. Components may only read tokens; they contain no literal design values.
- A section framework: one folder per section type with schema.ts and Section.astro, registered automatically.
  Shared field shapes (image, link, button, rich text, section head). Named variants for real layout
  differences.
- Collections for pages, menus and site settings.
- Markstage's own features first (principle 2, and "Markstage features to switch on first" in step 03). Switch
  them on in markstage.config.mjs now, before any page: `head` (tracking codes, llms.txt, a Markdown copy of
  every page), `frames` and `pageTypes` (with frameOf() in the base layout), `authors`, and `forms` with one
  form id per form, each with its own required fields; `redirects: true` (the redirects store, the Redirects screen
  and the `_redirects` file at every build; no hook of your own); and `schema: { astro: true }` (field types from
  the site's own zod schemas; try it on a copy). The base layout's `<head>` is Markstage's `<Head>` from
  `@markstage/astro/seo`: title, description, robots, canonical, hreflang, icons, Open Graph, Twitter tags and the
  structured data (organization, site, page, breadcrumbs, a FAQPage from each `faq` section), all from the page's
  own fields and the head settings (Site settings, Search & AI: Social and Organization). Write **no SEO head
  component of your own and no structured data in a page**. Switch on the sitemap and `robots.txt` of the head kit.
  Before you write any other site code, look in Markstage's docs for a feature that does it.
  If your Markstage is older than 0.6.0, some of these do not exist yet: step 03 lists what to write as a marked
  stop-gap instead, and lesson 23 says how to switch it when the feature arrives.
- Tracking OFF by default. Markstage's head kit writes the tag manager and analytics into every page as soon as
  their IDs are set in Site settings. A plain local build must never do that. Copy
  templates/site/tools/tracking-switch.mjs and import it first in astro.config.mjs: it sets Markstage's
  MARKSTAGE_NO_TRACKING=1 in every build unless SITE_ENV=production. Only the real deploy sets SITE_ENV=production
  (step 10). Add `npm run test:tracking`: a plain build, then tools/check-tracking.mjs dist --expect none. Never
  open a local build in a browser test with tracking on.
- Markets from conversion/PROGRESS.md, built in now even if only one goes live first: Markstage `locales`
  (code, prefix, default, label, spelling, xDefault; Markstage docs/CONFIG.md "Locales and hreflang"). The
  primary market at the root (prefix ''), each extra market under its folder. `<Head>` then writes, for every
  page, og:locale, a canonical that points at the copy itself, and the same hreflang set on every copy plus
  x-default (the primary market); `langOf(path)` from `@markstage/astro/seo/data` gives `<html lang>`; the head
  kit's sitemap has the hreflang alternates. No redirect by visitor location. A country switch in the footer that
  links to the same page in the other market, editable in Markstage.
- A page converter that splits the WordPress content into sections and runs one converter per section type.
  It must fail loudly: it stops on any section it cannot convert, and on any other block of the page that has text
  or a picture and is not a section (no raw HTML fallback, no quiet skipping). The few blocks it may leave out on
  purpose (an empty spacer, share buttons) are listed in one place, SKIP_BLOCKS in migration/config.mjs, each with
  its reason, and the run prints what it skipped.
- Build checks: no literal design value in a component (colour, font, size, line height, radius, shadow,
  motion), no token used that the theme does not define; every field written in the content file; no editor
  attributes in the built site; no custom property set twice in one block of the theme (a later one wins without
  a word). Run Markstage's own `markstage check tokens` (`npm run check:tokens`) and the guide's
  `tools/check-components.mjs`, which covers what the first does not. Colours follow the three layers: a raw colour (hex, rgb(), hsl()) may stand only
  in a primitive (--p-*), a semantic colour name (--color-*) or a shadow (--shadow-*); every colour in a
  component token (--btn-*, --card-*) is var(--color-...) or color-mix() of those.
- A theme-swap test (tools/theme-swap-test.mjs): a loud test theme must change every page, header, footer and
  popup; the real theme must still give exactly today's look (a baseline saved before values move into tokens).
- The QA tool (npm run qa -- <path>) that cross-checks a page against the live page (see step 07).
- The ports from conversion/PROGRESS.md: run node templates/tools/pick-port.mjs --port <dev-port> --write
  conversion/site/package.json, which checks the dev port and the preview port (dev + 2) are still free and
  writes them into the dev and preview scripts with --host 127.0.0.1. If they are taken, it picks new ones:
  update conversion/PROGRESS.md.
- The release line in the footer: version, build number, build time, from Markstage's own
  `import { release } from '@markstage/astro/release'` (the version from `package.json`, the build number from the
  git commit count, the time in `MARKSTAGE_TIME_ZONE`). No stamp script, and never a counter file kept on one machine.
- docs/BUILDING.md: the rules every builder follows.
Use the templates in <path-to-this-guide>/templates as a starting point. Commit when the build passes.
```

## What the AI does

- Runs Markstage's `create-site.mjs`, which copies the starter, packs the Markstage packages into `vendor/` and
  makes the first commit. Writes the commit it used into `markstage.pin`.
- Writes the theme file (see `templates/site/src/styles/theme/example.css`): every colour, font, size, radius,
  shadow and spacing value, in three layers. Components never see a raw colour.
- Writes the section framework: `src/lib/cms/fields.ts` (shared shapes), `schemas.ts` (finds every section
  folder by itself), `SectionRenderer.astro` (draws a page's sections in order).
- Writes `markstage.config.mjs`: pages, menus and settings collections, the media folder, the editor's CSS, and
  the `locales` list with `xDefault`.
- Switches on Markstage's features in `markstage.config.mjs`: `head` (and its settings file), `frames` and
  `pageTypes` (a type per kind of page, found in the inventory), `authors`, `forms` (one id per form) and the
  Redirects screen (`redirects: true`). Adds `frameOf()` from `@markstage/astro/pages` to the base layout, and
  `<Head>` from `@markstage/astro/seo` to the layout's `<head>`.
- Adds the footer country switch from `templates/site/src/components/region/` (with `src/lib/seo/i18n.mjs`, which
  only that switch uses). The market tags of the head (lang, og:locale, self canonical, hreflang set, x-default)
  come from `<Head>` and `locales`, not from site code.
- Switches tracking off for every build that is not the real deploy: copies `templates/site/tools/tracking-switch.mjs`
  and `check-tracking.mjs`, imports the switch first in `astro.config.mjs`, and adds `npm run test:tracking`.
- Writes the converter (`migration/convert/pages.mjs`) and its helpers for HTML, media and picture sizes. The page
  splitter (`migration/lib/split.mjs`) puts every top-level block of a page in one of three lists: a section, known
  furniture from `SKIP_BLOCKS` (with its reason), or "not recognised", which fails the run and lists the block.
- Puts the release line in the footer with `import { release } from '@markstage/astro/release'`: version from
  `package.json`, build number from `git rev-list --count HEAD` (or `MARKSTAGE_BUILD` where there is no `.git`
  folder), build time in `MARKSTAGE_TIME_ZONE`. A counter file does not work: it lives on one machine, and when the
  Markstage server builds the site the number would start again at 1 and go down.
- Writes the checks into `npm run build`, so they cannot be skipped: `markstage check tokens` and
  `tools/check-components.mjs`. Adds `npm run qa` and `npm run test:theme`. Copies `tools/snapshot-head.mjs`, which
  saves each page's built head and the built `_redirects` so a later switch to a Markstage feature can be diffed
  (lesson 23).
- Runs `node templates/tools/pick-port.mjs --port <dev-port> --write conversion/site/package.json`. It checks the
  dev port and the preview port (dev + 2) are still free (if not, it picks new ones, and the AI updates
  `conversion/PROGRESS.md`), and rewrites the scripts to `astro dev --port <dev-port> --host 127.0.0.1` and
  `astro preview --port <preview-port> --host 127.0.0.1`, replacing the starter's default port. The servers are
  reachable only from this computer.
- Writes `docs/BUILDING.md` from `templates/site/docs/BUILDING.md`.
- Builds two simple sections (for example a call-to-action band and a logo strip) to prove the pattern, then
  starts the local editor.

## How you check it worked

1. The AI shows `npm run build` passing.
2. It shows that the built site has **0** `data-ms-` attributes (the editor's markers must never reach visitors).
3. It opens `http://127.0.0.1:<dev-port>/markstage/` and the editor lists Pages, Menus and Site settings.
4. `git log` shows a commit named something like "Foundation".
5. `package.json` has your two ports, both with `--host 127.0.0.1`, and none of them is 3000, 4321, 5173 or 8080.
6. The editor lists Redirects, Authors and the Page box on a page (these features are switched on). Add a
   test redirect in the editor and see it written to `src/site/redirects.json` and, after a build, to `dist/_redirects`;
   then remove it. A page has a "Search and sharing" button.
7. The footer's build number equals `git rev-list --count HEAD`, and does not change when you build twice
   without a commit.
8. `npm run test:tracking` passes: the AI builds the site the plain way, with the tracking IDs set in Site
   settings, and shows that the built pages hold no tag manager or analytics code.
9. The built head of the home page has one title, one description, one canonical and **one** structured-data node
   of each type (`node tools/snapshot-head.mjs dist <scratch>/now`, then read `head/home.txt`).
10. If you have a second market: the AI opens the home page in both markets and shows you the head tags. Each copy
   has its own `lang`, a canonical to itself, and the same hreflang list (every market plus `x-default`).

## Common problems

- **Markstage is not on npm.** Use `create-site.mjs` and `vendor/`; do not link to a folder outside the project
  (`file:../markstage`), which breaks on any other machine.
- **A colour or a size sneaks into a component.** It happened on the real move in the very first component.
  The check (`tools/check-components.mjs`) is what catches it; keep it in `npm run build`. Do not "fix" a failure
  by adding the value to the allow-list: add a token.
- **Markets left for later.** Adding them after hundreds of pages are built means touching every page's head and
  the sitemap. Build them into the foundation now; a market with no copies yet costs nothing.
- **The starter's port.** Markstage's starter comes with its own default port in `package.json`. The
  `--write` command above replaces it with your ports from `conversion/PROGRESS.md`. Every later session reads the
  ports from there; never a common port.
- **Versions "latest".** Pin every package to an exact version (for example `"astro": "7.4.4"`), so the site
  builds the same next month.
- **Hand-building what Markstage already has.** On the real move an audit after the first pages found five
  features that needed only settings, and three forms sharing one form id. Before each piece of site code, look
  in Markstage's docs. If the feature is missing, write the generic proposal for Markstage first (step 03).
- **A build number kept in a counter file.** The number goes down (back to 1) when the server builds the site.
  Use Markstage's release line (it counts git commits).
- **Stop-gaps left behind.** A small hand-written part (an SEO head, a redirects hook, a release stamp) that stays
  after Markstage ships the feature runs next to it, and structured data ends up twice on a page. Switch it:
  save the built head and `_redirects` first, diff after, explain every difference, delete the old code and the
  stored copies, change the converter too (lesson 23).
- **Tracking in a local build.** On the real move, once the tag manager was set in the head kit, one browser test
  opened a local build and sent about 4 real visits into the live analytics. A "build without tracking" command
  would not have helped: the tools run the plain build. Make the plain build the safe one (tracking-switch.mjs),
  and switch tracking on only for the real deploy (step 10).
- **A converter that skips what it does not know.** A page splitter that passes quietly over blocks it does not
  recognise loses whole bands of a page, and only the comparison with the live page notices. The splitter must
  list every block it did not turn into a section. Add a block to `SKIP_BLOCKS` only after looking at it.
- **Raw colours in component tokens.** About 56 component tokens held their own hex values, so changing "border
  grey" in the theme did not change every border. The check now fails on a raw colour anywhere but the
  primitive, semantic and shadow tokens.
- **A token with a name the theme already has.** A new token that reuses an old name in the same block silently
  replaces it: on the real move that moved sections on two finished pages by up to 400 px. Search the theme for the
  name first; the check (rule 7) fails on a duplicate, and after any change to a shared part you re-run QA on every
  finished page (lesson 26).
- **Tool folders get committed.** Add `.claude/`, `.playwright-mcp/` and `test-results/` to `.gitignore` in the
  first commit. A session log can hold a password.

Next: [Step 05. Build the first page](05-build-the-first-page.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
