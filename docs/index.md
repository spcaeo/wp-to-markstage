---
title: "Move your WordPress site to Markstage"
description: "A step-by-step, AI-guided way to move a whole WordPress site to Markstage, the Git-based CMS where your team edits the real page. Same URLs and SEO, QA on every page."
---

# Move your WordPress site to Markstage

**[Markstage](https://github.com/spcaeo/markstage) is the Git-based CMS where your team edits the real page.**
This guide helps you move a whole WordPress website to it, with an AI assistant doing the technical work. You do not
need to write code. You give the AI access, answer its questions one at a time, and check its work at a few clear
points.

[⭐ Star Markstage on GitHub](https://github.com/spcaeo/markstage) ·
[This guide on GitHub](https://github.com/spcaeo/wp-to-markstage) ·
[Start here](#start-here) ·
[FAQ](#faq)

## What is Markstage?

[Markstage](https://github.com/spcaeo/markstage) is a **Git-based CMS** (a content management system, the place
where your team edits the site) for sites built with **Astro** (a tool that turns content files into a fast
website). It is the editor you move to when you leave WordPress.

- **Edit on the real page.** Your team changes words, pictures and links by clicking on the page itself, drawn in
  your own design, not in form boxes.
- **Nothing is lost.** Every save is a change in **git** (a history of every change), in the writer's own name.
  You can see exactly what moved and go back to any version.
- **No plugins and no database to patch.** Your content is plain files in your own git repository. There is no
  content database to maintain and no plugin updates to keep up with.
- **Fast pages.** Your live site stays plain, static pages. On one real move, a phone speed score went from
  71 to 99 (Markstage's own report, measured in October 2026).
- **A team workflow included.** Forms that land in your own inbox, menus, redirects, drafts, scheduled publishing,
  releases and roles.
- **Countries and languages built in.** A copy of every page per region, with the right `hreflang` tags (the tags
  that tell Google which page is for which country).

Markstage is in an early (0.x, pre-release) stage and is still changing.

**[⭐ Star Markstage on GitHub → https://github.com/spcaeo/markstage](https://github.com/spcaeo/markstage)**

## What you get at the end

- Every page of your site, **editable in Markstage** by clicking on it.
- The **same addresses and the same SEO data**, with your redirects carried over and a sitemap that matches the old
  one.
- **International SEO ready**: countries and languages with `hreflang`, even if only one market goes live first.
- A **QA report for every page** (QA means quality assurance): text, links, pictures, SEO tags, layout on a desktop
  and a phone, accessibility, and "can I edit this in Markstage?".
- **One theme file** that holds every colour, font and size, so a future redesign is a change to one file.

## The big idea, in eight lines

1. **Everything goes through Markstage.** Every word, picture and link must be editable there. No shortcuts.
2. **Markstage's features first.** A WordPress site uses WordPress's features, not raw PHP; a Markstage site uses
   Markstage's features (the head kit and head component, page types, authors, redirects, the release line, forms,
   its WordPress importer), with Astro as the engine underneath. If a feature is missing, write it up for Markstage
   before writing site code, and when Markstage ships it, switch your stop-gap to it.
3. **Two phases.** First rebuild the site so it looks exactly as it does today (phase A). Only then change the
   look (phase B).
4. **Build for change.** One shared component per pattern, and one theme file for every design value. A build
   check refuses design values inside components.
5. **Converters, not hand-typing.** Content moves from WordPress through small programs that can be re-run.
6. **Every address stays the same.** Same URLs, same redirects, same SEO data, and a sitemap that matches the old
   one, checked with zero missing pages.
7. **Check before "done".** After every page, an automatic QA check compares it with the live page. The page is
   done only when it passes and an edit in the editor saves.
8. **Countries and languages from day one.** Your main market stays at the root; any other country gets its own
   folder, with the right language and hreflang tags on every page.

Read [the principles](principles.md) for why each rule exists.

## The steps

| Step | What happens | Your time |
|---|---|---|
| [00. Before you start](00-before-you-start.md) | Get the tools and the decisions ready | 30 min |
| [01. Give access](01-give-access.md) | The AI logs in to WordPress and confirms what it can see | 10 min |
| [02. Inventory](02-inventory.md) | A full list of every page, type, menu, redirect and picture | 20 min |
| [03. Study and plan](03-study-and-plan.md) | What Markstage can do, how the site looks today; your markets | 30 min |
| [04. Foundation](04-foundation.md) | The new project, the theme file, the section framework, the build checks | 20 min |
| [05. Build the first page](05-build-the-first-page.md) | The home page, section by section | 30 min |
| [06. Site settings](06-site-settings.md) | Header, footer, popups and the 404 page, editable in Markstage | 20 min |
| [07. Compare with live (QA)](07-compare-with-live.md) | The automatic QA check of each page against the live one | 20 min |
| [08. Checks before "done"](08-done-checks.md) | The five checks every page must pass | 15 min |
| [09. All other pages](09-all-other-pages.md) | One page per template first, then the rest; redirects, SEO data, sitemap | 1 to 2 h over several days |
| [10. Going live](10-going-live.md) | The editor on your own server, forms, switching the address | 1 to 2 h |
| [11. The new look](11-new-look.md) | Phase B: restyle through the theme file | 1 h per review |

Also: [principles](principles.md), [lessons learned](lessons-learned.md), [glossary](glossary.md) and the
[wizard plan](wizard-plan.md) (the questions the AI asks, in order). The reusable tools are in
[the templates](https://github.com/spcaeo/wp-to-markstage/tree/main/templates).

## Start here

You need a Mac or a Linux computer. Open the **Terminal** app (on a Mac: press Cmd + Space, type `Terminal`,
press Enter). Then copy each block below into it, one at a time, and press Enter after each.

**1. Install git and Python 3** (Mac only). A window opens; click "Install" and wait until it says done.

```
xcode-select --install
```

**2. Install Node.js.** Go to [nodejs.org](https://nodejs.org), download the **LTS** installer, open it and click
through. Then check it worked (you should see a number like `v24.x.x`):

```
node --version
```

**3. Install Claude Code** (the AI assistant this guide was written with):

```
curl -fsSL https://claude.ai/install.sh | bash
```

**4. Download this guide:**

```
git clone https://github.com/spcaeo/wp-to-markstage.git ~/wp-to-markstage
```

**5. Open the folder:**

```
cd ~/wp-to-markstage
```

**6. Start the assistant** (the first time, it asks you to sign in):

```
claude
```

**7. Type this sentence** to the assistant and press Enter:

```
Start converting my WordPress site
```

The assistant now acts as your wizard. It asks you one question at a time and leads you through the steps above.
You can stop at any time; next time, open the folder, start the assistant and type `Continue`.

**Have these ready:** a temporary admin account in your WordPress for the AI (its own user name and password, so
you never share your own), and your live site's address.

## FAQ

**Why Markstage instead of WordPress?**
WordPress is mature, and it has a huge number of plugins. Markstage makes a different trade. Your team edits on the
real page, in your own design. Every save is a change in git, in the writer's name. Your content is plain files in
your own repository, so there is no content database and no plugins or themes to keep patching. The live site is
static pages, so it is fast. Forms, menus, redirects, drafts, scheduling and roles are included. The cost:
Markstage is newer and smaller, and it has no plugin shop.

**What does it cost?**
This guide and its tools are free (MIT licence). Markstage is free to run for your own sites and your clients'
sites. You pay for what you choose: an AI assistant, hosting, and your domain.

**Do I need to know how to code?**
No. You copy a few commands once, answer the assistant's questions in plain words, and open pages in your browser
to check them.

**Will my SEO survive?**
The guide is built around that goal: the same addresses, titles, descriptions and canonical tags, your redirects
carried over, a sitemap checked against the old one, and a QA check on every page. No guide can promise your
ranking will not move. Watch Google Search Console for a few weeks after you switch.

**What about forms, plugins and WooCommerce?**
Covered: pages, content types, menus, pictures, redirects, SEO data, contact forms in Markstage's own inbox, and
countries and languages. Not covered: an online shop, member logins, comments, and anything a plugin does that is
not content.

**Is Markstage open source?**
It is source-available under the Elastic License 2.0: free to use and change, but you may not offer it to others as
a hosted service. That is not an OSI "open source" licence. This guide and its templates are MIT.

**Is all of this proven?**
Not all of it. Steps 00 to 08 come from one real move. Steps 09 to 11 are the plan and have not been run on a full
move yet. More answers are in the
[full FAQ on GitHub](https://github.com/spcaeo/wp-to-markstage#faq).

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
