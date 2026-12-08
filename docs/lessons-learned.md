---
title: "Lessons learned"
description: "What went wrong on a real WordPress to Markstage move, what it cost, and the rule that prevents it now."
---

# Lessons learned

Every lesson below happened on the real move (one day, December 2026: a healthcare software company's site,
about a hundred and fifty pages, moved by an AI lead with several AI builders working side by side). Each one says what
happened, what it cost, and the rule now. Where a tool can enforce the rule, the tool is named.

## Using what Markstage already has

### 1. We hand-built what Markstage already had

- **What happened.** The foundation, the home page and the settings were built first, with site code for each
  job. Only afterwards did a read-only audit compare the site with Markstage's own docs.
  It found:
  - five Markstage features that needed only a few lines of settings and were not switched on: the head kit
    (tracking codes, `llms.txt`, Markdown copies of every page), page types and frames, authors, topics, and
    the Redirects screen (which needs a small hook, and nothing is built in);
  - three forms posting to **one** form id, so the server could only check what the three had in common, when
    Markstage already lets each form have its own id and required fields;
  - a visitor's-city lookup that the old site did from the browser, with a key visible in the page, and that the
    new site was set to copy, when Markstage's server does it itself from a city database, with no key;
  - a build number kept in a counter file on one machine, which would have gone back to 1 when the server built
    the site (Markstage counts git commits);
  - the plan for the articles was to write more of the site's own converters, when Markstage's WordPress
    importer does posts, custom types, ACF fields, SEO titles, authors, pictures and old addresses. Only the
    landing pages (made of sections) really need our own converters, because the importer cannot fill JSON
    sections yet.
- **What it cost.** The audit came before the articles were converted and before going live, so the cost was
  rework, not a launch problem: the forms need to be split, the redirects hook written, the source of the build
  number changed, the features switched on late, and the plan for the articles changed from our own converters to
  Markstage's importer. Found after a hundred articles, the same lesson would have cost far more. Some site code
  (an SEO head part, stored structured data) had also begun to grow for a job every site has, which only this
  site's team can maintain. One audit caught all of this, not the process.
- **The rule now.** Markstage's features first (principle 2). Before site code, look in Markstage's docs for a
  feature, and switch it on. Step 03 has the checklist, and step 04 switches the features on before any page. If a
  feature is really missing, write the generic proposal for Markstage and open an issue **before** writing site
  code; the stop-gap is small, marked temporary, and names what will replace it. A WordPress site uses WordPress's
  features, not raw PHP; a Markstage site uses Markstage's features, and Astro is only the engine underneath.

## Building with several AI builders at once

### 2. New section types need a server restart

- **What happened.** A builder added five new section folders. The local server kept showing only the three old
  sections on the home page, though the content file listed eleven. The site finds its section types when the
  server starts, so new folders stay invisible until a restart.
- **What it cost.** A blocked builder and a round of messages; the builder could not restart the server itself.
- **The rule.** One person (the lead) owns the local server and restarts it after any new section folder.
  Builders check their own work with a build (`astro build`) while they wait.

### 3. Builders sharing one git folder swept up each other's files

- **What happened.** Three builders worked in one folder. Git has one "staging area" per folder, so whatever any
  builder had staged went into whoever committed next. One commit swept in 66 files from other builders. Undoing
  it wiped everyone's staged files, and a later fix to a commit dropped another builder's work, which had to be
  committed again. A "don't commit" message arrived after the builders had already committed, because a builder
  reads messages only between its steps.
- **What it cost.** Three rounds of checking that no work was lost, and a commit history that had to be
  re-checked by hand.
- **The rule.** Only the lead commits, listing paths explicitly. Put this rule in each builder's first brief,
  not in a later message. Or give each builder its own copy of the project (a git worktree).

### 4. Closing a shared browser closed it for everyone

- **What happened.** Builders used one shared browser tool. When one builder finished and closed "its" browser,
  it closed the shared browser for every other builder in the middle of their checks.
- **What it cost.** Interrupted checks that had to be started again.
- **The rule.** Each builder starts and closes its own headless browser. Never close a browser you did not open.

### 5. Reports that over-claim, and messages that arrive late

- **What happened.** Builders' reports read the same whether a check was run or only assumed. Messages to a busy
  builder waited until its current step finished.
