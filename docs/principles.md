---
title: "Principles"
description: "The ten rules behind the WordPress to Markstage guide, why each one exists, and how a tool enforces it."
---

# Principles

Ten rules shaped every step of the real move. Each one is here with why it exists and how a tool enforces it.
A rule that only lives in a note gets forgotten; a rule in the build cannot be skipped.

## 1. Everything goes through Markstage. No shortcuts.

**The rule.** Every visible word, picture and link comes from a content file that Markstage edits. No words typed
into a component. No raw HTML from WordPress stored as a page section. If something cannot be edited in
Markstage, stop and say so.

**Why.** The whole point of the move is that your team edits the site without a developer. Every shortcut is a
place they cannot reach. Shortcuts also hide: a raw HTML blob looks fine until someone needs to change one word
in it.

**How it is enforced.**
- The page converter stops on any section it cannot convert, and on any other block of the page that has text or a
  picture. There is no "keep the HTML" fallback and no quiet skipping (principle 6).
- `explicit.ts` stops the build when a value is missing from its file (so the editor would not see it).
- The settings (header, footer, popups) are a page in the editor too, not a hidden file.
- The done-check: edit and save one field in the editor, every time.

## 2. Markstage's features first

**The rule.** Before you write any site code, check whether Markstage already does the job. A WordPress site is
built with WordPress's own features (menus, users, redirects, a media library), not with raw PHP (the language
WordPress is written in) for each of them. In the same way, a Markstage site is built with **Markstage's own
features**. Astro (the tool that builds the pages) is the engine underneath, like PHP under WordPress. You use
the engine for what is yours: the design and the sections. You do not use it to re-make what Markstage ships.

