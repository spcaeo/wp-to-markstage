# Step 09. All other pages

**Goal:** every page in the inventory exists in the new site, editable in Markstage, with its SEO data, and
every old address still works.

> **Honest note.** On the real move this guide comes from, the home page, menus and site settings were finished
> and checked when this guide was written. The steps below are the agreed plan for the rest, based on the
> research reports. They have not all been run end to end yet. Update this page when they are.

## What you do

Work through the page **templates** from the look audit (step 03), one template at a time, biggest first. For
each template: review one page in the editor, then let the AI convert the rest.

## What you give the AI

One template at a time:

```
Next template: <template name, for example "service landing page">, <number> pages in the inventory.
Reuse the existing section types wherever the pattern is the same; add a new section type only for a truly new
pattern, with its own converter. Convert one page first and tell me when it is ready to review. After I say yes,
convert the rest, then run the four done-checks on a sample of 3 pages and give me the list of every page with
its status.
```

For long articles:

```
For article-style pages (mostly flowing text), use a Markdown collection instead of sections, keeping headings,
links, pictures and tables. Keep every SEO field (title, description, canonical, robots, focus keywords).
```

For redirects, SEO and the sitemap:

```
Carry over every redirect from the inventory (redirects.csv) into the new site, and add a check that every old
URL in the inventory either has a page or redirects to one. Build the sitemap from the content. Check that every
page keeps its title, meta description, canonical and one H1, compared with the inventory.
```

## What the AI does

- Reuses sections. On the real move the 153 URLs fell into about 12 real layouts; most pages of one template
  had identical structure, so one converter per section type covers them all.
- Uses Markdown for article pages and JSON sections for landing pages.
- Keeps the WordPress id on each page, so the converter can be re-run safely and redirects can be traced.
- Never overwrites a page that someone already edited in Markstage, unless told to (`--force`).
- Brings over the redirects and adds a check that no old URL is lost.

## How you check it worked

- A list: every URL from the inventory, its new file, and its status (converted, redirected, or dropped on
  purpose with a reason).
- 3 pages per template opened in the editor, edited and saved.
- The SEO comparison shows no lost titles, descriptions or canonicals.

## Common problems

- **A pattern that is nearly the same.** Use a named variant on the existing section, not a copy of it.
- **Content stored outside WordPress.** Found in step 02 (on the real move: the testimonials). It needs its own
  converter or a one-time copy into a content file, still editable in Markstage.
- **Pictures on another site.** The Markstage canvas only draws pictures the site serves itself. The converter
  copies every picture into `public/uploads/`.
- **Inline icons (small SVG drawings inside the HTML).** Save each one as a file and point an image field at it
  (`templates/site/migration/lib/icons.mjs`), so writers can replace it.

Next: [Step 10. Going live](10-going-live.md)
