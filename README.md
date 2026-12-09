# Move your WordPress site to Markstage

**A step-by-step guide, led by an AI assistant, to move a whole WordPress website to
[Markstage](https://github.com/spcaeo/markstage): the Git-based CMS where your team edits the real page.**
You do not need to write code. You give the AI access, answer its questions one at a time, and check its work at a
few clear points.

[![Star Markstage on GitHub](https://img.shields.io/github/stars/spcaeo/markstage?label=Markstage&style=social)](https://github.com/spcaeo/markstage)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)
[![Tests](https://github.com/spcaeo/wp-to-markstage/actions/workflows/test.yml/badge.svg)](https://github.com/spcaeo/wp-to-markstage/actions/workflows/test.yml)
[![Works with Claude Code](https://img.shields.io/badge/works_with-Claude_Code-d97757)](https://claude.com/claude-code)

[Guide website](https://spcaeo.github.io/wp-to-markstage/) ·
[Markstage](https://github.com/spcaeo/markstage) ·
[Start here](#start-here) ·
[FAQ](#faq)

## What is Markstage?

[Markstage](https://github.com/spcaeo/markstage) is a **Git-based CMS** (a content management system, the place
where your team edits the site) for sites built with **Astro** (a tool that turns content files into a fast
website). It is the editor you move to when you leave WordPress. What it gives you:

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

Markstage is in an early (0.x, pre-release) stage and is still changing. This guide pins the version it uses.

**[⭐ Star Markstage on GitHub → https://github.com/spcaeo/markstage](https://github.com/spcaeo/markstage)**

## Who is this for?

- You own or run a **WordPress** site and want to move it to Markstage, and you do **not** want to learn to code.
- You have an **AI coding assistant** (this guide was written with [Claude Code](https://claude.com/claude-code))
  that can run commands on your computer.
- Your site is content-led: pages, articles, menus, forms and pictures. A site with a shop or member logins needs
  more (see the [FAQ](#faq)).
- You care that **every address, title and description stays the same**, so your search ranking is not put at risk.

Markstage also has its own importer for posts, pages, pictures and old addresses, and this guide uses it for your
articles. The guide goes further: it switches on Markstage's other features, rebuilds your site's design, page by
page, and checks each page against the live one.

## What you get at the end

- Every page of your site, **editable in Markstage** by clicking on it.
- The **same addresses and the same SEO data** (titles, descriptions, canonical tags), with your redirects carried
  over and a sitemap that matches the old one.
- **International SEO ready**: countries and languages with `hreflang`, even if only one market goes live first.
- A **QA report for every page** (QA means quality assurance): text, links, pictures, SEO tags, layout on a
  desktop and a phone, accessibility, and "can I edit this in Markstage?".
- **One theme file** that holds every colour, font and size, so a future redesign is a change to one file, not a
  rewrite.

## Contents

- [Start here](#start-here)
- [What you need before you start](#what-you-need-before-you-start)
- [The big idea, in eight lines](#the-big-idea-in-eight-lines)
- [The steps at a glance](#the-steps-at-a-glance)
- [The templates](#the-templates)
- [How the wizard works](#how-the-wizard-works)
- [Status: what is proven](#status-what-is-proven)
- [FAQ](#faq)
- [Contributing, licence and links](#contributing-licence-and-links)

## Start here

You need a Mac or a Linux computer. Open the **Terminal** app (on a Mac: press Cmd + Space, type `Terminal`,
press Enter). Then copy each block below into it, one at a time, and press Enter after each.

**1. Install git and Python 3** (Mac only; on Linux they are usually there already). A window opens; click
"Install" and wait until it says done.

```
xcode-select --install
```

**2. Install Node.js.** Go to https://nodejs.org, download the **LTS** installer for your computer, open it and
click through. Then check it worked (you should see a number like `v24.x.x`):

```
node --version
```

**3. Install Claude Code** (the AI assistant this guide was written with; any AI coding assistant that can run
commands works too):

```
curl -fsSL https://claude.ai/install.sh | bash
```

**4. Download this guide** into a folder called `wp-to-markstage` in your home folder:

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

The assistant now acts as your wizard. It picks safe settings for your computer, asks you one question at a time
(your WordPress admin address and a login, your live site address, your goal ...), and leads you through the
steps below. You can stop at any time. Next time, do steps 5 and 6 again and type `Continue`: it reads its
progress file and carries on where you stopped.

**Have these ready:** a temporary admin account in your WordPress for the AI (its own user name and password, so
you never share your own), and your live site's address.

**Another AI assistant?** Open it in the `wp-to-markstage` folder and type the same sentence. It reads
`AGENTS.md`, which says the same as `CLAUDE.md`.

---

This guide is written from a real move: a healthcare software company's site with about a hundred and fifty pages,
several content types, about two hundred redirects and a custom design. Everything here, including the mistakes,
happened on that project.

## What you need before you start

- A WordPress site you are allowed to change, and an **admin login** for it.
- The address of the **live site** (sometimes different from the WordPress address).
- A Mac or Linux computer with **Node.js 22.23.4 or newer** (or any Node 24), **Python 3** and **git**.
- An AI coding assistant that can run commands on your computer (this guide was written with Claude Code).
- A copy of Markstage (the AI can fetch it for you).
- About 1 to 2 hours of your own time per step for checking. The AI does the long work.

More detail: [docs/00-before-you-start.md](docs/00-before-you-start.md).

## The big idea, in eight lines

1. **Everything goes through Markstage.** Every word, picture and link must be editable there. No shortcuts.
2. **Markstage's features first.** A WordPress site uses WordPress's features, not raw PHP; a Markstage site uses
   Markstage's features (the head kit and head component, page types, authors, redirects, the release line, forms,
   its WordPress importer), with Astro as the engine underneath. If a feature is missing, write it up for Markstage
   before writing site code, and when Markstage ships it, switch your stop-gap to it.
3. **Two phases.** First rebuild the site so it looks exactly as it does today (phase A). Only then change the
   look (phase B).
4. **Build for change.** One shared component per pattern, and one theme file that holds every design value
   (colours, fonts, sizes, spacing, corners, shadows, motion). A build check refuses design values inside
   components, and a theme-swap test proves the theme file really controls every page. Then a new look is a
   change to that one file and a few shared parts, not a rewrite.
5. **Converters, not hand-typing.** Content moves from WordPress through small programs that can be re-run, and
   that say so out loud when they cannot place a block of a page.
6. **Every address stays the same.** Same URLs, same redirects, same SEO data, and a sitemap that matches the old
   one, checked with zero missing pages.
7. **Check before "done".** After every page, an automatic QA check compares it with the live page (text, links,
   pictures, SEO, layout, accessibility, editability). The page is done only when it passes and an edit in the
   editor saves.
8. **Countries and languages from day one.** Today's addresses stay at the root for your main market; any other
   country gets its own folder (for example `/en-ca/`), with the right language and hreflang tags on every page and
   a country switch in the footer. Built into the foundation even if only one market goes live first.

Read [docs/principles.md](docs/principles.md) for why each rule exists.

## The steps at a glance

| Step | What happens | Your time |
|---|---|---|
| [00. Before you start](docs/00-before-you-start.md) | Get the tools and the decisions ready | 30 min |
| [01. Give access](docs/01-give-access.md) | The AI logs in to WordPress and confirms what it can see | 10 min |
| [02. Inventory](docs/02-inventory.md) | A full list of every page, type, menu, redirect and picture | 20 min |
| [03. Study and plan](docs/03-study-and-plan.md) | What Markstage can do, how the site looks today, how its content is stored; your markets | 30 min |
| [04. Foundation](docs/04-foundation.md) | The new project, the theme file, the section framework, the build checks | 20 min |
| [05. Build the first page](docs/05-build-the-first-page.md) | The home page, section by section, converted from WordPress | 30 min |
| [06. Site settings](docs/06-site-settings.md) | Header, footer, popups and the 404 page, editable in Markstage | 20 min |
| [07. Compare with live (QA)](docs/07-compare-with-live.md) | The automatic QA cross-check of each page against the live one | 20 min |
| [08. Checks before "done"](docs/08-done-checks.md) | The five checks every page must pass | 15 min |
| [09. All other pages](docs/09-all-other-pages.md) | One page per template first, then the rest in batches; redirects, SEO data, sitemap | 1 to 2 h over several days |
| [10. Going live](docs/10-going-live.md) | The editor on your own server, forms, fonts, switching the address | 1 to 2 h |
| [11. The new look](docs/11-new-look.md) | Phase B: restyle through the theme file and shared parts, after the theme-swap test passes | 1 h per review |

Also in `docs/`:

- [principles.md](docs/principles.md): the rules and why.
- [lessons-learned.md](docs/lessons-learned.md): what went wrong on the real move, what it cost, the rule now. 44 lessons, the last nine from the final audit.
- [glossary.md](docs/glossary.md): every technical word, in plain English.
- [wizard-plan.md](docs/wizard-plan.md): the questions the wizard asks, in order, and where each answer goes.

## The templates

`templates/` holds the reusable pieces from the real move, cleaned of anything site-specific: the inventory
script, the port picker, the progress file, the page converter and its helpers, the build checks, a head snapshot
tool, a theme file skeleton and the builders' rule file. Each file says at the top what you must change. See
[templates/README.md](templates/README.md).

## How the wizard works

There is no slash command and nothing extra to install. `CLAUDE.md` (and the same text in `AGENTS.md`) tells the
assistant to act as the wizard: ask one thing at a time in simple English, keep your login out of every file and
out of git, lead you through the steps in order, re-state the rules at each step, run the QA check after every
page, and keep a progress file (`conversion/PROGRESS.md`, never committed) so a later session resumes where you
stopped. [docs/wizard-plan.md](docs/wizard-plan.md) lists its questions.

## Status: what is proven

This is a guide, not a finished product. Please read this part before you start.

- **Proven on a real move:** steps 00 to 08. The inventory, the foundation, the home page, the menus and the site
  settings were finished and checked on one real site (about 150 pages).
- **Planned, not yet proven on a full move:** steps 09 to 11 (all other pages, going live, the new look). They are
  the agreed plan, built from Markstage's own docs and the gaps found so far; each page says so at the top.
- **From an audit of the real move, not yet run end to end:** the "Markstage features first" rule, the checklist of
  features to switch on (steps 03 and 04) and using Markstage's importer for articles (step 09). An independent
  read-only audit of the real move found them, and each is checked against Markstage's own docs. They are the plan
  for what to do next on that site, and have not yet been run to the end.
- **Tools:** the templates have automatic tests that run on every change (the badge at the top). They need no
  network and no browser. The QA tool was also run end to end on a scratch project; the address check was only run
  on fake sites. See "How these were checked" in [templates/README.md](templates/README.md).
- **Markstage itself** is pre-release (0.x). Try it on a copy first.

## FAQ

**Why Markstage instead of WordPress?**
WordPress is mature, and it has a huge number of plugins. Markstage makes a different trade. Your team edits on the
real page, in your own design. Every save is a change in git, in the writer's name, so you can see what moved and
go back. Your content is plain files in your own repository, so there is no content database and no plugins or
themes to keep patching. The live site is static pages, so it is fast. Forms, menus, redirects, drafts,
scheduled publishing and roles are included, and so are countries and languages with `hreflang`. The cost: Markstage is
newer and smaller, and it has no plugin shop. If you depend on a lot of plugins, read the answer on plugins below.

**What does it cost?**
This guide and its tools are free (MIT licence). Markstage is free to run for your own sites and your clients'
sites. You pay for things you choose yourself: an AI assistant (a subscription or usage fees), a place to host
the editor and the site, and your domain. The cost of the AI depends on the size of your site. We do not have a
number that fits every site.

**How long does it take?**
Your own time for steps 00 to 08 is about 3 to 4 hours, in short checks (the table above lists each step).
Steps 09 to 11 add more, spread over several days, mostly checking pages. The AI does the long work in between.
On the real move the foundation and the first pages were built in one day, with several AI builders working side
by side. A big site takes longer. Steps 09 to 11 have not been timed on a full move yet.

**Do I need to know how to code?**
No. You copy a few commands into the Terminal once, answer the assistant's questions in plain words, and open
pages in your browser to check them. The assistant writes and runs the code. It tells you what it is doing.

**Will my SEO survive?**
The guide is built around that goal: the same addresses (trailing slash too), the same titles, descriptions and
canonical tags, your redirects carried over, a sitemap checked against the old one with zero missing pages, and a
QA check on every page. No guide can promise your ranking will not move. After you switch, watch Google Search
Console (Google's free report on how it sees your site) for a few weeks.

**What about forms, plugins and WooCommerce?**
Covered: pages and other content types, menus, pictures, redirects, SEO data (Rank Math, or another SEO plugin
with a small change to one function), contact forms that arrive in Markstage's own inbox (text only, no file
uploads, no captcha except Cloudflare Turnstile; see step 10), and countries and languages. Not covered: an online shop
(WooCommerce), member logins, comments, and anything a plugin does that is not content. Those need a separate
service or a custom build. The inventory step lists your plugins, so you see this before you start.

**Can I keep WordPress running meanwhile?**
Yes. The assistant only reads your WordPress and changes nothing in it. Your live site stays on WordPress until
step 10, and you decide when the address switches.

**Which AI assistants work?**
This guide was written and tested with Claude Code. Another assistant that can run commands on your computer may
work: `AGENTS.md` carries the same instructions as `CLAUDE.md`. We have not tested others.

**Is Markstage open source?**
Markstage is source-available under the Elastic License 2.0: the code is public and free to use and change, but
you may not offer it to others as a hosted service. That is not an OSI "open source" licence. Read its
[licence](https://github.com/spcaeo/markstage/blob/main/LICENSE) before you start. This guide and its templates are
MIT.

**Is all of this proven?**
Not all of it. Steps 00 to 08 come from one real move. Steps 09 to 11 are the plan and have not been run on a full
move yet (see [Status](#status-what-is-proven)). If you try it, please [share what happened](CONTRIBUTING.md).

## Contributing, licence and links

- [CONTRIBUTING.md](CONTRIBUTING.md): report a conversion, suggest a lesson, run the tests.
- [SECURITY.md](SECURITY.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- Guide website: https://spcaeo.github.io/wp-to-markstage/
- Markstage: https://github.com/spcaeo/markstage (Elastic License 2.0)
- This guide and its templates: MIT licence (see [LICENSE](LICENSE)).

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
