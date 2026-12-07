---
title: "Wizard plan: the questions, in order"
description: "The questions your AI assistant asks, one at a time, while it leads your WordPress to Markstage move, and where each answer goes."
---

# Wizard plan: the questions, in order

The wizard is your AI coding assistant itself. There is no slash command and no plug-in to install. When you open
an AI assistant in this folder, it reads `CLAUDE.md` (Claude Code) or `AGENTS.md` (other assistants; the two files
are the same) and acts as the wizard: you type "Start converting my WordPress site", and it asks the questions
below **one at a time**, in this order, then leads you through the steps in `docs/`.

Each question says: what it asks, why, an example answer, and where the answer goes.

**Never store a secret in the project.** Answers marked *secret* go only to the assistant's private memory or to
`conversion/.env`, a file git ignores. Everything else goes into `conversion/PROGRESS.md` (no secrets in it), so a
later session picks up where you stopped without asking again.

## Part 0. Before any question (automatic)

The wizard does these itself and tells you in one line each:

- Greets you and says what will happen.
- Checks the computer, read-only: Node.js, git, Python 3.
- **Picks the ports** (step 0). A port is the number at the end of a local address, like the `34417` in
  `http://127.0.0.1:34417/`. The wizard runs `node templates/tools/pick-port.mjs`, which prints a random odd
  5-digit number N between 10001 and 59999 that nothing on your computer uses, and that no other project it can
  see has claimed. N is the dev server's port and N+2 the preview server's; the wizard writes "Dev port: N,
  preview port: N+2" into the progress file. In step 04 it writes them into the site's scripts with
  `node templates/tools/pick-port.mjs --port N --write conversion/site/package.json`. Common ports (3000, 4321, 5173,
  8080...) are never used, so this site never clashes with other programs. The servers listen only on
  `127.0.0.1` (this computer), never on the network.
- Creates `conversion/PROGRESS.md` from `templates/PROGRESS.example.md`, with the ports in it.

## Part 1. Access (step 01)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 1 | What is your WordPress admin (login page) address? | Security plugins often move it from `/wp-admin/` | `<your-wordpress-admin-url>` | private memory or `conversion/.env` (*secret*) |
| 2 | What user name should the AI use? Please make a temporary admin account just for this. | Drafts, menus and redirects need admin rights | `<temporary-admin-username>` | private memory or `conversion/.env` (*secret*) |
| 3 | What is its password? | To log in | (never repeated back) | private memory or `conversion/.env` (*secret*) |
| 4 | Does this account use two-factor login? | The AI cannot read your phone | no | progress file (the plan, not the code) |
| 5 | What is your live site address? | It can differ from WordPress (headless sites) | `https://www.<your-domain>` | progress file |

After question 5, the wizard **confirms access**: it logs in, only looks, and shows what it found (WordPress
version, content types, SEO plugin) in a short table. It changes nothing.

## Part 2. The goal

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 6 | What is your goal: move the site with today's look only, or also give it a new look later? | Decides whether phase B is planned and a reference site studied | same look first, new look later | progress file |
| 7 | If a new look: which site's look do you like? | The look to measure in phase B | `https://<reference-site>` | progress file |
| 8 | Do you have that site's code folder? (optional) | Faster token measuring; only its look is used | a folder path, or no | progress file |

## Part 3. The tools and folders (step 00, step 04)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 9 | Where is your copy of Markstage, or may I fetch it? | Markstage is installed from a copy until it is on npm | "fetch it" | progress file |
| 10 | Where should the new site live? | A folder with its own git history | `conversion/site` (suggested: inside this folder, never committed to the guide) | progress file |

## Part 4. The rules (shown, not asked)

The wizard shows these and asks only for a "yes, understood". It re-states the ones that matter at every step.

- Everything goes through Markstage. No shortcuts. Every word, picture and link editable.
- Phase A keeps today's look exactly. Phase B (a new look) comes only after phase A is checked.
- Markstage's features first: look in Markstage's docs before writing site code; if a feature is missing, write the
  generic proposal for Markstage (and open an issue) before any site code.
