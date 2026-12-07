---
title: "Step 03. Study and plan"
description: "Learn what Markstage can do, how your site looks and stores its content today, choose your markets, and agree the plan."
---

# Step 03. Study and plan

**Goal:** before building, know three things: what Markstage can and cannot do, exactly how the site looks
today, and how WordPress stores its content. Decide the markets (countries and languages). Then agree the plan.

## What you do

1. State the plan in your own words (the prompt below has it). The AI saves it to memory.
2. Wait for three short research reports. You do not need to read every line; read the "short answer" at the
   top of each and the list of gaps.
3. Answer three questions about **markets** (below). A market is a country and language pair, like `en-US`
   (English for the USA).
4. Say yes to the plan, or change it.

## What you give the AI

```
Here is the plan.
1) Phase A: move the entire site into Markstage, keeping today's look and behaviour exactly as they are.
2) Phase B, later: change the look to be close to <the-site-whose-look-you-like>. Do not start phase B yet.
3) Build for change: central, reusable components in Markstage and one theme file of design tokens, so the
   look can be changed quickly later.
4) The editor will later live at https://cms.<your-domain> and my team will keep using it there.
Save this plan to memory.

Now study, read-only, and write one report for each in docs/research/:
a) Markstage: what it can do, what it cannot do yet, how to install it, how a section-based page declares its
   editable fields, menus and site settings, themes and design tokens, forms, redirects, and how it is
   self-hosted. Source: <path-or-url-of-your-Markstage-copy>.
b) The current look: every page template, every component and variant, the colours, fonts, type sizes,
   spacing, breakpoints, interactive behaviour (menus, popups, sliders, accordions), forms and tracking scripts.
   Screenshots at 1440 and 390 pixels wide. Do not submit any form.
c) The WordPress content model: every content type and field, the format of the main content, where each
   page section's words really come from, menus, global settings, SEO data and media use.
Each report must say what was run and what was only inferred.

One rule for the whole project: use Markstage's own features first. Before you write any site code for a job,
look in Markstage's docs for a feature that does it, and say which doc you read. If a feature is missing, do not
build it only for this site: write the generic proposal for Markstage first (see "When a feature is missing" in
step 03), then add the smallest temporary stop-gap. Save this rule to memory.
```

If you have more than one research task, the AI can run them side by side as separate helpers ("agents").

For the markets (the wizard asks these one at a time):

```
Markets: my current content is written for <English for the USA, en-US> (the primary market).
Other markets now or later: <English for Canada, en-CA, later> (or "none for now").
Keep every existing URL at the root for the primary market and put each extra market in its own folder
(/en-ca/), unless you see a strong reason not to; show me the other choices with their trade-offs first.
Build the foundation for markets now, even if only the primary market goes live first. Save this to the plan.
```

## Markets: why decide now

Adding a second country later to a site that was not built for it means touching every page's head tags, the
sitemap and often the addresses. Decided now, it costs a few lines in the foundation. The choices:

| Choice | Example | Trade-off |
|---|---|---|
| **Root + folders (recommended)** | `/about/` stays; Canada at `/en-ca/about/` | No old address moves, no redirects, one site and one editor |
| Every market in a folder | `/en-us/about/` and `/en-ca/about/` | Every old address and every link from other sites needs a redirect; rankings may dip for a while |
| A separate domain per country | `example.ca/about/` | Strong local signal, but a second site to run and to build up |

You decide; the wizard recommends the first. Same text in every market at first is fine; later each market can
get its own spelling, prices, phone numbers and local details. See principle 10 in
[principles.md](principles.md).

## What the AI does

- **Markstage report.** Reads the Markstage docs and code. On the real move, the key findings were:
  - Markstage was not on npm yet: install it from a copy, packed into the site's own `vendor/` folder, and lock
    ("pin") one exact version.
  - Field types (a dropdown, a picture, a yes/no): before Markstage 0.6.0 they came **only from a Keystatic
    config**, and without one the editor guessed each field from the data in the content file (choice fields
    showed as free text, and "Add section" offered only the section types already on that page; that is why the
    template has `explicit.ts`, step 04). Markstage 0.6.0 reads Astro's own `zod` schemas (zod is the tool Astro
    uses to describe content): `schema: { astro: true }` in `markstage.config.mjs` (docs/API-SCHEMA.md). Try it
    first; keep `explicit.ts` until you have seen the editor show every field without it.
  - Its WordPress importer is the tool for **articles**: it writes Markdown or MDX, with a rules file that turns a
    site's own blocks into MDX components. Since 0.6.0 a rule can also fill the JSON sections of a landing page
    (`"section": "hero"` in place of `component`, docs/IMPORT.md). Try that on one section-built page first;
    keep the converter template (step 09) for what a rules file cannot say.
  - It has a "Design & Code" feature that shows the theme file as colour, font and size pickers in the editor.
    Promising for phase B, but test it before you rely on it.
