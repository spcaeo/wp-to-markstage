# WordPress to Markstage: a step-by-step guide

This guide helps you move a whole WordPress website to **Markstage**, with an AI assistant doing the technical work.
You do not need to write code. You give the AI access, answer its questions one at a time, and check its work at
a few clear points.

---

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

**4. Download this guide** into a folder called `wp-to-markstage` in your home folder. Replace
`<this-guide-url>` with the address of this guide's git page (it ends in `.git`):

```
git clone <this-guide-url> ~/wp-to-markstage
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

## What is Markstage?

Markstage is a content editor (a CMS, a "content management system") for websites built with **Astro**
(a tool that turns content files into a fast website). Your team edits words, pictures and links by clicking on
the real page. Every change is saved as a file in **git** (a history of every change, so nothing is ever lost).

- Markstage: https://github.com/spcaeo/markstage
- Markstage is under the **Elastic License 2.0** (free to use for your own sites; you may not sell it as a hosted
  service). Read its licence before you start.
- This guide and its templates are under the **MIT licence** (see `LICENSE`). Use them as you like.

## What you need before you start

- A WordPress site you are allowed to change, and an **admin login** for it.
- The address of the **live site** (sometimes different from the WordPress address).
- A Mac or Linux computer with **Node.js 22.23.4 or newer** (or any Node 24), **Python 3** and **git**.
- An AI coding assistant that can run commands on your computer (this guide was written with Claude Code).
- A copy of Markstage (the AI can fetch it for you).
- About 1 to 2 hours of your own time per step for checking. The AI does the long work.

More detail: [docs/00-before-you-start.md](docs/00-before-you-start.md).

## The big idea, in seven lines

1. **Everything goes through Markstage.** Every word, picture and link must be editable there. No shortcuts.
2. **Two phases.** First rebuild the site so it looks exactly as it does today (phase A). Only then change the
   look (phase B).
3. **Build for change.** One shared component per pattern, and one theme file that holds every design value
   (colours, fonts, sizes, spacing, corners, shadows, motion). A build check refuses design values inside
   components, and a theme-swap test proves the theme file really controls every page. Then a new look is a
   change to that one file and a few shared parts, not a rewrite.
4. **Converters, not hand-typing.** Content moves from WordPress through small programs that can be re-run.
5. **Every address stays the same.** Same URLs, same redirects, same SEO data, and a sitemap that matches the old
   one, checked with zero missing pages.
6. **Check before "done".** After every page, an automatic QA check compares it with the live page (text, links,
   pictures, SEO, layout, accessibility, editability). The page is done only when it passes and an edit in the
   editor saves.
7. **Countries and languages from day one.** Today's addresses stay at the root for your main market; any other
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
| [08. Checks before "done"](docs/08-done-checks.md) | The four checks every page must pass | 15 min |
| [09. All other pages](docs/09-all-other-pages.md) | One page per template first, then the rest in batches; redirects, SEO data, sitemap | 1 to 2 h over several days |
| [10. Going live](docs/10-going-live.md) | The editor on your own server, forms, fonts, switching the address | 1 to 2 h |
| [11. The new look](docs/11-new-look.md) | Phase B: restyle through the theme file and shared parts, after the theme-swap test passes | 1 h per review |

Also in `docs/`:

- [principles.md](docs/principles.md): the rules and why.
- [lessons-learned.md](docs/lessons-learned.md): what went wrong on the real move, what it cost, the rule now.
- [glossary.md](docs/glossary.md): every technical word, in plain English.
- [wizard-plan.md](docs/wizard-plan.md): the questions the wizard asks, in order, and where each answer goes.

## The templates

`templates/` holds the reusable pieces from the real move, cleaned of anything site-specific: the inventory
script, the port picker, the progress file, the page converter and its helpers, the build checks, the release
stamp, a theme file skeleton and the builders' rule file. Each file says at the top what you must change. See
[templates/README.md](templates/README.md).

## How the wizard works

There is no slash command and nothing extra to install. `CLAUDE.md` (and the same text in `AGENTS.md`) tells the
assistant to act as the wizard: ask one thing at a time in simple English, keep your login out of every file and
out of git, lead you through the steps in order, re-state the rules at each step, run the QA check after every
page, and keep a progress file (`conversion/PROGRESS.md`, never committed) so a later session resumes where you
stopped. [docs/wizard-plan.md](docs/wizard-plan.md) lists its questions.

## Status

This is a guide, not a finished product. The steps are the ones that worked on one real site. Steps 09 to 11 are
the agreed plan and had not all been run end to end when this was written; each says so at the top. The QA tool
and the theme-swap test are described in full in the docs; their templates come next (see
[templates/README.md](templates/README.md)).