- **What it cost.** The lead re-checked every handoff against the disk (the commits, the files, the running
  processes).
- **The rule.** Every report says per claim: ran, or inferred. Every rule a builder needs goes in its first brief.

## Making everything editable

### 6. Schema defaults were invisible in the editor

- **What happened.** Markstage learns a page's fields from the data in its file. Some values came from a schema
  default (for example a section's background "white") and were not written in the file. They showed on the
  site but did not appear in the editor, so nobody could change them.
- **What it cost.** A check was added, and it found 7 real gaps, fixed in the converters.
- **The rule.** Every field is written in the file. `templates/site/src/lib/cms/explicit.ts` stops every build and
  every local render with the exact missing paths.

### 7. Markstage only edits fields inside `sections` on the page

- **What happened.** The header, footer and popup words lived at the top of a settings file. The editor opened
  the settings page and let you type in the footer, but Save did nothing. Markstage, as a safety rule, only
  accepts on-page edits whose field path starts with `sections.<number>`.
- **What it cost.** An extra builder round: the settings were reshaped into locked "parts" (one per area, each
  exactly once) inside `sections`, drawn on their own hidden settings page. About 92 fields then became
  clickable on the page, and all the rest editable in the side panel.
- **The rule.** Anything editable lives under `sections`. Site-wide settings are a page of locked parts.

### 8. Words hidden in code

- **What happened.** Small texts were still typed in components: "Skip to content", the 404 page's text (which
  still said "Back to the posts" from the starter, on a site with no posts).
- **What it cost.** Little, because they were caught; on a bigger site they are easy to miss.
- **The rule.** Search components for plain text before calling a page done. Every visible word goes in a
  content file.

## Matching the old look

### 9. Pictures without sizes made the page jump and look short

- **What happened.** WordPress HTML mostly had no width and height on pictures. The new page jumped as pictures
  loaded, and the whole home page measured about 1,000 pixels shorter than live.
- **What it cost.** A full measuring round to find the cause.
- **The rule.** The converter reads each picture's real size from the downloaded file and writes it into the
  content (`templates/site/migration/lib/sizes.mjs`). On the real move this gave about a hundred and forty pictures their sizes in one
  run, and the gap closed.

### 10. The fade-in trap when measuring

- **What happened.** Full-page screenshots of the live site had blank areas, because sections fade in only when
  you scroll to them. Later, a 22-pixel "difference" turned out to be the live page's fade-in caught half-way.
- **What it cost.** Time chasing differences that were not real.
- **The rule.** Scroll through the page and wait before measuring. Measure section band edges, which animations
  do not move, not headings. Compare at 1440 and 390 pixels wide.

### 11. A small spacing gap repeats in every section

- **What happened.** After the big gaps were fixed, many sections still sat about 20 pixels off. Most of it was
  one spacing rule (a gap of about 19 pixels above certain sections) repeated wherever that kind of section
  appeared. After the fix, every band lined up with live to within 5 pixels.
- **What it cost.** One more measuring round.
- **The rule.** Fix spacing in the theme file or the shared part, once. Line up sections by their edges to see a
  repeated gap.

## Content and SEO

### 12. Duplicate FAQ structured data

- **What happened.** WordPress stored the home page's structured data for Google, including an FAQ block. The new
  FAQ section also builds an FAQ block from its own questions. The page would have had two, which Google may
  flag.
- **What it cost.** A converter change.
- **The rule.** Structured data is built from the content fields. The converter removes stored copies of
  anything the site now builds itself. Since Markstage 0.6.0 its `<Head>` builds the FAQPage (and the
  organization, site, page and breadcrumbs) itself: the FAQ section no longer writes any, and `stripBuilt()`
  removes all of those types from the stored copy (lesson 23).

### 13. Content that is not in WordPress at all

- **What happened.** The Testimonials type in WordPress was empty, but the testimonials page showed a full page
  of reviews. They were typed into the old front-end code.
- **What it cost.** A separate trace during research.
- **The rule.** The inventory compares what WordPress has with what the live pages show. Plan a source for every
  gap.

### 14. Only copy the media that is used

- **What happened.** The media library had about ten thousand files (about half a gigabyte). Live pages used only a few hundred.
- **The rule.** The converter downloads only the pictures a converted page uses, under the same folder names as
  WordPress, and never downloads a file twice.

## The environment

### 15. Stale content cache in the local server

