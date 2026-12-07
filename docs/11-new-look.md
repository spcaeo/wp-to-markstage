# Step 11. The new look (phase B)

**Goal:** the site gets a new look by changing the theme file and the shared components. The content files do
not change. Every page keeps working in the editor.

> **Honest note.** Phase B had not started on the real move when this guide was written. This page describes
> how the foundation was built to make it fast. Test the editor's "Design & Code" token pickers on a copy before
> you promise your team they can restyle from the editor.

**When:** only after phase A is finished and checked (steps 05 to 09). Going live with today's look first
(step 10) means one change at a time: if something breaks, you know which change did it. You may choose to
restyle before going live instead; decide with the AI.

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
- Runs the colour check and the four done-checks.

## How you check it worked

- `git diff` shows no change under `src/content/` (the content files).
- Switching the import back to the old theme brings back the old look. That proves the theme holds the look.
- The editor still opens, edits and saves every page type.

## Common problems

- **Colours in components.** If any component typed its own colour, the new theme cannot reach it. The colour
  check in the build exists for this moment.
- **One-off components.** A section that was copied instead of given a variant must be restyled twice. Merge it
  into its pattern first.
- **The reference site's code is not reusable.** Expected (see step 03). Its token values are what you need.

Back to the [README](../README.md).