When a feature is **missing**, do not quietly hand-build it for this one site. Write it up first as a **generic
improvement for Markstage**: what it does, why any site needs it, where it would go, roughly how big. With the owner's yes, open an
issue for it on [Markstage's GitHub](https://github.com/spcaeo/markstage/issues). Then, and only then, add the
smallest stop-gap to the site, marked as temporary, with a note of what it will be replaced by.

**Why.** On the real move (a healthcare software company's site) a read-only audit was done after the foundation
and the home page were built. It found five Markstage features that needed only a few lines of settings and had
not been switched on (the head kit, page types and frames, authors, topics, the Redirects screen). It found that
three different forms all posted to one form id, so the server could only check what the three had in common (Markstage
already lets each form have its own id and its own required fields). It found that the old site looked up the
visitor's city from the browser, with a key visible in the page, while Markstage's server already does that lookup
with no key. And the plan was for one more hand-written converter for the articles, when Markstage's own WordPress
importer fitted the job. Custom code on a site is code that only that site's team can maintain, that
does not get better when Markstage does, and that the next site has to write again. A missing feature written
up once helps every site.

**How it is enforced.**
- Step 03 ends with a checklist, "Markstage features to switch on first", and a list of what Markstage does not do
  yet, each with today's workaround.
- The wizard looks in Markstage's docs for a feature before it writes site code, and says which doc it read.
- A stop-gap in the site carries a comment: what it stands in for, and the Markstage issue it waits on.
- **A stop-gap ends when the feature ships.** At every Markstage release, read the changelog and switch each
  stop-gap the release covers: save the built head and `_redirects` first (`tools/snapshot-head.mjs`), switch, diff,
  explain every difference, delete the old code and the stored copies (structured data the site no longer needs to
  store), and change the converter too. On the real move, Markstage 0.6.0 shipped the head component, the redirects
  store, the release line and the design-value check that the site had written for itself (lesson 23).
- The rule is not "never write code". The design, the sections and the converters for your own page builder's
  blocks are yours. The rule is: do not build what Markstage already has, and do not build a missing generic
  feature only for this site.

## 3. Two phases: same look first, new look second

**The rule.** Phase A rebuilds the site so it looks and behaves exactly as today. Phase B changes the look, only
after phase A is checked.

**Why.** If you change the system and the look at once, nobody can tell what broke. With the old look as the
target, "is it right?" has a measurable answer: compare with the live site. Phase B is then a design question
only.

**How it is enforced.** Side-by-side measurement with the live site at 1440 and 390 pixels (step 07).

## 4. Reuse: one component per pattern

**The rule.** One section type per pattern on the site, with **named variants** (a short fixed list, like
`image-top | image-side | icon-list`) for real layout differences. Shared parts for the things every section has
(the band, the heading, buttons, pictures). Never a one-off copy of a section.

**Why.** A restyle changes each pattern once. The reference site studied on the real move had more than a
hundred one-off components; restyling it would mean more than a hundred edits. On the real move the home page's 17 sections were
built from 13 section types, which the other page templates are planned to reuse.

**How it is enforced.**
- Each section type is one folder (`schema.ts` plus `Section.astro`) that registers itself. Adding a type is
  adding a folder; nothing else to edit, so nobody is tempted to work around it.
- Variants are an enum in the schema, so the editor offers a fixed choice, not free text.
- **Reuse by options.** A second page of the same family (another landing page) is built by adding options or
  variants to the shared sections, set automatically by the converter from the old page's own styles, not by new
  section types. On the real move the second landing page needed zero new section types (step 09).

## 5. Central components and one theme file of design tokens, in three layers

**The rule.** Every design value (colours, fonts, font sizes, line heights, letter spacing, spacing, corner radii,
shadows, motion times and easing) lives in one theme file, as named "tokens", in three layers:

| Layer | Example | Who uses it |
|---|---|---|
| **Primitives**: the raw palette | `--p-blue-600: #2563eb` | only the theme file itself |
| **Semantic roles**: what a value is for | `--color-brand: var(--p-blue-600)` | components |
| **Component tokens**: one part's settings | `--btn-radius`, `--card-border`, `--sec-pad-y` | that component |

Components read only semantic and component tokens. **Components contain no literal design values**: no colour,
font, size, line height, radius, shadow or motion time typed into a component, a layout or a page. A new look is
a second theme file with the same names.

**The colour rule inside the theme file.** The three layers only help if each colour is written once. A raw colour
(hex, `rgb()`, `hsl()`) may stand only in a primitive (`--p-*`), a semantic colour name (`--color-*`, which may
hold the literal value) or a shadow (`--shadow-*`). **Every colour in a component token is `var(--color-...)` or
`color-mix()` of those.** So `--card-border: var(--color-line)`, never `--card-border: #e5e7eb`. Then changing
"border grey" once in the theme changes every border. (On the real move about 56 component tokens held raw
colours, and that did not work: see lessons-learned.)

**Why.** It turns phase B from a rewrite into a file swap plus a few component variants. It also lets Markstage's
"Design & Code" screen show the tokens as pickers. One literal value left in a component is one place the new look
cannot reach.

**How it is enforced.**
- **The build check.** `tools/check-components.mjs` runs inside `npm run build` and fails it when a component,
  layout or page writes its own design value instead of a token, when a component uses a token the theme does not
  define (a typo), or when a theme file is missing a token the components use. A short, written allow-list covers
  resets that are not design (for example `line-height: 1` on an icon, `border-radius: 0`).
- **The colour rule in the theme.** The same check (rule 6) reads the theme files and fails on a hex, `rgb()`
  or `hsl()` colour in any token not named `--p-*`, `--color-*` or `--shadow-*`. `url()` is ignored (a picture is
  not a colour). It has an exemption list, empty by default; each entry needs a reason.
- **The theme-swap test.** `tools/theme-swap-test.mjs` (`npm run test:theme`) builds the site twice in a
  temporary copy: once with the real theme, once with a deliberately loud test theme (every token set to an
  obviously different value). It passes only when (1) the test theme changes the look of **every page, the
  header, the footer and every popup**, so nothing is hard-wired, and (2) the real theme still gives exactly
  today's look: element by element the same as a baseline saved before the values were moved into tokens, with
  the real files untouched.
- Spacing (padding, margins, gaps) is not refused by the build check, because some of it is layout structure.
  The theme-swap test catches spacing that does not follow the theme.
- **A checked step before phase B.** Both must pass before any restyle starts (step 08 and step 11).

## 6. Converters, not hand-typing

**The rule.** Content moves from WordPress through code, never by hand, and the code can be run again without
overwriting a page someone already edited in Markstage. Split the pages by kind first: **articles** (flowing text,
like blog posts) go through Markstage's own WordPress importer; **section-built pages** (the home page, landing
pages) go through one converter per section type that you write. See step 09.

**Why.** Typing content by hand introduces mistakes and cannot be repeated. A converter can be fixed and re-run
for every page at once. On the real move, one converter fix gave about a hundred and forty pictures their correct sizes in one run.

**How it is enforced.** `pages.mjs` keeps a copy of what it last wrote, and refuses to overwrite a changed page
without `--force`, and `--force` refuses a page with changes git has not committed. A run to check the converter
writes to a scratch folder (`--out`), never over the real pages (lesson 24). And it **fails loudly**: the page splitter (`migration/lib/split.mjs`) puts every top-level
block of a page in one of three lists: a section for a converter, known page furniture left out on purpose
(`SKIP_BLOCKS` in `migration/config.mjs`, one place, each with a reason, printed on every run), or "not
recognised", which stops the run and lists the block with its classes and first words. A converter that skips what
it does not know loses content without telling anyone; on the real move only the comparison with the live page
caught it.

## 7. Every address stays the same

**The rule.** Every page keeps its exact address, with the same trailing slash (`/about/` stays `/about/`, never
`/about`). Every redirect carries over. Every page keeps its SEO title, description, canonical, robots setting and
structured data. Pages hidden from Google (noindex) stay hidden. At the end, the new sitemap matches the old one.

**Why.** Google, other sites and your own emails link to today's addresses. A changed address loses its place in
search results and breaks old links. A page that was hidden on purpose must not appear in Google by accident.

**How it is enforced.**
- The inventory (step 02) saves every URL, redirect and SEO field, and counts the pages by type.
- The QA check (step 07) compares each page's head tags with the live page.
- The final address check (`tools/check-sitemap.mjs`, from `templates/tools/check-sitemap.mjs`; step 09 and
  step 10): every URL in the old sitemap and the inventory, requested from the built site. **Zero missing, zero 404s** (a 404 is the "page not found" answer). Every redirect answers with the
  same target as before. The new sitemap lists the same URLs as the old one.

## 8. Small first, then in batches

**The rule.** Convert the first 4 to 5 pages one at a time: the home page first, then one page of each main
template. Each one is checked in the Markstage editor and against the live site before the next starts. Only then
convert the rest in batches, template by template, reusing the same section components and converters.

**Why.** The first pages build the shared parts (sections, converters, the theme). Later pages reuse them. A
mistake found on page one is fixed once, cheaply. The same mistake found after a hundred pages is a hundred fixes.

**How it is enforced.** The wizard asks how many pages to convert, recommends this order, and records each page's
status in the progress file.

## 9. No page is done until its QA check passes

**The rule.** After every page, an automatic cross-check compares the new page with the live page: all visible
text, headings, links, pictures, SEO tags, header and footer, layout at desktop and phone width, accessibility,
console errors and whether every visible word is editable in Markstage. The page is done only when it passes.

**Why.** "It looks right to me" misses a missing paragraph inside a closed accordion, a lost canonical tag or one
heading too many. A machine check reads every part of every page the same way, every time.

**How it is enforced.** `npm run qa -- <path>` writes a report per page into `qa/reports/` and exits with an
error when the page fails. The wizard shows the report in simple words. See step 07.

## 10. Countries and languages from day one (international SEO)

**The rule.** Decide in step 03 which country and language today's content is written for (the **primary
market**, for example English for the USA, written `en-US`), and which other markets you want now or later (for
example English for Canada, `en-CA`). Build the foundation for markets even if only one goes live first.