- **What happened.** After the settings changed shape, the local server showed an error about two header labels
  that no longer existed anywhere in the code. It was reading an old cached copy of the content.
- **What it cost.** A confusing error and a debugging detour.
- **The rule.** After a content shape change, stop the server, delete `.astro/data-store.json` and
  `node_modules/.astro/data-store.json`, and start it again. Never run two dev servers on one folder (lesson 27).

### 16. Markstage is pre-release and not on npm

- **What happened.** `npm view @markstage/astro` returned "not found". The reference site linked to a Markstage
  folder outside its own project, which breaks on any other computer.
- **The rule.** Install with Markstage's `create-site.mjs`, which packs the packages into the site's `vendor/`
  folder. Pin the exact Markstage commit. Test every upgrade on a copy.

### 17. Forms, fonts and other gaps to plan for

- **Forms do not send on your own computer.** The local editor does not serve the form path; only the server does.
- **No file upload.** Markstage forms are text only; an "attach a file" field sends only the file name.
- **No captcha by default, and only one kind.** Only a hidden trap field and a minimum-time check. The old site
  used reCAPTCHA; Cloudflare Turnstile can be added, and it is the only one Markstage has so far.
- **No emails** unless the server's mail settings are set.
- **Paid fonts.** The heading font came from Adobe Fonts. Check the licence for the new address, and keep a
  sized fallback font.
- **A secret in the old site's public code.** A third-party lookup key was visible in the live JavaScript. Replace
  it, and keep keys on the server.
- **The reference site for the new look was a weak code base.** Copy its tokens, not its components.

### 18. Markets are a day-one decision

- **What happened.** A second market (English for another country) was raised only after the foundation and the
  home page were built.
- **What it cost.** The foundation, the head tags of every page, the sitemap and the QA check all have to be
  extended for it. Cheap now with one page; it would have been expensive after every page.
- **The rule.** Ask about markets in step 03. Keep today's URLs at the root for the primary market, put extra
  markets in folders, and build `locales`, hreflang, self canonicals and the country switch into the foundation
  even if only one market goes live first.

### 19. A login shared in chat stays in the chat history

- **What happened.** The WordPress password was pasted into the chat to give access.
- **The rule.** Give the AI a temporary admin account. Keep the login in private memory only, never in the
  project. Change or delete the account when the move is done.

## Tracking, converters and colours (found later on the same move)

### 20. A browser test sent real visits into the live analytics

- **What happened.** Once the site's tracking (the tag manager) was set in Markstage's head kit, a browser test
  opened a local build of the site. The page carried the real tracking tag, so about 4 real visits went into the
  live analytics. The first idea, a command that builds "without tracking", was not safe: the tools and tests run
  the plain build, not the special one.
- **What it cost.** About 4 visits in the live analytics that were never visitors. They cannot be taken back out.
  Browser tests run all day, so it would have grown with every run.
- **The rule now.** Tracking is **off by default** and on only when the real deploy says so. Opt-in, not opt-out.
  `templates/site/tools/tracking-switch.mjs` is imported first in `astro.config.mjs`. It sets Markstage's
  `MARKSTAGE_NO_TRACKING=1` in every build unless `SITE_ENV=production`, and only the Markstage server's build
  environment (`commands.env`) sets that. A test (`npm run test:tracking`) builds the plain way and fails when the
  built pages hold any tracking (`tools/check-tracking.mjs`). Step 04 sets it up; step 10 sets the production
  switch on the server and checks that the live page has the tag.

### 21. A converter that silently dropped blocks

- **What happened.** The page splitter walked into every wrapper and skipped any block it did not recognise,
  without saying so. A page could come out with a whole band missing and the converter still said "done". Only the
  QA check, which compares the new page with the live one, showed the missing sections.
- **What it cost.** Nothing reached the live site, because the QA check caught it. But the converter's "done"
  could not be trusted, and a page that skipped the QA check would have lost a band for good.
- **The rule now.** Converters fail loudly. Every top-level block of a page is a section, known furniture, or an
  error. The furniture (an empty spacer, share buttons) is listed in one place, `SKIP_BLOCKS` in
  `migration/config.mjs`, each with a reason, and the run prints what it left out. Anything else with text or a
  picture stops the run and is listed with its classes and first words (`migration/lib/split.mjs`, with a test).
  Steps 05 and 09.

