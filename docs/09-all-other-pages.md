---
title: "Step 09. All other pages"
description: "Build every other page from your inventory, with its SEO data, redirects and a matching sitemap."
---

# Step 09. All other pages

**Goal:** every page in the inventory exists in the new site, editable in Markstage, with its SEO data, and
every old address still works.

> **Honest note.** On the real move this guide comes from, the home page, menus and site settings were finished
> and checked when this guide was written. The steps below are the agreed plan for the rest, based on the
> research reports. They have not all been run end to end yet. Update this page when they are.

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

For long articles:

```
For article-style pages (mostly flowing text), use a Markdown collection instead of sections, keeping headings,
links, pictures and tables. Keep every SEO field (title, description, canonical, robots, focus keywords).
```

For addresses, redirects, SEO and the sitemap:

```
Keep every URL exactly as it is in the inventory, with the same trailing slash. Carry over every redirect from
redirects.csv with the same target and code. Keep every page's title, description, canonical, robots, Open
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
- **Every redirect carries over**, with the same target and the same code (301 or 302).
- **SEO data carries over**: title, description, canonical, robots, Open Graph tags and structured data, from
  the inventory, into fields the editor can change.
- **Noindex pages stay noindex.** A page hidden from Google today stays hidden, and is left out of the sitemap.
- **The sitemap matches the old one**: the same list of URLs. Pages dropped on purpose are listed, each with a
  reason, and redirect somewhere sensible.

## What the AI does

- Reuses sections. On the real move about a hundred and fifty URLs fell into about a dozen real layouts; most pages of one template
  had identical structure, so one converter per section type covers them all.
- Uses Markdown for article pages and JSON sections for landing pages.
- Keeps the WordPress id on each page, so the converter can be re-run safely and redirects can be traced.
- Never overwrites a page that someone already edited in Markstage, unless told to (`--force`).
- Brings over the redirects and adds a check that no old URL is lost.

## How you check it worked

- A list: every URL from the inventory, its new file, its QA result, and its status (converted, redirected, or
  dropped on purpose with a reason).
- The first page of each template checked by you in the editor; 3 pages per batch edited and saved.
- The address check shows zero missing URLs and zero 404s, and every redirect lands where it did before.
- The SEO comparison shows no lost titles, descriptions, canonicals or noindex settings.

## Common problems

- **A trailing slash lost.** Astro can build `/about` or `/about/`. Pick the one your old site uses, once, in
  the site's settings, and let the address check catch any page that differs.
- **A pattern that is nearly the same.** Use a named variant on the existing section, not a copy of it.
- **Content stored outside WordPress.** Found in step 02 (on the real move: the testimonials). It needs its own
  converter or a one-time copy into a content file, still editable in Markstage.
- **Pictures on another site.** The Markstage canvas only draws pictures the site serves itself. The converter
  copies every picture into `public/uploads/`.
- **Inline icons (small SVG drawings inside the HTML).** Save each one as a file and point an image field at it
  (`templates/site/migration/lib/icons.mjs`), so writers can replace it.

Next: [Step 10. Going live](10-going-live.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