**The recommended layout.** Keep every existing URL exactly where it is, at the root, for the primary market. Add
each extra market under its own folder, for example `/en-ca/`. Do not move today's site to `/en-us/`: that would
force a redirect on every page and every link other sites have to you, and risks your place in Google.

| Choice | What it means | Trade-off |
|---|---|---|
| **Root + folders (recommended)** | `/about/` stays; Canada gets `/en-ca/about/` | No old address moves. One site, one editor |
| Every market in a folder | `/en-us/about/`, `/en-ca/about/`, with redirects from every old address | A redirect on every page and backlink; rankings may dip for a while |
| A separate domain per country | `example.ca/about/` | Strong local signal, but a second site to run and to build authority for |

The wizard shows these choices; you decide.

**What every copy of a page gets** (each market's version of a page is a "copy"):
- `<html lang>` set to that market (`en-US`, `en-CA`), and `og:locale` (`en_US`, `en_CA`).
- A **canonical that points at itself**. Never point the Canada page's canonical at the US page: that tells Google
  to ignore the Canada page.
- The **same hreflang set** on every copy: one link per market, including itself, plus `x-default` pointing at the
  primary market. (hreflang is a tag that tells Google "this page also exists for these countries, here".)
- The hreflang alternates in the sitemap as well.
- **No automatic redirect by the visitor's location.** Google crawls mostly from one country, so it would never
  see the other copies. Offer a **country switch in the footer** instead, linking to the same page in the other
  market.

**Content.** The same text in every market at first is fine when the hreflang is right. Later each market can get
its own spelling (Markstage's `spelling` module, for example "colour" for Canada), prices, phone numbers, office
order and local structured data.

**Why.** Adding a market later to a site built without it means touching every page's head, the sitemap and
often the addresses. Built in from the start, a new market is a config line and a footer link.

**How it is enforced.**
- Markstage's `locales` setting (prefix, default, label, spelling, `xDefault`; see Markstage's
  `docs/CONFIG.md`, "Locales and hreflang") and one head helper (`templates/site/src/lib/seo/i18n.mjs`) make the
  tags the same way on every page.
- The QA check (step 07) verifies, per page: `html lang`, the self canonical, the full hreflang set both ways
  (each copy lists all copies and itself), `x-default`, and that every copy answers 200.
- The address check (`templates/tools/check-sitemap.mjs`, step 10) checks the hreflang set in the sitemap for
  every market's copy of every page.

## And for the people (and AIs) doing the work

- **One owner per shared thing.** One lead commits. One lead starts and restarts the local server. Each builder
  owns its own folders and its own block in the theme file.
- **Say what was run.** Every report says per claim: ran, or inferred.
- **Never count your own tests as visitors.** Tracking (tag manager, analytics) is off in every build unless the
  real deploy sets `SITE_ENV=production` (`tools/tracking-switch.mjs`); a plain build must be the safe one, because
  tools and tests run the plain build. `npm run test:tracking` proves it (steps 04 and 10).
- **Clean up.** Every helper closes its browser and stops what it started, and says "Cleaned: ...".
- **Secrets stay private.** Logins live only in private memory, never in the project, a report or a commit.

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