### 22. Raw colours inside component tokens

- **What happened.** The theme had three layers, and the build check kept raw colours out of components. But the
  component tokens in the theme file (`--card-border`, `--footer-line` and so on) held their own raw colours, about
  56 of them. Changing "border grey" in the theme changed some borders and not others, and a second theme would
  have had to repeat every value.
- **What it cost.** About 56 tokens to move into the semantic layer, and a theme that did not yet give the
  one-place change it promised. A restyle (phase B) would have missed those colours.
- **The rule now.** Every colour in a component token is `var(--color-...)` or `color-mix()` of those. Raw colours
  stand only in primitives (`--p-*`), semantic colour names (`--color-*`) and shadows (`--shadow-*`).
  `templates/site/tools/check-components.mjs` (rule 6) fails the build on a raw colour anywhere else in a theme
  file; `url()` is ignored, and an exemption list exists but is empty by default. Principle 5, steps 06, 08 and 11.

## After Markstage 0.6.0, and many builders at once (found on the same move)

### 23. When Markstage ships a feature, switch your stop-gap to it

- **What happened.** Lesson 1 says: when a feature is missing, add a small stop-gap, marked temporary. The site had
  these: its own SEO head component (title, canonical, hreflang, Open Graph and a graph of structured data), an FAQ
  section that wrote its own FAQ data, the structured data stored from WordPress inside each page, a redirects
  hook with its JSON file, a script that stamped the release line, and its own design-value check. Markstage
  0.6.0 then shipped a feature for each of them:
  `import Head from '@markstage/astro/seo'` (social and organization in the head settings, a "Search and sharing"
  button on each page, the structured data built from the page's fields, and a FAQPage built from each `faq`
  section), `redirects: true` (a `redirects.json` store, Rank Math import, chains followed), `import { release }
  from '@markstage/astro/release'` and `markstage check tokens` (which does not cover every rule of the site's own
  check, so that one stays, next to it). A stop-gap that stays after its feature exists is
  worse than none: the page carries two copies (structured data twice), and the next converter run brings the old
  copy back.
- **What it cost.** A round of switching and checking for each stop-gap. Done without checking, the same switch
  can change a page's head or drop a redirect without a sound, and nobody sees it until a search engine does.
- **The rule now.** Every stop-gap carries a "temporary, waits for ..." comment (principle 2). When a new Markstage
  release comes out, read its changelog and, for each stop-gap, ask whether this release covers it. If it does:
  1. **Save before you switch.** Build the site and run `node tools/snapshot-head.mjs dist <scratch>/before`: it
     saves each page's built `<head>` (one sorted line per tag, one line per structured-data node) and the built
     `_redirects`, `robots.txt` and sitemap.
  2. Switch to the Markstage feature. Build. Run the tool again into `<scratch>/after`.
  3. `diff -r` the two folders and **explain every difference**. A tag that is gone is a bug. A new tag needs a
     reason. A moved tag is nothing.
  4. **Delete the old code and the stored copies.** Delete the structured data stored in the pages that Markstage
     now builds, or the page carries it twice. Change the converter too (`stripBuilt()` in `migration/convert/pages.mjs`
     lists the types), or the next pages bring it back.
  5. Update the templates and steps: point to the Markstage feature first, and keep a template only where
     Markstage has no feature yet. Steps 03 and 04; the templates README.

### 24. Never re-run the converter with `--force` over committed pages to prove it is unchanged

- **What happened.** A builder changed the converter and wanted to show the pages did not change. They ran it with
  `--force` over the pages in the site folder. `--force` means "replace a page even if it was edited", and another
  builder had uncommitted edits in those pages. They were overwritten.
- **What it cost.** The other builder's edits, made again by hand. Nothing had been committed, so git could not
  bring them back.
- **The rule now.** Prove it in a scratch folder: `node migration/convert/pages.mjs --all --out <scratch>`, then
  `diff -r <scratch> src/content/pages`. `--out` writes nothing in the site. And `--force` now refuses a page that
  has changes git has not committed (`migration/lib/target.mjs`, with a test), so it cannot do this again. Steps 05
  and 09; builder rule 7.

### 25. A half-built page must not break the shared build

- **What happened.** A page that was only half built (not yet valid against the content schema) sat in the shared
  folder. Astro reads every content file when it builds, so that one invalid file stopped every build, every
  test and every dev server, for every builder, until it was fixed.
