---
title: "Glossary"
description: "Every technical word in the WordPress to Markstage guide, in plain English."
---

# Glossary

Every technical word in this guide, in plain English.

| Word | What it means |
|---|---|
| **404** | The answer a server gives when a page is not found. The final check wants zero of them. |
| **Accessibility check (axe)** | A standard tool that finds problems for people using screen readers or a keyboard. |
| **Agent, builder, helper** | A separate AI worker the main AI (the "lead") starts for one job, so several jobs run at once. |
| **Astro** | A tool that turns content files into a fast website made of plain pages. |
| **Breakpoint** | A screen width where the layout changes, for example from two columns to one on a phone. |
| **Build** | Turning the project into the finished website files (`npm run build`). If the build fails, nothing is published. |
| **Canonical** | A tag that tells Google which address is the main one for a page. |
| **Canvas** | The real page shown inside the Markstage editor, where you click on words to edit them. |
| **CMS** | Content management system: the tool your team uses to change the site's words and pictures. |
| **Commit** | One saved step in git's history, with a message saying what changed. |
| **Component** | One reusable piece of the page's code, for example a button or an FAQ section. |
| **Converter** | A small program that reads WordPress content and writes it into Markstage's content files. |
| **Country switch** | A link in the footer to the same page in another market, so visitors choose their country. Never an automatic redirect. |
| **Design tokens** | Named settings for the look (colours, fonts, sizes, spacing), kept in one theme file. |
| **Dev server** | The website running on your own computer while it is being built (`http://127.0.0.1:<dev-port>/`). |
| **Git** | A history of every change to the project, so nothing is ever lost and every change can be undone. |
| **GraphQL** | A way to ask WordPress for all its content in one go (needs the WPGraphQL plugin). |
| **Headless browser** | A web browser with no window, run by the AI to look at and measure pages. |
| **Headless WordPress** | WordPress used only to store content, while a separate front end shows the site. |
| **hreflang** | A tag that tells Google "this page also exists for these countries or languages, at these addresses". Every copy lists every copy, itself included. |
| **Inventory** | The complete list of everything the old site has: pages, types, menus, redirects, media. |
| **JSON** | A plain text format for structured data. Markstage stores section pages as JSON files. |
| **Lighthouse** | Google's page speed and quality check. Run only on the built site, at the end. |
| **Markdown** | A plain text format for writing articles, with simple marks for headings and links. |
| **Market** | A country and language pair, written like `en-US` (English for the USA) or `en-CA` (English for Canada). The primary market keeps today's addresses. |
| **Markstage** | The editor this guide moves your site into (https://github.com/spcaeo/markstage). |
| **Named variant** | A fixed choice of layout for a section, like "picture left" or "picture on top". |
| **Noindex** | A setting that tells Google not to show a page in search results. Such pages stay hidden after the move. |
| **og:locale** | The Open Graph tag that names a copy's market, written with an underscore (`en_US`). |
| **Open Graph tags** | The title, text and picture shown when a page is shared on social media or in a chat. |
| **Phase A / phase B** | A: rebuild the site with today's look. B: change the look afterwards. |
| **Pin** | Lock a tool to one exact version, so the site builds the same way every time. |
| **Port** | The number at the end of a local address, like `34417` in `http://127.0.0.1:34417/`. The wizard picks a free, odd, uncommon one. |
| **Preview server** | The finished, built site running on your own computer (`http://127.0.0.1:<preview-port>/`), as visitors will get it. |
| **Progress file** | `conversion/PROGRESS.md`: where the wizard writes what is done and what is next, so a later session carries on. No secrets in it. |
| **QA check** | Quality assurance: `npm run qa -- <path>` compares a new page with the live page and writes a report. A page is done only when it passes. |
| **Redirect** | A rule that sends an old address to a new one, so old links and Google results keep working. |
| **Release line** | The small text in the footer saying which version is live, for example `v1.2.0 · build 42 · <date>`. |
| **Schema** | The list of fields a section or page has, and what kind each one is. |
| **Section** | One horizontal band of a page (a hero, a list of cards, an FAQ). Pages are built from sections. |
| **Sitemap** | A file that lists every page of a site for Google. |
| **Structured data (JSON-LD)** | Extra information in a page for Google, for example a list of FAQ questions. |
| **Theme file** | The one file that holds every design token. A new look is a new theme file. |
| **Theme-swap test** | A test that builds the site with a loud test theme to prove the theme file controls every page, then switches back to prove today's look is unchanged. |
| **Trailing slash** | The `/` at the end of an address (`/about/`). With or without it are different addresses to Google, so the new site keeps the old form. |
| **Wizard** | Your AI assistant, guided by `CLAUDE.md` or `AGENTS.md` in this folder, asking one question at a time and leading you through the steps. |
| **Worktree** | A second working copy of the same git project, so two builders never share files. |
| **x-default** | The hreflang entry for "anyone else". It points at the primary market. |

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
