# WordPress to Markstage: a step-by-step guide

This guide helps you move a whole WordPress website to **Markstage**, with an AI assistant doing the technical work.
You do not need to write code. You give the AI access, answer a few questions, and check its work at each step.

It is written from a real move: a healthcare software company's site with about 150 pages, 8 content types,
200 redirects and a custom design. Everything here, including the mistakes, happened on that project.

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

## The big idea, in four lines

1. **Everything goes through Markstage.** Every word, picture and link must be editable there. No shortcuts.
2. **Two phases.** First rebuild the site so it looks exactly as it does today (phase A). Only then change the
   look (phase B).
3. **Build for change.** One shared component per pattern, and one theme file that holds every colour, font and
   size. Then a new look is a change to that one file and a few shared parts, not a rewrite.
4. **Check before "done".** The build passes, the editor really edits and saves, and the new page measures the
   same as the live page.

Read [docs/principles.md](docs/principles.md) for why each rule exists.

## The steps at a glance

| Step | What happens | Your time |
|---|---|---|
| [00. Before you start](docs/00-before-you-start.md) | Get the tools and the decisions ready | 30 min |
| [01. Give access](docs/01-give-access.md) | The AI logs in to WordPress and confirms what it can see | 10 min |
| [02. Inventory](docs/02-inventory.md) | A full list of every page, type, menu, redirect and picture | 20 min |
| [03. Study and plan](docs/03-study-and-plan.md) | What Markstage can do, how the site looks today, how its content is stored | 30 min |
| [04. Foundation](docs/04-foundation.md) | The new project, the theme file, the section framework, the build checks | 20 min |
| [05. Build the first page](docs/05-build-the-first-page.md) | The home page, section by section, converted from WordPress | 30 min |
| [06. Site settings](docs/06-site-settings.md) | Header, footer, popups and the 404 page, editable in Markstage | 20 min |
| [07. Compare with live](docs/07-compare-with-live.md) | Measure the new page against the live one, desktop and phone | 20 min |
| [08. Checks before "done"](docs/08-done-checks.md) | The four checks every page must pass | 15 min |
| [09. All other pages](docs/09-all-other-pages.md) | Every other page type, the redirects and the SEO data | 1 to 2 h over several days |
| [10. Going live](docs/10-going-live.md) | The editor on your own server, forms, fonts, switching the address | 1 to 2 h |
| [11. The new look](docs/11-new-look.md) | Phase B: restyle through the theme file and shared parts | 1 h per review |

Also in `docs/`:

- [principles.md](docs/principles.md): the rules and why.
- [lessons-learned.md](docs/lessons-learned.md): what went wrong on the real move, what it cost, the rule now.
- [glossary.md](docs/glossary.md): every technical word, in plain English.
- [wizard-plan.md](docs/wizard-plan.md): the questions a future wizard will ask, in order.

## The templates

`templates/` holds the reusable pieces from the real move, cleaned of anything site-specific: the inventory
script, the page converter and its helpers, the build checks, the release stamp, a theme file skeleton and the
builders' rule file. Each file says at the top what you must change. See [templates/README.md](templates/README.md).

## Status

This is a guide, not a finished product. The steps are the ones that worked on one real site. A wizard that asks
the questions for you is planned; [docs/wizard-plan.md](docs/wizard-plan.md) lists what it will ask.