- **What it cost.** Every builder blocked at once, and a hunt for whose file it was.
- **The rule now.** Work in progress lives in a scratch copy of the site (a git worktree or a copy of the folder,
  with its own `.astro` folder: see lesson 27). `--partial` runs write into it with `--out`, never into the shared
  folder. A page goes into the shared folder only when `npm run build` passes in the scratch copy. The lead owns
  the shared folder. Builder rules, "Working with several builders".

### 26. Duplicate token names silently override

- **What happened.** A builder added a new token and gave it a name the theme already had, so the same custom
  property was set twice in `:root`. CSS does not complain: the later one wins. Sections that read the old
  token moved, on two pages that were already finished, by up to 400 pixels.
- **What it cost.** Two finished pages that had passed their checks were now wrong, and no build check named the
  problem: the name existed, so nothing looked missing. Only a look at the pages found it.
- **The rule now.** `templates/site/tools/check-components.mjs` (rule 7) fails the build when a custom property is
  set twice in one block of a theme file, and when two blocks with the same selector (two `:root { }` blocks)
  set it. The same name in a different place on purpose (a media query, a `[data-theme]` block) is allowed.
  Test cases are in `templates/site/test/`. And a new builder rule: after you change a shared section or a token,
  **run the QA on every finished page**, not only on the page you were working on. Builder rules, "Done means".

### 27. Two dev servers share one content store

- **What happened.** Astro keeps what it has read of the content in `.astro/data-store.json`, one file per
  folder. Two dev servers ran on the same folder. The one still running the older fields (its schema) re-read a
  page that had just changed and dropped its new fields.
- **What it cost.** New fields that disappeared from pages without an error, and time spent finding out why.
- **The rule now.** One dev server per folder, started and restarted by the lead only. After a change to the
  schema (a new field, a new section type) the lead stops the main dev server, clears both
  `.astro/data-store.json` files (lesson 15) and starts it again. A builder who needs a second server works in
  a separate copy of the site (a git worktree), which has its own `.astro` folder. Builder rules, "Working with
  several builders".

## After Markstage 0.7.1 (found on the same move)

These lessons came from the part of the move after Markstage 0.7.1 shipped: forms, the head kit, checking pages
against the old site, many builders, lists, long articles and the importer. Examples are generic.

### 28. One form with variants, not near-copies

- **What happened.** The old site had the same enquiry form in four places: the footer, a pop-up, the contact page
  and an exit pop-up, each a near-copy with a field or two different. Moving each copy as its own form (lesson 1)
  works, but it leaves four forms to keep in step.
- **What it costs.** Add a field or change a message and you must remember every copy, and every copy needs its own
  tests.
- **The rule now.** Markstage 0.7.1 and newer: move every WordPress form to **one** Markstage form. `variantBy`
  names the field that says which look sent it (for example `source`), and `variants` holds only what differs
  per look. Check the exact shape in Markstage's forms doc. The HTML of each look is:
  ```html
  <form method="post" action="/markstage/forms/enquiry" data-markstage-form data-ms-thanks="/thank-you/">
  ```
  and the page calls `initForms()` from `'@markstage/astro/forms'`. Field entries worth knowing:
  - a phone: `{ type: 'tel', format: 'e164', countryField: 'country_code' }` (stored as one clean international
    number, with the country picked in a separate field);
  - a file: `{ type: 'file', accept: '.pdf,.docx', maxBytes: 5000000 }` (keep `maxBytes` under the web server's
    own request limit);
  - a bot check: `human: { kind: 'recaptcha-v3', siteKey: '<public-site-key>', action: 'enquiry', minScore: 0.5 }`.
    The **secret** key lives only in the server's environment, never in the repository or the page.
  Load the bot-check script **only in a production build**, so the dev server, tests and local builds never call
  the vendor (the same rule as tracking, step 04). **Test every form shape end to end on a local Markstage server
  with a fresh, empty data folder**: each look, a bad field, a file, a phone number. Never test by sending
  messages through the old live site: that fills its inbox and its real customers' mail with test leads. Steps
  06 and 10.

### 29. Let Markstage build the structured data; add only what it cannot say

- **What happened.** After lesson 23, hand-written structured data is a stop-gap to remove. It is easy to leave a
  small extra graph "just in case" next to the one Markstage builds.
