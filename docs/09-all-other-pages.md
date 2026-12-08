---
title: "Step 09. All other pages"
description: "Build every other page from your inventory, with its SEO data, redirects and a matching sitemap."
---

# Step 09. All other pages

**Goal:** every page in the inventory exists in the new site, editable in Markstage, with its SEO data, and
every old address still works.

> **Honest note.** On the real move this guide comes from, the home page, menus and site settings were finished
> and checked when this guide was written. The steps below are the agreed plan for the rest, based on the
> research reports. They have not all been run end to end yet. Update this page when they are. Markstage's
> WordPress importer has been tried by Markstage on two real sites, but not yet on the move this guide comes from.

## First, split the pages by kind

A WordPress site's pages are not all the same kind, and the two kinds use different tools. Sort them before you
convert anything.

| Kind | What it looks like | Tool |
|---|---|---|
| **Articles** (blog-like) | Flowing text: headings, paragraphs, lists, a few pictures, the same shape on every page | **Markstage's own WordPress importer**, with a rules file (principle 2: use Markstage's feature) |
| **Section-built pages** (landing pages, service pages, the home page) | Distinct bands: a hero, cards, tabs, an FAQ, a call to action | **Converters** you write, one per section type (as for the home page in step 05) |

**How to tell which is which.** Look at two things, and check a sample of each type by eye:

1. **A layout field in WordPress.** Many sites keep a field that says which layout a page uses. On the real move
   (a healthcare software company's site) it was a custom field called `contentLayout`: the value `blog` meant an
   article and `service` meant a landing page. Roughly two thirds of what the old site called "articles" were
   really the first kind, and one third were landing pages in disguise, living in the same content types. Ask the
   AI to count the values of that field in the inventory export (step 02).
2. **The page's structure.** If there is no such field, open a sample page of each content type. Text that flows
   under one heading is an article. A page of several bands with their own classes is a section page. Posts are
   usually articles, pages are usually section pages, and custom post types need a look at each.

Write the split into `conversion/PROGRESS.md` as two counts, and ask the person to confirm them before you
start. A page of the wrong kind in the wrong tool is the most expensive mistake in this step.

### Articles: Markstage's WordPress importer

The importer (`docs/IMPORT.md` in the Markstage repo) brings over posts and pages, custom post types, ACF fields
(WordPress's custom field plugin), Rank Math or Yoast titles and descriptions, authors, dates, pictures and old
addresses, and is safe to run again. How to use it:

1. **Get the content in.** Either the WordPress **export file** (Tools › Export › All content, an `.xml` file), or
   the site's **REST API** with an application password. Use the export file when a security plugin blocks the
   REST API (it was blocked on the real move). The importer runs on a Markstage **server**, not in the site
   folder, so start a local Markstage server first. It runs from the editor (More tools › Import a site) or with
   `markstage-server import`.
2. **Switch on authors first** (step 03 checklist), so the importer can create them.
3. **Write a rules file.** It says which of your site's own blocks become which MDX component (a call-to-action
   box, an FAQ, a row of cards) and where each prop comes from. The importer sends each content type to a
   collection with `types`, keeps each page's real address (`fields: {url: 'permalink'}`), takes the public
   address as `publicUrl`, and maps custom fields with `acf.<name>`. Keep the file in the site's own repository.
4. **Dry run first** (`--dry`, or "plan" in the editor). Nothing is written. Read the plan with the person: the
   counts, the pages that already exist, the pictures without alt text, the blocks it could not convert.
5. **Run one part first**: `only` set to a single path, then the rest, with the same rules.
6. **Everything arrives as a draft.** Publish each page when it is checked.

**Try it before you write converters.** On the real move a trial of the importer on a plain article kept every
word, about 70% of the work done. The designed blocks (a styled call to action, a comparison table) still needed
the site's own converters. Run a trial on one sample of each article type and count what is left (lesson 34).
Markstage 0.8.0 plans richer rules, so run the trial again then.

Two limits to say out loud:

- **The importer cannot fill JSON sections yet.** Its rules write MDX components only. That is why landing pages
  stay with your own converters. To use a rules file, the article collection must be an MDX collection (in a plain Markdown
  collection the rules are not used). In the editor the components show as cards, and their list settings, such as
  FAQ items, are read-only there for now.
- **An export file does not carry everything.** Rank Math's title, description and canonical come along, but not
  its robots setting (noindex) or its focus keyphrase. Check every page's robots setting against the inventory
  from step 02: a page hidden from Google must stay hidden. And **redirects never come along** (see below).

### Section-built pages: converters

As in step 05: one converter per section type, reusing the existing section types and adding a new one only for
a truly new pattern. These pages are always one at a time first, then in batches (next section).

**Reuse by options, not by new types.** A landing page is often the home page's sibling: the same bands with a
different colour, a picture on the other side, three columns instead of four. Do not make a new section type for
that. Add an **option or variant** to the shared section (a fixed choice in its schema, such as `look`, `columns`
or `picture side`), and let the **converter set it automatically from the old page's own styles** (a class on the
old band, a column count it can see). The writer then sees a choice, not a copy. On the real move the second
landing page of the same family needed **zero new section types**: only options on the existing ones. Before you
add a type for a page, ask: which existing section is this, and which option is missing? If the answer is an
option, add the option and the line in the converter that sets it.

