---
title: "Step 07. Compare with live: the QA check after every page"
description: "An automatic QA check compares each new page with the live one, on a desktop and a phone, and tests that it can be edited."
---

# Step 07. Compare with live: the QA check after every page

**Goal:** proof, by a machine, that each new page has everything the live page has, looks the same on a desktop
and on a phone, and can be edited in Markstage. A page is **not done until its QA check passes**.

"QA" means quality assurance: checking the work against what it should be. "It looks right to me" is not enough:
a 20-pixel gap repeated in every section is a page that feels different, and a paragraph missing inside a closed
accordion is invisible at a glance.

This check runs after **every** page, not once at the end: the home page in step 05, the settings in step 06,
every other page in step 09, and the whole built site in step 10.

## What you do

Nothing technical. After each page, the AI runs the check and shows you the report in simple words: what passed,
what failed, what it fixed. Read the summary. Then look at both pages yourself, side by side, on your own screen
and your phone.

## What you give the AI

```
Run the QA check for <path, for example /about/> and show me the report in simple words: what passed, what
failed, and what you fixed. Do not tell me the page is done until it passes. Links to pages we have not
converted yet are "not converted yet", not failures.
```

## The command

```
npm run qa -- /about/
```

One or more paths. It opens the live page and the new page in one headless browser (a browser with no window),
compares them, and writes a report per page into `qa/reports/` (a readable `.md` file and a `.json` file for
tools). It ends with PASS, PASS with warnings, or FAIL. A FAIL stops the "done".

## What it checks

| # | Check | Passes when | Notes |
|---|---|---|---|
| 1 | **All visible text** | Every block of text on the live page is on the new page | Also the text inside accordions, tabs and sliders, which is opened or read even when hidden |
| 2 | **Heading outline** | Same headings, same levels, in the same order, and exactly one H1 | H1 is the page's main heading |
| 3 | **Every link** | Every link on the live page is on the new page, with the same target; no link is broken | A link to a page not converted yet is listed as "not converted yet", not a failure |
| 4 | **Pictures and alt text** | Every picture is there, loads, and keeps its alt text (the description read aloud to blind visitors) | |
| 5 | **SEO and head tags** | Same title, description, canonical, robots, Open Graph tags and structured data | Structured data compared by type and content (for example the FAQ questions) |
| 6 | **Header, footer and menus** | Every menu item, footer link and legal link is there | Same on every page, so checked once per run |
| 7 | **Layout** | Each section's top edge and height are within 8 pixels of live, at 1440 and 390 pixels wide | Fade-in effects are switched off first; anything more than 8 pixels off is flagged |
| 8 | **Accessibility** | No new serious or critical problems | Uses axe (a standard accessibility checker). Fails only on serious or critical problems the live page does not already have |
| 9 | **Console errors and failed requests** | No script errors and no missing files on the new page | |
| 10 | **Editor coverage** | Every visible text on the new page is bound to a Markstage field | Visible text with no Markstage binding is text nobody can edit; it fails the check |
| 11 | **Markets (languages and regions)** | Each copy of the page has the right `html lang`, a canonical to itself, the full hreflang set both ways (each copy lists every copy and itself), `x-default` pointing at the primary market, and every copy answers 200 | Only when you have more than one market. A canonical from one market's copy to another's is a failure |

**On the built site.** The last run of a page, and the final run of the whole site (step 10), goes against the
built site on the preview server (`npm run build`, then `npm run preview`, on your `<preview-port>`) instead of
the dev server. That is what visitors will get.

**Speed.** Lighthouse (Google's page speed check) runs only on the built site, at the end (step 10). The dev server
is not built for speed, so measuring it there would mislead.

## What the AI does

- Runs the check, reads the report, and fixes the causes: in the converter (missing text, links, pictures), in the
  theme file or a shared part (spacing that repeats in every section), in the page's head (SEO tags).
- Re-runs until it passes, then shows you the summary.
- Writes the result into `conversion/PROGRESS.md` (the page's line says "QA pass" and names the report).
- Closes its browser.

## How you check it worked

- The summary says **PASS** (or PASS with warnings, each warning explained in one line).
- A short list of known, accepted differences, each with a reason. Examples from the real move: picture badges
  25% larger because the live site served smaller copies of the same files; hand-drawn arrows within a pixel or
  two of the originals.

## Common problems

- **Blank areas in full-page screenshots.** Sections that fade in as you scroll do not appear in a full-page
  screenshot, because the screenshot never scrolls. The QA check measures instead, with fade-ins switched off.
- **False gaps from animations.** On the real move a 22-pixel "difference" was the live page's fade-in caught
  half-way. The check measures the edges of section bands, which animations do not move.
- **The whole page is much shorter than live.** Look for pictures without sizes first (step 05). On the real move
  this explained a gap of about 1,000 pixels.
- **A small gap that repeats.** One wrong spacing value in a shared part shows up in every section. Fix it in the
  theme file once, not in each section.
- **Popups cover the live page.** A cookie banner or an exit popup can cover what you are measuring. The check
  closes or blocks them first and notes any section it could not see.
- **Text that is not editable.** Check 10 fails when a word is visible but has no Markstage field behind it,
  usually a label typed into a component. Move it into a content file.

## Sparing the old live site

The old site is still serving real visitors while you check against it. Do not hammer it (lesson 30):

- **One live reader at a time.** A run takes a lock before it opens a live page, and waits if another run has it.
- **A shared cache of each live page**, kept about 12 hours. The old site is not changing while you move it, so
  every builder and every re-run reads the same saved copy.
- **Link statuses from the crawl inventory** (step 02), not from probing live.
- **If the live site slows down, stop all live requests** until it is back to normal.

## The tool

`npm run qa` lives in the new site's `tools/qa/`, copied from `templates/tools/qa/` in this guide.

Next: [Step 08. Checks before "done"](08-done-checks.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
