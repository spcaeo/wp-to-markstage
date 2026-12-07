# Step 07. Compare with the live site

**Goal:** proof, in numbers, that the new page looks like the live page, on a desktop and on a phone.

"It looks right to me" is not enough: a 20-pixel gap repeated 17 times is a page that feels different.

## What you do

Ask for a measured comparison. Read the table it gives back. Then look at both pages yourself, side by side, on
your own screen and your phone.

## What you give the AI

```
Compare my new home page with the live one, at 1440 and 390 pixels wide. For every section, measure its top and
bottom edge and its height on both pages, and show me a table with the differences. Scroll through each page
first and wait for every fade-in animation and every picture to finish, and measure the section edges, not
the moving text inside them. Any section that differs by more than 5 pixels: find the cause and fix it, or
tell me why it is fine.
```

## What the AI does

- Opens both pages in one headless browser, at 1440 and then 390 pixels wide.
- Scrolls to the bottom and back so lazy pictures load and scroll animations finish.
- Measures each section's box (its top edge, bottom edge and height) on both pages and lines them up by heading.
- Finds the cause of each gap, fixes it in the theme file or the shared section part, and measures again.
- Closes its browser.

## How you check it worked

- A table where every section is within about 5 pixels of live, at both widths.
- A short list of known, accepted differences, each with a reason. Examples from the real move: picture badges
  25% larger because the live site served smaller copies of the same files; hand-drawn arrows within a pixel or
  two of the originals.

## Common problems

- **Blank areas in full-page screenshots.** Sections that fade in as you scroll do not appear in a full-page
  screenshot, because the screenshot never scrolls. Measure instead of comparing pictures, or scroll first.
- **False gaps from animations.** On the real move a 22-pixel "difference" was the live page's fade-in caught
  half-way. Measure the edges of section bands, which the animation does not move.
- **The whole page is much shorter than live.** Look for pictures without sizes first (step 05). On the real move
  this explained a gap of about 1,000 pixels.
- **A small gap that repeats.** One wrong spacing value in a shared part shows up in every section. Fix it in the
  theme file once, not in each section.
- **Popups cover the live page.** A cookie banner or an exit popup can cover what you are measuring. Close it
  first, and note any section you could not see.

Next: [Step 08. Checks before "done"](08-done-checks.md)
