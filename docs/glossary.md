# Glossary

Every technical word in this guide, in plain English.

| Word | What it means |
|---|---|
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
| **Design tokens** | Named settings for the look (colours, fonts, sizes, spacing), kept in one theme file. |
| **Dev server** | The website running on your own computer while it is being built (usually `http://127.0.0.1:18237/`). |
| **Git** | A history of every change to the project, so nothing is ever lost and every change can be undone. |
| **GraphQL** | A way to ask WordPress for all its content in one go (needs the WPGraphQL plugin). |
| **Headless WordPress** | WordPress used only to store content, while a separate front end shows the site. |
| **Headless browser** | A web browser with no window, run by the AI to look at and measure pages. |
| **Inventory** | The complete list of everything the old site has: pages, types, menus, redirects, media. |
| **JSON** | A plain text format for structured data. Markstage stores section pages as JSON files. |
| **Markdown** | A plain text format for writing articles, with simple marks for headings and links. |
| **Markstage** | The editor this guide moves your site into (https://github.com/spcaeo/markstage). |
| **Named variant** | A fixed choice of layout for a section, like "picture left" or "picture on top". |
| **Phase A / phase B** | A: rebuild the site with today's look. B: change the look afterwards. |
| **Pin** | Lock a tool to one exact version, so the site builds the same way every time. |
| **Redirect** | A rule that sends an old address to a new one, so old links and Google results keep working. |
| **Release line** | The small text in the footer saying which version is live, for example `v1.2.0 · build 42 · <date>`. |
| **Schema** | The list of fields a section or page has, and what kind each one is. |
| **Section** | One horizontal band of a page (a hero, a list of cards, an FAQ). Pages are built from sections. |
| **Sitemap** | A file that lists every page of a site for Google. |
| **Structured data (JSON-LD)** | Extra information in a page for Google, for example a list of FAQ questions. |
| **Theme file** | The one file that holds every design token. A new look is a new theme file. |
| **Worktree** | A second working copy of the same git project, so two builders never share files. |
