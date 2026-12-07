---
title: "Lessons learned"
description: "What went wrong on a real WordPress to Markstage move, what it cost, and the rule that prevents it now."
---

# Lessons learned

Every lesson below happened on the real move (one day, December 2026: a healthcare software company's site,
about a hundred and fifty pages, moved by an AI lead with several AI builders working side by side). Each one says what
happened, what it cost, and the rule now. Where a tool can enforce the rule, the tool is named.

## Building with several AI builders at once

### 1. New section types need a server restart

- **What happened.** A builder added five new section folders. The local server kept showing only the three old
  sections on the home page, though the content file listed eleven. The site finds its section types when the
  server starts, so new folders stay invisible until a restart.
- **What it cost.** A blocked builder and a round of messages; the builder could not restart the server itself.
- **The rule.** One person (the lead) owns the local server and restarts it after any new section folder.
  Builders check their own work with a build (`astro build`) while they wait.

### 2. Builders sharing one git folder swept up each other's files

- **What happened.** Three builders worked in one folder. Git has one "staging area" per folder, so whatever any
  builder had staged went into whoever committed next. One commit swept in 66 files from other builders. Undoing
  it wiped everyone's staged files, and a later fix to a commit dropped another builder's work, which had to be
  committed again. A "don't commit" message arrived after the builders had already committed, because a builder
  reads messages only between its steps.
- **What it cost.** Three rounds of checking that no work was lost, and a commit history that had to be
  re-checked by hand.
- **The rule.** Only the lead commits, listing paths explicitly. Put this rule in each builder's first brief,
  not in a later message. Or give each builder its own copy of the project (a git worktree).

### 3. Closing a shared browser closed it for everyone

- **What happened.** Builders used one shared browser tool. When one builder finished and closed "its" browser,
  it closed the shared browser for every other builder in the middle of their checks.
- **What it cost.** Interrupted checks that had to be started again.
- **The rule.** Each builder starts and closes its own headless browser. Never close a browser you did not open.

### 4. Reports that over-claim, and messages that arrive late

- **What happened.** Builders' reports read the same whether a check was run or only assumed. Messages to a busy
  builder waited until its current step finished.
- **What it cost.** The lead re-checked every handoff against the disk (the commits, the files, the running
  processes).
- **The rule.** Every report says per claim: ran, or inferred. Every rule a builder needs goes in its first brief.

## Making everything editable

### 5. Schema defaults were invisible in the editor

- **What happened.** Markstage learns a page's fields from the data in its file. Some values came from a schema
  default (for example a section's background "white") and were not written in the file. They showed on the
  site but did not appear in the editor, so nobody could change them.
- **What it cost.** A check was added, and it found 7 real gaps, fixed in the converters.
- **The rule.** Every field is written in the file. `templates/site/src/lib/cms/explicit.ts` stops every build and
  every local render with the exact missing paths.

### 6. Markstage only edits fields inside `sections` on the page

- **What happened.** The header, footer and popup words lived at the top of a settings file. The editor opened
  the settings page and let you type in the footer, but Save did nothing. Markstage, as a safety rule, only
  accepts on-page edits whose field path starts with `sections.<number>`.
- **What it cost.** An extra builder round: the settings were reshaped into locked "parts" (one per area, each
  exactly once) inside `sections`, drawn on their own hidden settings page. About 92 fields then became
  clickable on the page, and all the rest editable in the side panel.
- **The rule.** Anything editable lives under `sections`. Site-wide settings are a page of locked parts.

### 7. Words hidden in code

- **What happened.** Small texts were still typed in components: "Skip to content", the 404 page's text (which
  still said "Back to the posts" from the starter, on a site with no posts).
- **What it cost.** Little, because they were caught; on a bigger site they are easy to miss.
- **The rule.** Search components for plain text before calling a page done. Every visible word goes in a
  content file.

## Matching the old look

### 8. Pictures without sizes made the page jump and look short

- **What happened.** WordPress HTML mostly had no width and height on pictures. The new page jumped as pictures
  loaded, and the whole home page measured about 1,000 pixels shorter than live.
- **What it cost.** A full measuring round to find the cause.
- **The rule.** The converter reads each picture's real size from the downloaded file and writes it into the
  content (`templates/site/migration/lib/sizes.mjs`). On the real move this gave about a hundred and forty pictures their sizes in one
  run, and the gap closed.

