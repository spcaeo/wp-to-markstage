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
Record every URL, content type, menu, redirect, category and tag, and every media file (and which are really
used). Check each live URL's status, title, description, canonical, robots and H1. Save it as a re-runnable
script plus CSV files and a plain summary (INVENTORY.md) in an inventory/ folder. Change nothing on the site.
```

You can point the AI at `templates/inventory/build_inventory.py` in this guide as a starting point.

## What the AI does

- Reads the sitemap index and every sitemap in it.
- Asks WordPress for every published item of every type, with its SEO fields, plus menus, categories, tags,
  authors, redirects and the media library. On the real move the REST API was blocked by a security plugin, but
  GraphQL (the WPGraphQL plugin) was open.
- Logs in to the admin to count drafts, private items and the bin, which public data cannot show.
- Crawls every URL it found and records status, redirects and SEO fields.
- Writes `INVENTORY.md` plus `urls.csv`, `wp-content.csv`, `redirects.csv`, `menus.json`, `media.csv`,
  `taxonomies.csv` and `inventory.json`.

## How you check it worked

Open `INVENTORY.md` and look for these lines. Real numbers from the real move are shown for scale:

| What to look for | Real example |
|---|---|
| URLs in the sitemap vs URLs WordPress knows | 150 vs 153 (3 hidden from Google on purpose) |
| Live status of every URL | 153 of 153 answered 200 (working) |
| Drafts never published | 11 |
| Redirects that must carry over | 202 |
| Menus and their links | 2 menus, 52 links |
| Media files vs media really used | 10,075 files (526 MB), only 664 used |

Ask yourself: is every content type I know about in the list? Are there pages I expected that are missing?

## Common problems

- **Content shown on the site but not stored in WordPress.** On the real move, the Testimonials type was empty,
  yet the testimonials page showed about 930 words of reviews. They were hard-coded in the front-end code. The
  inventory compares what WordPress has with what the live pages show, so these gaps come out now, not at launch.
- **The media library is mostly unused.** Copy only the files live pages use. Here that was 7% of the library.
- **Leftovers.** Old tags and categories that belong to nothing live (507 tags here). Decide to drop them; do not
  migrate them by accident.
- **Small SEO gaps.** For example one page with no meta description. Note them; fix them in the new site.
- **A GraphQL field fails.** Some fields error on some sites (menu locations, file size). The AI removes or
  moves the field and re-runs; the script is built to be re-run.

Next: [Step 03. Study and plan](03-study-and-plan.md)
