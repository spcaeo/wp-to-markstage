# Step 04. Foundation

**Goal:** a new site project with everything that later work depends on: the pinned Markstage version, one theme
file, a section framework, the converter skeleton, the build checks and a rule file for every builder. No pages
yet beyond a first test.

Build this before any page. Fixing a foundation later stops all page work.

## What you do

Ask for the foundation. Then check four things (below). This step is short for you and long for the AI.

## What you give the AI

```
Build the foundation of the new site in <your-project-folder>/site. Pages come later.
- Start from Markstage's starter (create-site.mjs), packages in vendor/, and pin the exact Markstage commit.
- Remove the starter's blog content. Content is JSON pages made of sections.
- One theme file with three layers of design tokens: primitives (the raw palette), semantic roles (text,
  surface, brand, heading font) and component tokens (button, card, section padding). Values measured from
  the live site. Components may only read tokens.
- A section framework: one folder per section type with schema.ts and Section.astro, registered automatically.
  Shared field shapes (image, link, button, rich text, section head). Named variants for real layout
  differences.
- Collections for pages, menus and site settings.
- A page converter that splits the WordPress content into sections and runs one converter per section type.
  It must stop on any section it cannot convert: no raw HTML fallback.
- Build checks: no colour written in a component; every field written in the content file; no editor
  attributes in the built site.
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
- Writes `markstage.config.mjs`: pages, menus and settings collections, the media folder, the editor's CSS.
- Writes the converter (`migration/convert/pages.mjs`) and its helpers for HTML, media and picture sizes.
- Writes the checks into `npm run build`, so they cannot be skipped.
- Writes `docs/BUILDING.md` from `templates/site/docs/BUILDING.md`.
- Builds two simple sections (for example a call-to-action band and a logo strip) to prove the pattern, then
  starts the local editor.

## How you check it worked

1. The AI shows `npm run build` passing.
2. It shows that the built site has **0** `data-ms-` attributes (the editor's markers must never reach visitors).
3. It opens `http://127.0.0.1:18237/markstage/` and the editor lists Pages, Menus and Site settings.
4. `git log` shows a commit named something like "Foundation".

## Common problems

- **Markstage is not on npm.** Use `create-site.mjs` and `vendor/`; do not link to a folder outside the project
  (`file:../markstage`), which breaks on any other machine.
- **A colour sneaks into a component.** It happened on the real move in the very first component. The check
  (`templates/site/tools/check-components.mjs`) is what catches it; keep it in `npm run build`.
- **Versions "latest".** Pin every package to an exact version (for example `"astro": "7.4.4"`), so the site
  builds the same next month.
- **Tool folders get committed.** Add `.claude/`, `.playwright-mcp/` and `test-results/` to `.gitignore` in the
  first commit. A session log can hold a password.

Next: [Step 05. Build the first page](05-build-the-first-page.md)
