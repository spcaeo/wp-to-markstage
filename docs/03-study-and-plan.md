# Step 03. Study and plan

**Goal:** before building, know three things: what Markstage can and cannot do, exactly how the site looks
today, and how WordPress stores its content. Then agree the plan.

## What you do

1. State the plan in your own words (the prompt below has it). The AI saves it to memory.
2. Wait for three short research reports. You do not need to read every line; read the "short answer" at the
   top of each and the list of gaps.
3. Say yes to the plan, or change it.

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
```

If you have more than one research task, the AI can run them side by side as separate helpers ("agents").

## What the AI does

- **Markstage report.** Reads the Markstage docs and code. On the real move, the key findings were:
  - Markstage was not on npm yet: install it from a copy, packed into the site's own `vendor/` folder, and lock
    ("pin") one exact version.
  - Markstage has no field schema of its own. It learns a page's fields from the data in the content file, and
    the page's components mark each editable element. So you design the content shape yourself.
  - Its WordPress importer writes Markdown articles. Section-based pages (landing pages, the home page) need
    their own converter, written for your site.
  - It has a "Design & Code" feature that shows the theme file as colour, font and size pickers in the editor.
    Promising for phase B, but test it before you rely on it.
- **Look audit.** Groups every URL into templates (here: 153 URLs into 20 templates, about 12 real layouts),
  lists the components (46 here), and measures the design tokens: brand colours, fonts, container width,
  breakpoints. Saves screenshots and the original CSS for later comparison.
- **Content model.** Finds that the main content is block HTML (Gutenberg) with section classes, lists the
  custom fields, and traces content that lives outside WordPress.

## How you check it worked

- Each report starts with a short answer and lists what is not possible yet.
- The look audit has screenshots of every template, at desktop and phone width.
- The plan is in the AI's memory: ask "what is our plan?" and it repeats your four lines.

## Common problems

- **The site whose look you like is not a good code base.** On the real move, the reference site had 141
  components, 116 of them one-off, and about 58 colours typed straight into components. Copy its **look**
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