- **Look audit.** Groups every URL into templates (here: about a hundred and fifty URLs into about twenty templates, about a dozen real layouts),
  lists the components (several dozen here), and measures the design tokens: brand colours, fonts, container width,
  breakpoints. Saves screenshots and the original CSS for later comparison.
- **Content model.** Finds that the main content is block HTML (Gutenberg) with section classes, lists the
  custom fields, and traces content that lives outside WordPress.

## Markstage features to switch on first

Principle 2 ([principles.md](principles.md)): use Markstage's own features before any site code. The report
above must say, for each line of this list, whether Markstage covers it and what it needs. Most of them are a
few lines in `markstage.config.mjs`, not code.

| Feature | What it gives you | What to switch on | When |
|---|---|---|---|
| **Head kit** (`docs/HEAD-KIT.md`) | Tracking codes (tag manager, analytics), `llms.txt`, a Markdown copy of every page for AI tools, feeds, **`sitemap.xml` and `robots.txt`** (switched on in Site settings, Search & AI); the owner sets all of it in the editor, never in code | `head` in `markstage.config.mjs`, plus its settings file. Leave a tool's box empty if another tool already runs it (for example analytics inside the tag manager). **Tracking is off in every build except the real deploy** (step 04, step 10) | step 04 |
| **The head component** (`docs/HEAD-KIT.md`, "The head component") | The whole `<head>` of a page from its own fields: title, description, robots, canonical, hreflang and x-default, icons, Open Graph, Twitter tags, and the **structured data (JSON-LD)**: organization, site, page, breadcrumbs, a FAQPage from each `faq` section, a VideoObject from each `video` section, and a type from a collection's `schema`. The owner sets the site's name, picture and icons (Social) and the company (Organization) in the editor. Every page gets a "Search and sharing" button | `import Head from '@markstage/astro/seo'` in the base layout, the `social` and `organization` head settings, and a `seo` setting on the pages collection. **No SEO head component of your own, and no structured data stored in a page** | step 04 |
| **Page types and frames** (`docs/API-PAGE-TYPES.md`) | What each page is for (home, service, article, contact, plain), with a layout per type, a starting template, locks and checks (has a FAQ, links to its hub page) | `frames` and `pageTypes`, and `frameOf()` from `@markstage/astro/pages` in the base layout | step 04, before the second kind of page |
| **Authors** (`docs/API-AUTHORS.md`) | An author file per person, author pages, an author picker in the editor; the importer creates them | `authors` | step 04, **before** any article import |
| **Topics** (`docs/API-LINKS.md`) | A topic map, link suggestions both ways, link health, a "More on this topic" block | `topics`, one file per pillar page | after the articles are in |
| **Redirects** (`docs/REDIRECTS.md`) | A store in the repo (`src/site/redirects.json`), the Redirects screen (list, add, test, loops and chains, a redirect recorded by itself when a page moves), the **import of an SEO plugin's CSV** (Rank Math, Redirection) and of the old-id list the WordPress importer writes, and `_redirects` written at every build with chains followed | `redirects: true` in the config. **No hook of your own** (a hook written for an older Markstage keeps working; switch it, lesson 23) | step 04 |
| **The release line** (`docs/RELEASES.md`, "A site's own release line") | `v1.2.0 · build 1424 · Dec 7, 2026 8:49 AM EST` for the footer: the version from `package.json`, the build number from the commit count, the time in `MARKSTAGE_TIME_ZONE`. The same on a laptop and on the server | `import { release } from '@markstage/astro/release'` in the footer. **No stamp script** | step 04 |
| **The design-value check** (`docs/DESIGN-TOKENS.md`) | `markstage check tokens`: no raw colour or size typed into a component, every `var()` defined, every colour in a component token a semantic colour | `design: { tokens: ... }` in the config, `npm run check:tokens` in the build. The guide's `tools/check-components.mjs` stays for the rules it does not cover (fonts, weights, motion, a complete theme, duplicate tokens) | step 04 |
| **`media index`** (`docs/API.md`, "Media") | Adds the picture files already on disk to the library (library, "used by", replace everywhere, alt text), without copying or moving them | `markstage-server media index` once the server is up. Keep the converter's picture folders; do not run a second import that stores the same picture again | step 10 (server up) |
| **Forms** (`docs/CONFIG.md`, "Forms"; `docs/DEPLOY.md`, "Forms") | Messages in the Inbox, mail, a daily limit, a hidden trap field, a minimum-time check, the visitor's approximate place from a city database on the server (no key, nothing sent anywhere) | `forms`: **one form id per form**, each with its own `fields`, `required` and `min`. Do not post three forms to one id | step 04, step 06 |
| **Locales** (`docs/CONFIG.md`, "Locales and hreflang") | A copy of every page per market, hreflang, `x-default`, a Region switch in the editor | `locales` (you decided the markets above) | step 04 |
| **A settings page** (`docs/SETTINGS-PAGE.md`) | The header, footer and pop-ups edited where they stand, on a real page of the site, from one settings file | `settings: { collection, entry, page, parts }` in the config. Not the locked-parts workaround of step 06, which is for an older Markstage | step 06 |
| **Field types from the site's zod schemas** (`docs/API-SCHEMA.md`) | A dropdown for an enum, "Add section" offering every section kind, an image or link picker, a free check with `markstage-server validate` | `schema: { astro: true }` in the config. Try it on a copy first; keep `explicit.ts` until the editor shows every field without it | step 04 |

