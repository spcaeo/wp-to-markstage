---
title: "Step 05. Build the first page"
description: "Rebuild the home page from your WordPress content, looking like today and fully editable in Markstage."
---

# Step 05. Build the first page

**Goal:** the home page, rebuilt from the WordPress content, looking like today, every field editable in
Markstage on your computer.

## Why one page first

The first pages build the shared parts: the section components, their converters and the theme. Later pages
reuse them. So a mistake shows up early, on one page, when it is cheap to fix, instead of on a hundred pages at
the end. That is why the first **4 to 5 pages go one at a time**: the home page now, then (in step 09) one page
of each main template, each checked in the Markstage editor and against the live site before the next starts.
Only then does the AI convert the rest, in batches by template.

## Which tool for this page

A home page is a **section-built page**: bands of different patterns (a hero, cards, tabs, an FAQ, a call to
action). Those go through the converters you write in this step. Flowing articles (blog posts) are different:
they go through Markstage's own WordPress importer, in step 09. Step 09 shows how to tell the two kinds apart.
Do not write your own article converter.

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
- One converter per section type (Markstage has no importer for section pages yet, so these are ours). The
  words, pictures and links come from WordPress through the converter, never typed by hand.
- Follow docs/BUILDING.md. Compare each section with the live site at 1440 and 390 pixels wide.
- When it is built, run the QA check (npm run qa -- /) and fix everything it finds before you tell me it is
  ready. Show me the report in simple words.
- If you use several builders: only you (the lead) commit; each builder owns its own folders; only you start
  or restart the local server; each builder uses its own headless browser and closes it.
```

## What the AI does

- Lists the home page's sections from the WordPress content (seventeen on the real move) and groups them into
  section types (here thirteen: a hero, cards with four variants, tabs, a process, an FAQ, logos, a
  call-to-action and others).
- For each type: a folder with its fields (`schema.ts`) and its component (`Section.astro`), plus a converter
  (`migration/convert/sections/<type>.mjs`) that reads that section's WordPress HTML.
- Downloads every picture the page uses into `public/uploads/` (same folder names as WordPress), and reads each
  picture's real width and height from the file.
- Runs the converter, which writes `src/content/pages/home.json`. The converter fails loudly: every top-level
  block of the WordPress page is either a section, known page furniture the site left out on purpose
  (`SKIP_BLOCKS` in `migration/config.mjs`, one line and one reason each), or listed as "not recognised" and the
  run stops. It prints what it skipped, so nothing disappears quietly.
- Restarts the local server so it sees the new section types.
- Measures each section against the live page (see step 07).
- Runs the QA check against the live home page (step 07) and fixes what it finds.
- Checks Markstage's docs before writing anything the site might get from Markstage itself (a head tag, structured
  data, a form check, a redirect, the release line), as in principle 2.
- Writes no structured data of its own: the FAQ section stores only its questions and answers, and `<Head>` builds
  the data from them.
- Opens the page in the editor, changes one word, saves, and checks that only that word changed in the file.
- If you have more than one market: checks the home page in each market's copy (for example `/` and `/en-ca/`):
  each has its own `lang`, a canonical to itself, and the same hreflang set plus `x-default` (written by Markstage's
  `<Head>`, not by site code). The footer's country switch goes to the same page in the other market.
- Marks the home page "QA pass" in `conversion/PROGRESS.md`.

## How you check it worked

1. Open the link the AI gives (`http://127.0.0.1:<dev-port>/markstage/`), then the home page.
2. Click a heading on the page, type a word, press Save.
3. Ask the AI: "show me `git diff` of the home page file". Only your word changed.
4. Click a section in the outline: its side panel shows its other fields (buttons, links, pictures).
5. Ask the AI to undo your test edit.
6. Read the QA report summary the AI shows you. It should say PASS.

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
- **The converter ran clean but a band is missing.** The splitter must never skip a block it does not
  recognise without saying so. On the real move the first splitter did, and only the QA check against the live
  page showed a missing section. Look at the list the converter prints ("not recognised", "left out on purpose")
  after every run. Add a block to `SKIP_BLOCKS` only after you have looked at it, with the reason.
- **Two FAQ blocks for Google.** WordPress may store FAQ structured data in the page, and Markstage's `<Head>`
  builds its own FAQPage from the `faq` section. Keep only the one Markstage builds: the converter drops the
  stored copy (`stripBuilt()` in `migration/convert/pages.mjs`). Do the same for the organization, site, page and
  breadcrumb data, which `<Head>` also builds. Markstage builds Organization (give it the fuller company data once,
  in `head.json`), Service (a page's `serviceNode`), WebSite, WebPage, BreadcrumbList and FAQPage. Keep a
  page-level extra node only for what it cannot say (for example schema.org `Country` nodes in `areaServed`).
  Check the head on the **built** site, not the dev server (lesson 29).
- **A half-built page stops everyone.** Astro reads every content file, so one page that is not valid yet stops
  every build and dev server. While you build a page, write it with `--partial --out <scratch>` or work in a scratch
  copy of the site, and move the page into the shared folder only when the build passes there (lesson 25).
- **"Prove" the converter did not change the pages.** Never with `--force` over the real pages (lesson 24). Use
  `node migration/convert/pages.mjs --all --out <scratch>` and `diff -r <scratch> src/content/pages`.

Next: [Step 06. Site settings](06-site-settings.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
