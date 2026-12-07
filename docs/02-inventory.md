---
title: "Step 02. Inventory the whole site"
description: "Make one complete list of every page, type, menu, redirect and picture before anything is built."
---

# Step 02. Inventory the whole site

**Goal:** one complete list of everything the site has, before anything is built. Every later step checks
against it.

## What you do

Ask for the inventory, then read its summary. You are looking for surprises: content you forgot, pages hidden
from Google, redirects, content that is shown on the site but not stored in WordPress.

## What you give the AI

```
Rule for this whole project: everything we build goes through Markstage. No shortcuts: no raw HTML blobs, no
words typed into code. Every word, picture and link must be editable in Markstage. Save this rule to your memory.

Next step: take a full inventory of the existing site, read-only. Use every source:
1. the public sitemaps on the live site,
2. WordPress itself (GraphQL or the REST API, whichever is open; logged in for drafts),
3. a crawl of every URL on the live site.
Record every URL exactly as it is (keep the trailing slash), content type, menu, redirect (with its target and
code), category and tag, and every media file (and which are really used). Check each live URL's status, title,
description, canonical, robots (noindex or not), Open Graph tags, structured data and H1. Save the old sitemap's
URL list as it is today. Save it all as a re-runnable script plus CSV files and a plain summary (INVENTORY.md) in
an inventory/ folder. Change nothing on the site. Then show me how many pages there are by type, in a small table.
```

You can point the AI at `templates/inventory/build_inventory.py` in this guide as a starting point.

## What the AI does

- Reads the sitemap index and every sitemap in it.
- Asks WordPress for every published item of every type, with its SEO fields, plus menus, categories, tags,
  authors, redirects and the media library. On the real move the REST API was blocked by a security plugin, but
  GraphQL (the WPGraphQL plugin) was open.
- Looks for a custom field that says which layout a page uses, and counts its values per content type. Step 09
  uses it to tell articles from landing pages.
- Logs in to the admin to count drafts, private items and the bin, which public data cannot show.
- Crawls every URL it found and records status, redirects and SEO fields.
- Writes `INVENTORY.md` plus `urls.csv`, `wp-content.csv`, `redirects.csv`, `menus.json`, `media.csv`,
  `taxonomies.csv` and `inventory.json`.

## The count by type (the AI shows you this)

Right after the inventory, the AI shows how many pages there are of each type, for example:

| Type | Pages | Hidden from Google (noindex) |
|---|---|---|
| Pages | <number> | <number> |
| Posts (articles) | <number> | <number> |
| Case studies | <number> | <number> |
| ... | | |
| **Redirects** | <number> | |

Then it asks how many pages you want to convert: all of them, or only some. Step 05 and step 09 use your answer.

## The address rules start here

The inventory is the list every later check compares with, so it records everything that must stay the same:

- **Every URL exactly as it is**, with the same trailing slash. `/about/` and `/about` are two different addresses
  to Google; the new site keeps the one you have.
- **Every redirect**, with its target and its code (301 permanent or 302 temporary).
- **Every page's SEO data**: title, description, canonical, robots (noindex or not), Open Graph tags (the title,
  text and picture shown when the page is shared) and structured data (extra information for Google).
- **The old sitemap's URL list**, saved as it is today (`urls.csv`). At the end (step 10), the new sitemap must
  list the same pages, and every one must open on the built site.

## How you check it worked

Open `INVENTORY.md` and look for these lines. Real numbers from the real move are shown for scale:

| What to look for | Real example |
|---|---|
| URLs in the sitemap vs URLs WordPress knows | about a hundred and fifty, plus a few hidden from Google on purpose |
| Live status of every URL | every one answered 200 (working) |
| Drafts never published | about a dozen |
| Redirects that must carry over | about two hundred |
| Menus and their links | 2 menus, about fifty links |
| Media files vs media really used | about ten thousand files (about half a gigabyte), only a few hundred used |

Ask yourself: is every content type I know about in the list? Are there pages I expected that are missing? Are
the pages marked "hidden from Google" the ones you meant to hide?

## Common problems

- **Content shown on the site but not stored in WordPress.** On the real move, the Testimonials type was empty,
  yet the testimonials page showed a long list of reviews. They were hard-coded in the front-end code. The
  inventory compares what WordPress has with what the live pages show, so these gaps come out now, not at launch.
- **The media library is mostly unused.** Copy only the files live pages use. Here that was well under a tenth of the library.
- **Leftovers.** Old tags and categories that belong to nothing live (several hundred tags here). Decide to drop them; do not
  migrate them by accident.
- **Redirects are only here.** Redirects made in an SEO plugin (Rank Math, Redirection) are not in a WordPress
  export file. This list is the only source for them, so keep `redirects.csv` safe; step 09 imports it into
  Markstage's redirects store.
- **Small SEO gaps.** For example one page with no meta description. Note them; fix them in the new site.
- **A GraphQL field fails.** Some fields error on some sites (menu locations, file size). The AI removes or
  moves the field and re-runs; the script is built to be re-run.

Next: [Step 03. Study and plan](03-study-and-plan.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
