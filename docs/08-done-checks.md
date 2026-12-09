---
title: "Step 08. Checks before \"done\""
description: "The checks every page must pass before it counts as done, and two more that prove the theme is ready."
---

# Step 08. Checks before "done"

**Goal:** a page is only "done" when five checks pass, each one run and seen, not assumed. Ask for them for
every page, every time. Before phase B, two more checks prove the theme is ready.

## The five checks for every page

| # | Check | What it proves | How the AI runs it |
|---|---|---|---|
| 1 | **The build passes** | The site can be published. The design-value check and the "every field written" check also pass, because they run inside the build | `npm run build` |
| 2 | **No editor markers in the built site** | Visitors never get Markstage's editing attributes | `grep -c 'data-ms-' dist/index.html` (and other built pages) shows `0` |
| 3 | **The editor opens, edits and saves one field** | The page really is editable, not only displayed | Open the page in the editor, change one word on the page, Save, `git diff` shows only that word, then undo |
| 4 | **The QA check passes** | Same text, headings, links, pictures, SEO, header and footer, layout, accessibility; no console errors; every visible word editable | `npm run qa -- <path>` (step 07) |
| 5 | **The QA check passes on the built site** | What visitors get is right, not only the dev server | `npm run qa -- <path> --local http://127.0.0.1:<preview-port>` with the preview server running |

**Compare with the old page on eight points.** Checks 4 and 5 together are the proof that a page is done. Before
you say "done", the page must have been compared with the old one for: content, headings, links, images,
head and SEO, layout bands at desktop and phone widths, and accessibility; plus an editor test where one edit
changes **exactly one field** in git (check 3). Check the head on the **built** site, not the dev server
(lesson 35).

## The final audit, before going live

When every page is done, run one audit of the whole site by fresh agents who did not build it (lesson 36): the
53-point checklist `templates/site/docs/AUDIT-CHECKLIST.md`, a frozen build, a `findings.json` row per page and
item, a fix round, then a re-check by new auditors on a fresh frozen build that marks every earlier row FIXED,
STILL OPEN, EXPECTED or NEW. Errors the old site has are fixed, not copied, and each is written in one differences
file (lesson 37). The brief to give each auditor is `templates/site/docs/AUDIT-BRIEF.md`. Lessons 36 to 44 say what
the real audit found: dates, redirects, per-page CSS, layout-safe accessibility fixes and more.

## The two checks before phase B (the theme is ready)

| # | Check | What it proves | How the AI runs it |
|---|---|---|---|
| 6 | **No design values in components, and no raw colours in component tokens** | Every colour, font, size, line height, radius, shadow and motion value comes from the theme file, and inside the theme file every colour in a component token is `var(--color-...)` or `color-mix()` of those: raw colours stand only in primitives (`--p-*`), semantic colour names (`--color-*`) and shadows (`--shadow-*`) | `node tools/check-components.mjs` (also inside `npm run build`) |
| 7 | **The theme-swap test** | Swapping the theme file changes every page, the header, the footer and every popup, and the real theme still gives exactly today's look | `npm run test:theme` (save the baseline first: `node tools/theme-swap-test.mjs --save-baseline`, before moving values into tokens) |

Run checks 6 and 7 at the end of phase A, and again whenever a new section type is added.

**Why check 6 looks inside the theme too.** A theme with three layers (primitives, semantic colour names,
component tokens) only works if the colour in a component token comes from the semantic layer. On the real move
about 56 component tokens held their own raw colours, so changing "border grey" in one place did not change every
border, and a restyle would have missed them. Move each raw colour into a `--color-*` name, then let the component
token read it. A rare exception goes in the check's `allowThemeColours` list, with a reason; the list is empty by
default.

## What you give the AI

```
Before you tell me the page is done, run these checks and show me the result of each, saying what you ran
and what you saw:
1) npm run build passes;
2) the built pages contain no data-ms- attributes;
3) in the editor, change one word on the page, save, show me git diff (only that word), then undo it;
4) npm run qa -- <path> passes, and show me the report in simple words;
5) the same QA check against the built site on the preview server.
Then commit, update conversion/PROGRESS.md, and tell me what you cleaned up (browsers, servers, scratch files).
```

Before phase B:

```
Phase A is finished. Prove the theme is ready: run the design-value check and the theme-swap test, and show me
the result in simple words. If any component still has its own colour, size or font, or any component token
in the theme holds a raw colour instead of var(--color-...), move it into the theme file and run both again.
```

## What the AI does

Runs each check and reports it per line: what was run, what was seen. Commits. Updates the progress file. Writes
one "Cleaned: ..." line.

## How you check it worked

- Each line says **ran** and gives a result, not "should work".
- Try check 3 yourself once. It takes a minute and is the one that matters most to your team.

## Common problems

- **"Done" without check 3.** A page can build and look perfect and still not be editable (see step 06). Always
  ask for an edit-and-save test.
- **QA passes on the dev server but fails on the built site.** Usually a picture or a script path that only the
  dev server serves. Fix it before calling the page done.
- **A report that over-claims.** A helper's report reads the same whether it ran a check or not. Ask "what did
  you run, and what did you see?"
- **Leftovers.** Browsers, local servers and screenshot folders left running or lying around slow your computer.
  Ask for the "Cleaned:" line every time.

Next: [Step 09. All other pages](09-all-other-pages.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