**The converter fails loudly.** It lists every top-level block of the page it did not turn into a section, and it
stops. Only furniture that is listed in one place (`SKIP_BLOCKS` in `migration/config.mjs`, each with its reason)
is left out, and the run prints what it left out. Read that list on the first page of every template: a new kind
of page often brings a new block, and a quiet skip would lose a band without anyone knowing.

### Lists that fill themselves

Related articles, a blog index and an HTML sitemap should not be typed by hand. Build **one generic list section**
that reads the `pages` and `articles` collections. It filters by page type, path prefix, author or section, sorts
newest first and takes a limit. It has card looks, a plain links look (for an HTML sitemap) and, for a blog index,
topic chips and a "Load more" button. Then a new article, say `/blog/my-post/`, appears in every list by itself.
Markstage 0.8.0 plans a built-in list section; switch to it when it ships (lesson 32).

### Long articles: MDX with small components

Put long articles in an **MDX collection** (Markdown that can hold components). Build the special boxes (a call to
action, a note, a comparison) as small components whose **words are props**, so writers edit them in the Markstage
editor. A pillar page that mixes pictures, paragraphs and special boxes fits an MDX article better than JSON
sections (lesson 33).

### Several builders at once

Give each builder its own **git worktree and branch**, and let it commit there. One lead merges batches into
main, runs every gate and a regression check on pages already done, then says "main moved". A builder merges main
into its own branch before each batch, so the lead never resolves conflicts. Keep **one page-ownership file**
(which builder owns which page); it overrides any chat message. When two versions of a page exist, keep the
better one and remove the variants only the dropped one used (lesson 31).

## The order: small first, then in batches

1. **One page at a time, for the first 4 to 5 pages.** The home page is already done (step 05). Now take one page
   of each main template from the look audit (step 03), biggest template first. Each one is converted, passes its
   QA check, and is checked by you in the Markstage editor and against the live site, **before the next starts**.
2. **Then the rest, in batches by template.** One template at a time, reusing the same section components and
   converters. A new section type only for a truly new pattern.

Why: the first pages build the shared parts. Later pages reuse them. A mistake found on the first page of a
template is fixed once, in the shared part or the converter, and every later page of that template comes out
right. The same mistake found after a hundred pages means a hundred pages to redo.

The pages to convert are the ones you chose after the inventory (all, or a list); the wizard keeps that list,
with each page's status, in `conversion/PROGRESS.md`.

## What you do

For each of the first pages: read the QA summary, open the page in the editor, change a word, save, undo, and
compare it with the live page on your screen and phone. Say yes before the next. Then, for each batch, read the
list of pages with their QA results.

## What you give the AI

One page of a new template:

```
Next: one page of the template <template name, for example "service landing page">: <path>.
Reuse the existing section types wherever the pattern is the same; add a new section type only for a truly new
pattern, with its own converter. Run the QA check and the done-checks, and tell me when it is ready for me to
review. Do not start another page until I say yes.
```

A batch, after the first pages are approved:

```
Convert the rest of the <template name> pages (<number> in the inventory), with the same section types and
converters. Run the QA check on every page. Give me the list of every page with its QA result, and fix every
failure before you call the batch done. Then run the edit-and-save check on 3 pages of the batch.
```

For the articles (the first kind), after the dry run has been read and approved:

```
Import the articles with Markstage's own WordPress importer, from <the export file or the REST API>. Do not write
an article converter. Only pages of the article kind (<the layout field and its value, or the list of types>); leave
out the landing pages. Authors are switched on. Write the rules file from my site's blocks, send each content type
to the right collection, keep every page's address, and run the dry run first. Show me the plan in simple words.
Then run one part (<one path>), and tell me when it is ready for me to review. Keep every SEO field (title,
description, canonical, robots, focus keywords): the export file lacks robots and focus keywords, so fill them
from the inventory.
```

For addresses, redirects, SEO and the sitemap:

```
Keep every URL exactly as it is in the inventory, with the same trailing slash. Carry over every redirect from
redirects.csv with the same target and code: import them into Markstage's redirects store (step 04, `redirects:
true`; `markstage-server redirects import`, dry run first), because the WordPress export does not contain redirects
made by an SEO plugin. Keep every page's title, description, canonical, robots, Open
Graph tags and structured data; pages that are noindex stay noindex and stay out of the sitemap. Build the
sitemap from the content so it lists the same URLs as the old one. Add a check that every URL in the old sitemap
and the inventory either has a page or redirects to the same target as before: zero missing, zero 404s.
If we have more than one market, every page also has a copy per market, with the hreflang set in the head and
in the sitemap.
```

## More than one market