### 9. The fade-in trap when measuring

- **What happened.** Full-page screenshots of the live site had blank areas, because sections fade in only when
  you scroll to them. Later, a 22-pixel "difference" turned out to be the live page's fade-in caught half-way.
- **What it cost.** Time chasing differences that were not real.
- **The rule.** Scroll through the page and wait before measuring. Measure section band edges, which animations
  do not move, not headings. Compare at 1440 and 390 pixels wide.

### 10. A small spacing gap repeats in every section

- **What happened.** After the big gaps were fixed, many sections still sat about 20 pixels off. Most of it was
  one spacing rule (a gap of about 19 pixels above certain sections) repeated wherever that kind of section
  appeared. After the fix, every band lined up with live to within 5 pixels.
- **What it cost.** One more measuring round.
- **The rule.** Fix spacing in the theme file or the shared part, once. Line up sections by their edges to see a
  repeated gap.

## Content and SEO

### 11. Duplicate FAQ structured data

- **What happened.** WordPress stored the home page's structured data for Google, including an FAQ block. The new
  FAQ section also builds an FAQ block from its own questions. The page would have had two, which Google may
  flag.
- **What it cost.** A converter change.
- **The rule.** Structured data is built from the content fields. The converter removes stored copies of
  anything the site now builds itself.

### 12. Content that is not in WordPress at all

- **What happened.** The Testimonials type in WordPress was empty, but the testimonials page showed a full page
  of reviews. They were typed into the old front-end code.
- **What it cost.** A separate trace during research.
- **The rule.** The inventory compares what WordPress has with what the live pages show. Plan a source for every
  gap.

### 13. Only copy the media that is used

- **What happened.** The media library had about ten thousand files (about half a gigabyte). Live pages used only a few hundred.
- **The rule.** The converter downloads only the pictures a converted page uses, under the same folder names as
  WordPress, and never downloads a file twice.

## The environment

### 14. Stale content cache in the local server

- **What happened.** After the settings changed shape, the local server showed an error about two header labels
  that no longer existed anywhere in the code. It was reading an old cached copy of the content.
- **What it cost.** A confusing error and a debugging detour.
- **The rule.** After a content shape change, stop the server, delete `.astro/data-store.json` and
  `node_modules/.astro/data-store.json`, and start it again.

### 15. Markstage is pre-release and not on npm

- **What happened.** `npm view @markstage/astro` returned "not found". The reference site linked to a Markstage
  folder outside its own project, which breaks on any other computer.
- **The rule.** Install with Markstage's `create-site.mjs`, which packs the packages into the site's `vendor/`
  folder. Pin the exact Markstage commit. Test every upgrade on a copy.

### 16. Forms, fonts and other gaps to plan for

- **Forms do not send on your own computer.** The local editor does not serve the form path; only the server does.
- **No file upload.** Markstage forms are text only; an "attach a file" field sends only the file name.
- **No captcha by default.** Only a hidden trap field and a minimum-time check. The old site used reCAPTCHA;
  Cloudflare Turnstile can be added.
- **No emails** unless the server's mail settings are set.
- **Paid fonts.** The heading font came from Adobe Fonts. Check the licence for the new address, and keep a
  sized fallback font.
- **A secret in the old site's public code.** A third-party lookup key was visible in the live JavaScript. Replace
  it, and keep keys on the server.
- **The reference site for the new look was a weak code base.** Copy its tokens, not its components.

### 17. Markets are a day-one decision

- **What happened.** A second market (English for another country) was raised only after the foundation and the
  home page were built.
- **What it cost.** The foundation, the head tags of every page, the sitemap and the QA check all have to be
  extended for it. Cheap now with one page; it would have been expensive after every page.
- **The rule.** Ask about markets in step 03. Keep today's URLs at the root for the primary market, put extra
  markets in folders, and build `locales`, hreflang, self canonicals and the country switch into the foundation
  even if only one market goes live first.

### 18. A login shared in chat stays in the chat history

- **What happened.** The WordPress password was pasted into the chat to give access.
- **The rule.** Give the AI a temporary admin account. Keep the login in private memory only, never in the
  project. Change or delete the account when the move is done.

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