- Central components and one theme file of tokens, so the look can change quickly. No design values in components.
- Converters, not hand-typing.
- Every address stays exactly the same; SEO data and redirects carry over.
- Markets (countries and languages) are built into the foundation from day one; today's site stays at the root.
- A page is done only when its QA report passes and an edit in the editor saves.

## Part 5. After the inventory (step 02, step 05)

The wizard first shows **how many pages there are, by type** (for example: pages, posts, case studies, landing
pages), and how many redirects and pages hidden from Google.

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 11 | How many pages do you want to convert: all of them, or only some? | Sets the size of the work | all | progress file |
| 12 | May we do the first 4 to 5 pages one at a time (home first, then one of each main template), with your check after each, and the rest in batches by template? | The first pages build the shared parts; later pages reuse them, so mistakes show up early and cheaply | yes | progress file |
| 13 | May the AI use several helpers at once, and how many at most? | Speed versus your computer's memory | yes, at most 4 | progress file |

Then the wizard goes on to step 03 (study and plan), where it asks Part 6.

## Part 6. Countries and languages (step 03, study and plan)

International SEO (showing the right copy of your site to people in each country) is decided now, before the
foundation, even if only one market goes live first. The wizard explains it simply: a **market** is a country
and language pair, written like `en-US` (English for the USA). Each extra market gets a copy of every page.

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 14 | Which country and language is your current content written for? | This is the primary market; every existing URL stays where it is for it | English for the USA (`en-US`) | progress file |
| 15 | Which other markets do you want, now or later? | The foundation is built for them from the start | English for Canada (`en-CA`), later | progress file |
| 16 | Where should the extra markets live? | Changes the addresses | `/en-ca/` folders (recommended) | progress file |

For question 16 the wizard shows three choices, each in one line, and recommends the first:

- **Keep today's site at the root, each extra market in its own folder** (`/en-ca/about/`). Recommended: no old
  address moves, no redirects, one site.
- **Move every market into a folder** (`/en-us/about/`), with a redirect from every old address. Every page and
  every link other sites have to you goes through a redirect; rankings may dip for a while.
- **A separate domain per country** (`example.ca`). A strong local signal, but a second site to run and to build up.

After question 16, the wizard builds the foundation and the home page (steps 04 to 08) and stops for your review.

## Part 7. Before going live (step 10), asked one at a time when that step starts

| # | Question | Why | Example |
|---|---|---|---|
| 17 | Where will the editor live for your team? | Server setup, host names, sign-in | `https://cms.<your-domain>` |
| 18 | Where should form messages go? | Markstage Inbox, plus an email copy | Inbox and `<team-email-address>` |
| 19 | Your forms ask for a file upload; Markstage forms cannot take files yet. Drop the field, or ask visitors to email the file? | A real gap in Markstage; make it a go-live condition | ask them to email it |
| 20 | Spam protection: the built-in trap only, or add Cloudflare Turnstile? Your old site used reCAPTCHA, which Markstage does not have yet | Turnstile is the only captcha built in | add Turnstile |
| 21 | Does your font licence cover the new site? | Paid web fonts | yes / check / use a free font |
| 22 | Which tracking scripts must stay? | Found in the look audit | tag manager and analytics |
| 23 | Which time zone for the release line in the footer? | The build time is shown in it (set as `MARKSTAGE_TIME_ZONE` in the build) | your local zone |
| 24 | Go live with today's look first, then restyle? Or restyle first? | One change at a time is safer | today's look first (recommended) |
| 25 | When should the live address switch? | Your team's calendar | a quiet weekday morning |

## Part 8. After going live

| # | Question | Why |
|---|---|---|
| 26 | The temporary WordPress account: delete it now? | Its password was typed into a chat |
| 27 | Keep WordPress running read-only for a while, or switch it off? | A fallback during the first weeks |

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