- **What it costs.** Two copies of the same type on one page, which can read as conflicting facts to Google, and
  nobody notices until the built head is compared.
- **The rule now.** Markstage builds Organization (put the fuller company data in `head.json` once), Service (from
  a page's `serviceNode` setting), WebSite, WebPage, BreadcrumbList and FAQPage. Keep a page-level extra node only
  for what it cannot express, for example schema.org `Country` nodes inside `areaServed`. Everything else is
  deleted from the page. **Look at the head of the built site** (`npm run build`, then the preview server), not
  the dev server: the dev server does not show the final head. Steps 05 and 08.

### 30. Spare the old live site while you check against it

- **What happened.** Each QA check opens the old live page. With several builders running checks at once, the live
  site gets a burst of requests from your own tools, on a site real visitors are still using.
- **What it costs.** A slower live site for its customers, and checks that fail for reasons that have nothing to
  do with your pages.
- **The rule now.** One live reader at a time (a lock file that a run takes before it opens a live page). A shared
  cache of each live page, kept about 12 hours, because the old site is not changing while you move it. Take link
  statuses from the crawl inventory (step 02), never by probing live. If the live site slows down, **stop all
  live requests** until it recovers. Step 07.

### 31. Parallel builders: worktrees, one merging lead, one ownership file

- **What happened.** Lesson 3 ended with "only the lead commits". The next set of builders each got their own
  git worktree and branch (a second working copy of the project) and committed there. Two builders still built
  the same page, because who owned that page was said in chat messages, and messages crossed.
- **What it cost.** A duplicate page and two versions to compare.
- **The rule now.** Each builder works in its **own worktree and branch** and commits there. One lead merges the
  batches into main, runs every gate and a **regression check on pages already done**, then says "main moved".
  A builder merges main into its own branch **before each batch**, so the lead never has to resolve conflicts.
  One **page-ownership file** (a plain list: which builder owns which page) overrides every chat message. When two
  versions of something exist, keep the better one and remove the variants only the dropped one used. Step 09 and
  `templates/site/docs/BUILDING.md`.

### 32. Lists that fill themselves

- **What happened.** Related-article lists, a blog index and an HTML sitemap are easy to build as hand-typed lists.
- **What it costs.** Every new article has to be added to every list by hand, and one list is always forgotten.
- **The rule now.** One generic list section that reads the `pages` and `articles` collections. It filters by page
  type, path prefix, author or section; sorts newest first; takes a limit; and has card looks, a plain links look
  (for an HTML sitemap), and, for a blog index, topic chips and a "Load more" button. A new article then appears
  everywhere by itself. Markstage 0.8.0 plans a built-in list section; when it ships, switch to it (lesson 23).
  Step 09.

### 33. Long articles are MDX with small components

- **What happened.** A long pillar page mixes pictures, paragraphs and special boxes (a call to action, a note, a
  comparison). As JSON sections it turns into many tiny sections that are hard to read and hard to edit.
- **What it costs.** More work to build, and a page that reads worse in the editor than the article it came from.
- **The rule now.** Long articles go in an **MDX collection** (Markdown that can hold components). The special
  boxes are small components whose **words are props**, so they stay editable in the Markstage editor. A pillar
  page that mixes pictures, paragraphs and special boxes fits an MDX article better than JSON sections. Step 09.

### 34. Try Markstage's importer first, and measure it

- **What happened.** We trialled Markstage's WordPress importer on plain articles before writing converters.
- **What it cost.** Nothing: the trial showed what to expect. It kept **every word** of a plain article, about 70%
  of the work done. Designed blocks (a styled call to action, a comparison table) still needed the site's own
  converters.
- **The rule now.** Always run the importer first on a sample of each article type, then count what is left.
  Markstage 0.8.0 plans richer rules; re-run the trial then. Step 09.

### 35. "Done" means checked against the old page on eight points

- **What happened.** A page can be called done because the build passes and it looks right.
- **What it costs.** Quiet gaps: a missing link, a changed heading level, a lost canonical tag, or a band that is
  out of line on a phone. They show up later, when they are harder to trace.
- **The rule now.** Claim a page done only after checking it against the old page for: content, headings, links,
  images, head and SEO, layout bands at desktop **and** phone widths, accessibility, and an editor test where one
  edit changes **exactly one field** in git. Step 08.

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