Every page you convert gets a copy for each extra market (for example `/en-ca/about/` next to `/about/`), from
the same content file. The QA check runs on each copy. The same text in every market is fine at first; later a
market can get its own spelling (Markstage's `spelling` module), prices, phone numbers and local structured data.
A page that is noindex is noindex in every market and emits no hreflang.

## The address rules

- **Same address, same trailing slash.** `/services/web-design/` stays exactly that. Set the site's trailing-slash
  setting to match the old site, and build every link the same way.
- **Every redirect carries over**, with the same target and the same code (301 or 302). Redirects made in an SEO
  plugin (Rank Math, Redirection) sit in the plugin's own database table, so they are **not** in the WordPress
  export file. The source is the inventory's redirect list (`redirects.csv`, step 02), or the plugin's own CSV
  export. Import it into the redirects store (step 04); the Redirects screen in the editor then shows, checks and
  tests every one.
- **SEO data carries over**: title, description, canonical, robots and Open Graph tags, from the inventory, into
  fields the editor can change. Structured data is built by Markstage's `<Head>` from the page's fields (a FAQPage
  from each `faq` section), so the converter does not store those types; the QA check compares the built types
  with the live ones.
- **Noindex pages stay noindex.** A page hidden from Google today stays hidden, and is left out of the sitemap.
- **The sitemap matches the old one**: the same list of URLs. Pages dropped on purpose are listed, each with a
  reason, and redirect somewhere sensible.

## What the AI does

- Reuses sections. On the real move about a hundred and fifty URLs fell into about a dozen real layouts; most pages of one template
  had identical structure, so one converter per section type covers them all.
- Uses the importer (MDX) for article pages and, for landing pages, either the importer's JSON-section rules
  (`"section": "hero"`, Markstage 0.6.0, docs/IMPORT.md; try it on one page first) or its own converters (JSON
  sections) for what a rules file cannot say, after the split above is agreed.
- Keeps the WordPress id on each page, so the converter can be re-run safely and redirects can be traced.
- Never overwrites a page that someone already edited in Markstage, unless told to (`--force`), and `--force` still
  refuses a page with changes git has not committed. To check that a converter change leaves the pages as they are,
  it writes to a scratch folder (`--out`) and diffs there (lesson 24).
- Loads the redirects: imports the SEO plugin's CSV on the Redirects screen or with
  `markstage-server redirects import <file> --from rankmath --dry` first (Markstage 0.6.0, docs/REDIRECTS.md), and the
  old-id list the WordPress importer wrote (`--from ids`). Every row it cannot import is named. Adds a check that no
  old URL is lost.
- After the articles are in, switches on `topics` (one file per pillar page) and runs `markstage-server media index`
  so the library lists the picture files.

## How you check it worked

- The split is written down: how many pages are articles, how many are section pages, and you agreed.
- For articles: the dry-run plan was read before the run, and the importer's review list is empty or each note is handled.
- A list: every URL from the inventory, its new file, its QA result, and its status (converted, redirected, or
  dropped on purpose with a reason).
- The first page of each template checked by you in the editor; 3 pages per batch edited and saved.
- The converter's report for each template shows no "not recognised" block, and what it left out on purpose
  (each with its reason) is what you expected.
- The second page of a template family needed no new section type, only options (or you know why it did).
- The address check shows zero missing URLs and zero 404s, and every redirect lands where it did before.
- The SEO comparison shows no lost titles, descriptions, canonicals or noindex settings.

## Common problems

- **A landing page sent through the article importer** (or an article through a section converter). The page
  arrives as flat Markdown with its bands lost, or as a pile of one-off sections. Sort by kind first.
- **Writing an article converter anyway.** Markstage's importer already does posts, custom types, ACF fields,
  SEO titles, authors, pictures and old addresses. Use it, and give its rules file the site's blocks.
- **Pictures stored twice.** The importer stores pictures under `media.dir/<year>/<month>/`. Your converter uses
  the old WordPress folder names. Do not run both over the same pictures, or the same picture lands in two
  folders. Pick one pipeline per page kind and run `media index` for the files already on disk.
- **A trailing slash lost.** Astro can build `/about` or `/about/`. Pick the one your old site uses, once, in
  the site's settings, and let the address check catch any page that differs.
- **A pattern that is nearly the same.** Use a named variant or option on the existing section, not a copy of it.
  Set it from the old page's own styles in the converter, so a batch of pages picks its variants by itself.
- **The batch ran clean but a page is short of a band.** The splitter skipped something it did not know. The run
  must list every block it did not recognise (step 05). If it did not, fix the splitter first, then re-run.
- **Content stored outside WordPress.** Found in step 02 (on the real move: the testimonials). It needs its own
  converter or a one-time copy into a content file, still editable in Markstage.
- **Pictures on another site.** The Markstage canvas only draws pictures the site serves itself. The converter
  copies every picture into `public/uploads/`.
- **Inline icons (small SVG drawings inside the HTML).** Save each one as a file and point an image field at it
  (`templates/site/migration/lib/icons.mjs`), so writers can replace it.

Next: [Step 10. Going live](10-going-live.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
