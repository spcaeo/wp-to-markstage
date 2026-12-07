# Step 05. Build the first page

**Goal:** the home page, rebuilt from the WordPress content, looking like today, every field editable in
Markstage on your computer.

## What you do

1. Ask for the home page (prompt below).
2. Wait. The AI may split the work between several helpers ("builders"), each owning its own sections.
3. When it says ready, open the editor link it gives you, click a heading, change a word, save, and see it change.

## What you give the AI

```
Build my home page in Markstage on my computer, looking exactly like the live home page today, and tell me when
it is ready for me to review in a fully working Markstage editor.
- One section type per pattern on the page (hero, cards, FAQ, testimonials ...), each with named variants
  where the layout really differs. Reuse the shared parts.
- One converter per section type. The words, pictures and links come from WordPress through the converter,
  never typed by hand.
- Follow docs/BUILDING.md. Compare each section with the live site at 1440 and 390 pixels wide.
- If you use several builders: only you (the lead) commit; each builder owns its own folders; only you start
  or restart the local server; each builder uses its own headless browser and closes it.
```

## What the AI does

- Lists the home page's sections from the WordPress content (17 on the real move) and groups them into section
  types (here 13 types: hero, cards with 4 variants, problems, case rows, badges, tabs, process, plans, tech
  stack, testimonials, FAQ, logos and call-to-action).
- For each type: a folder with its fields (`schema.ts`) and its component (`Section.astro`), plus a converter
  (`migration/convert/sections/<type>.mjs`) that reads that section's WordPress HTML.
- Downloads every picture the page uses into `public/uploads/` (same folder names as WordPress), and reads each
  picture's real width and height from the file.
- Runs the converter, which writes `src/content/pages/home.json`.
- Restarts the local server so it sees the new section types.
- Measures each section against the live page (see step 07).
- Opens the page in the editor, changes one word, saves, and checks that only that word changed in the file.

## How you check it worked

1. Open the link the AI gives (usually `http://127.0.0.1:18237/markstage/`), then the home page.
2. Click a heading on the page, type a word, press Save.
3. Ask the AI: "show me `git diff` of the home page file". Only your word changed.
4. Click a section in the outline: its side panel shows its other fields (buttons, links, pictures).
5. Ask the AI to undo your test edit.

## Common problems

- **A new section does not appear in the editor or on the page.** The local server reads the list of section
  types when it starts. After a new section folder is added, the server must be restarted. Only one person (the
  lead) restarts it; builders check their work with a build meanwhile.
- **A value shows on the page but not in the editor.** Markstage learns fields from the file. A value filled in
  by a schema default, and missing from the file, is invisible to the editor. Every field must be written in the
  file; `templates/site/src/lib/cms/explicit.ts` stops the build when one is not.
- **Builders sweep each other's files into their commits.** Several builders in one folder share one git
  "staging area". On the real move one commit picked up 66 files from other builders, and a later fix dropped
  another builder's work. Rule: only the lead commits, path by path.
- **One builder closes everyone's browser.** A shared browser tool closed for all when one builder finished. Each
  builder uses its own headless browser.
- **Pictures make the page jump.** WordPress HTML rarely has picture sizes. Without them the page jumps as
  pictures load, and sections measure shorter than live (about 1,000 pixels on the real home page). The
  converter must add each picture's size from the file (`templates/site/migration/lib/sizes.mjs`).
- **Two FAQ blocks for Google.** WordPress may store FAQ structured data in the page, and the new FAQ section
  makes its own. Keep only the one made from the FAQ section.

Next: [Step 06. Site settings](06-site-settings.md)