Tick each row as "on", "not needed (why)" or "waiting for the site's first X". Write the answer into
`conversion/PROGRESS.md`.

## What Markstage does not do yet

These are real gaps in Markstage (version 0.x) as found on the real move and still there in 0.6.0 (7 December 2026).
Each has a workaround for today. A workaround is temporary: it carries a comment saying what it stands in for.
Earlier versions of this list also had the sitemap and `robots.txt`, structured data made from fields, field
types from Astro's `zod` schemas and a settings page of its own: Markstage 0.6.0 has all four, so they moved up to
the list above (lesson 23 says how to switch a stop-gap).

| Missing in Markstage | Workaround today |
|---|---|
| **File upload in forms.** Messages are text only | Keep the file's name only and make "decide about file upload" a go-live condition (step 10), or ask visitors to email the file |
| **Bot checks other than Cloudflare Turnstile.** reCAPTCHA and hCaptcha are not there | Use Turnstile, which works today; or wait for a Markstage release |
| **SVG files.** Upload, `media index` and the importer all refuse them | Keep logos and icons as files served by the site itself (step 09, `icons.mjs`), or turn them into WebP |

Check Markstage's docs, changelog and issues first: a gap listed here may have been built since this was written.

### When a feature is missing

Do not build it only for this site. Write the **generic proposal** first, in a short note that Markstage's
maintainers can act on, and, with the owner's yes (an issue is public), open an issue with it on
[Markstage's GitHub](https://github.com/spcaeo/markstage/issues). It answers four things:

1. **What it does**, in two lines, for any site (not "our footer form").
2. **Why any site needs it**: at least one more kind of site that hits the same gap.
3. **Where it would live** in Markstage (the package or screen), if you can tell.
4. **How big**: small, medium or large.

Then add the smallest stop-gap to the site, marked "temporary, waits for <the issue>". Never grow it into a
framework.

## How you check it worked

- Each report starts with a short answer and lists what is not possible yet.
- The look audit has screenshots of every template, at desktop and phone width.
- The plan is in the AI's memory: ask "what is our plan?" and it repeats your four lines.
- `conversion/PROGRESS.md` lists the primary market, the other markets and where they live.
- The Markstage report has a ticked list of "Markstage features to switch on first" and a list of the gaps, each with its workaround.

## Common problems

- **The site whose look you like is not a good code base.** On the real move, the reference site had about
  a hundred and forty components, most of them one-off, and dozens of colours typed straight into components. Copy its **look**
  (its tokens: colours, fonts, spacing) and its section ideas, not its code.
- **A local copy of the reference site is out of date.** It does not matter if you only need its design. Say so,
  so the AI does not stop to update it.
- **Paid fonts.** The look audit may find a font loaded from Adobe Fonts (Typekit) or similar. Its licence must
  cover the new site. Note it now; check it before going live.
- **Secrets on the live site.** The audit on the real move found a third-party lookup key in the live site's
  public JavaScript. Tell whoever owns that key to replace it, and keep the new site's keys on the server.
- **Screenshots with blank areas.** Sections that fade in as you scroll show as blank in full-page screenshots.
  Take screenshots of the top of each page, and measure the rest (see step 07).

Next: [Step 04. Foundation](04-foundation.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
