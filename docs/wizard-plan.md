# Wizard plan: the questions, in order

The wizard is not built yet; its form (a web page, a command-line tool, a chat script) is still being chosen.
This page lists what it must ask, in the order the real move needed the answers, so any form can use it.

Each question says: what it asks, why, an example answer, and where the answer goes. **Never store a password
in the project.** Answers marked *secret* go only to the AI's private memory or the operating system's keychain.

## Part 1. Access (step 01)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 1 | What is your WordPress login page address? | Security plugins often move it from `/wp-admin/` | `<your-wordpress-admin-url>` | private memory |
| 2 | What username should the AI use? Please make a temporary admin account. | Drafts, menus and redirects need admin rights | `<temporary-admin-username>` | private memory (*secret*) |
| 3 | What is its password? | To log in | (hidden input) | private memory (*secret*) |
| 4 | Does this account use two-factor login? | The AI cannot read your phone | no | plan for step 01 |
| 5 | What is your live site address? | It can differ from WordPress (headless sites) | `https://www.<your-domain>` | project config |

After question 5, the wizard runs the access check and shows what it found (version, content types, SEO
plugin) before it continues.

## Part 2. The tools (step 00, step 04)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 6 | Where is your copy of Markstage, or may we fetch it? | Markstage is installed from a copy until it is on npm | `~/Projects/markstage` or "fetch it" | project config |
| 7 | Where should the new project live? | A new folder with its own git history | `~/Projects/<your-site>-markstage` | project folder |

## Part 3. The rules (fixed, shown, not asked)

The wizard shows these and asks only for a "yes, understood":

- Everything goes through Markstage. No shortcuts. Every word, picture and link editable.
- Phase A keeps today's look exactly. Phase B (a new look) comes only after phase A is checked.
- Central components and one theme file, so the look can change quickly.

## Part 4. The plan (step 03)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 8 | Do you want a new look later (phase B)? | Decides whether to study a reference site | yes | plan |
| 9 | If yes: which site's look do you like? | The look to measure in phase B | `https://<reference-site>` | plan |
| 10 | Do you have that site's code folder? (optional) | Faster token measuring; only its look is used | a folder path, or no | plan |
| 11 | Where will the editor live for your team? | Server setup, hosts, sign-in | `https://cms.<your-domain>` | plan, step 10 |

## Part 5. The first review (step 05)

| # | Question | Why | Example | Goes to |
|---|---|---|---|---|
| 12 | Which page do you want to review first? | One page proves the whole method | the home page | plan |
| 13 | May the AI use several helpers at once, and how many at most? | Speed versus your computer's memory | yes, at most 4 | plan |

After question 13, the wizard runs steps 02 to 08 for that page and stops for your review.

## Part 6. Before going live (step 10), asked one at a time when that step starts

| # | Question | Why | Example |
|---|---|---|---|
| 14 | Where should form messages go? | Markstage Inbox, plus an email copy | Inbox and `<team-email-address>` |
| 15 | Your forms ask for a file upload; Markstage forms cannot take files. Drop the field, or ask visitors to email the file? | A real gap | ask them to email it |
| 16 | Spam protection: the built-in trap only, or add Cloudflare Turnstile? | No captcha by default | add Turnstile |
| 17 | Does your font licence cover the new site? | Paid web fonts | yes / check / use a free font |
| 18 | Which tracking scripts must stay? | Found in the look audit | tag manager and analytics |
| 19 | Which time zone for the release line in the footer? | The build time is shown in it | your local zone |
| 20 | Go live with today's look first, then restyle? Or restyle first? | One change at a time is safer | today's look first |
| 21 | When should the live address switch? | Your team's calendar | a quiet weekday morning |

## Part 7. After going live

| # | Question | Why |
|---|---|---|
| 22 | The temporary WordPress account: delete it now? | It was shared in a chat |
| 23 | Keep WordPress running read-only for a while, or switch it off? | A fallback during the first weeks |
