---
title: "Step 11. The new look (phase B)"
description: "Give the site a new look by changing the theme file and the shared components, without touching the content."
---

# Step 11. The new look (phase B)

**Goal:** the site gets a new look by changing the theme file and the shared components. The content files do
not change. Every page keeps working in the editor.

> **Honest note.** Phase B had not started on the real move when this guide was written. This page describes
> how the foundation was built to make it fast. Test the editor's "Design & Code" token pickers on a copy before
> you promise your team they can restyle from the editor.

**When:** only after phase A is finished and checked (steps 05 to 09). Going live with today's look first
(step 10) is the recommended order: one change at a time, so if something breaks, you know which change did it.
You may choose to restyle before going live instead; the wizard asks you.

## The gate: the theme must be ready first

Phase B does not start until both of these pass (step 08, checks 6 and 7):

1. **No design values in components.** `node tools/check-components.mjs` passes: every colour, font, size, line
   height, radius, shadow and motion value comes from the theme file, and in the theme file every colour in a
   component token is `var(--color-...)` or `color-mix()` of those (raw colours stay in `--p-*`, `--color-*` and
   `--shadow-*`). Otherwise a second theme would have to repeat each raw colour, and would miss some.
2. **The theme-swap test.** `npm run test:theme` passes. It builds the site with a loud test theme (every
   token set to an obviously different value) and checks that **every page, the header, the footer and every
   popup** changed. Anything that did not change is hard-wired and must be moved into the theme first. It also
   checks that the real theme still gives exactly today's look (compared with a baseline saved before the values
   were moved into tokens), and that the real files were not touched.

If the gate fails, the restyle would miss those places. Fix them in phase A terms (move the value into a token),
re-run both, then start.

## What you do

1. Point the AI at the look you want: a live site address, and its code folder if you have it.
2. Review the new look on one page (the home page), then the shared parts, then the rest.

## What you give the AI

```
Phase B: restyle the site to look close to <reference-site-url> (code, if useful: <reference-code-folder>).
Copy its look, not its code: colours, fonts, sizes, spacing, radii, shadows, buttons, cards and section styles.
- Make a second theme file with the same token names, and switch the site to it in one line.
- Change shared components and add named variants only where a layout really differs.
- Do not change any content file. Do not add colours to components.
- Show me the home page first, at desktop and phone width, before you touch anything else.
```

## What the AI does

- Measures the reference site's tokens (as in the step 03 audit) and writes `theme/<new-name>.css` with the same
  token names as today's theme.
- Switches `src/styles/index.css` to import the new theme. That one line changes every page.
- Adjusts shared components where the layout differs (for example a hero with the picture on top), as named
  variants, so a page can choose.
- Runs the design-value check, the theme-swap test and the done-checks, including the QA check (with the
  layout check expected to differ now: the look changed on purpose; text, links, SEO and editability must still
  pass).

## How you check it worked

- `git diff` shows no change under `src/content/` (the content files).
- Switching the import back to the old theme brings back the old look. That proves the theme holds the look.
- The editor still opens, edits and saves every page type.

## Common problems

- **Design values in components.** If any component typed its own colour, size or font, the new theme cannot
  reach it. The design-value check in the build and the theme-swap test exist for this moment.
- **One-off components.** A section that was copied instead of given a variant must be restyled twice. Merge it
  into its pattern first.
- **The reference site's code is not reusable.** Expected (see step 03). Its token values are what you need.

Back to the [guide home](index.md).

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
