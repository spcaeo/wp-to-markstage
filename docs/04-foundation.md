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
- Markets from conversion/PROGRESS.md, built in now even if only one goes live first: Markstage `locales`
  (code, prefix, default, label, spelling, xDefault; Markstage docs/CONFIG.md "Locales and hreflang"). The
  primary market at the root (prefix ''), each extra market under its folder. One head helper for every page:
  html lang per copy, og:locale, a canonical that points at the copy itself, the same hreflang set on every copy
  plus x-default (the primary market), hreflang alternates in the sitemap. No redirect by visitor location. A
  country switch in the footer that links to the same page in the other market, editable in Markstage.
- A page converter that splits the WordPress content into sections and runs one converter per section type.
  It must stop on any section it cannot convert: no raw HTML fallback.
- Build checks: no literal design value in a component (colour, font, size, line height, radius, shadow,
  motion), no token used that the theme does not define; every field written in the content file; no editor
  attributes in the built site.
- A theme-swap test (tools/theme-swap-test.mjs): a loud test theme must change every page, header, footer and
  popup; the real theme must still give exactly today's look (a baseline saved before values move into tokens).
- The QA tool (npm run qa -- <path>) that cross-checks a page against the live page (see step 07).
- The ports from conversion/PROGRESS.md: run node templates/tools/pick-port.mjs --port <dev-port> --write
  conversion/site/package.json, which checks the dev port and the preview port (dev + 2) are still free and
  writes them into the dev and preview scripts with --host 127.0.0.1. If they are taken, it picks new ones:
  update conversion/PROGRESS.md.
- The release line in the footer: version, build number, build time.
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
- Adds the head helper from `templates/site/src/lib/seo/i18n.mjs` (lang, og:locale, self canonical, hreflang
  set, x-default) and the footer country switch from `templates/site/src/components/region/`.
- Writes the converter (`migration/convert/pages.mjs`) and its helpers for HTML, media and picture sizes.
- Writes the checks into `npm run build`, so they cannot be skipped. Adds `npm run qa` and
  `npm run test:theme`.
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
6. If you have a second market: the AI opens the home page in both markets and shows you the head tags. Each copy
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
- **Tool folders get committed.** Add `.claude/`, `.playwright-mcp/` and `test-results/` to `.gitignore` in the
  first commit. A session log can hold a password.

Next: [Step 05. Build the first page](05-build-the-first-page.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
