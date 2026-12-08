---
title: "Step 06. Site settings: header, footer, popups, 404"
description: "Make the header, footer, popups and 404 page editable in Markstage by clicking on the page."
---

# Step 06. Site settings: header, footer, popups, 404

**Goal:** every word, picture and link in the parts that appear on every page (header, footer, popups, a phone
call-to-action bar, the 404 page) is editable in Markstage, by clicking on a page, like the home page.

## What you do

Ask for it, then test one edit in the footer yourself.

## What you give the AI

```
Make every word, picture and link in the header, footer, popups, sticky phone bar and 404 page editable in
Markstage, the same way as page sections: click on the words to edit them, side panel for the rest.
First read Markstage's docs/SETTINGS-PAGE.md. Markstage 0.6.0 and newer has a settings page of its own
(`settings: { collection, entry, page, parts }` in `markstage.config.mjs`): the header, footer and pop-ups are
edited on a real page, from one settings file. Use it, and skip everything below.
Only if your Markstage is older than that: it edits on the canvas only fields inside a page's `sections`, so
until you upgrade (a gap in Markstage; mark the workaround temporary, lesson 23), do this:
- keep the settings file's title at the top, and move everything else into `sections`, one locked part per
  area (brand, header, footer, forms, popups, sticky bar, 404), each exactly once;
- add a settings page (noindex, not in the sitemap) that draws every part, with the popups shown open;
- read the settings everywhere through one helper;
- lock the parts so nobody can move or delete them;
- do the reshape with a script, and fix any converter that writes settings, so a re-run keeps the shape.
Test: edit one field in each part, save, and check the file changed only in that field.
```

## What the AI does

- Reshapes `settings/site.json` into parts with a small script (never by hand).
- Writes one helper (`getSettings()`) that gives components the values they need, plus each part's position.
- Gives each layout component an optional "edit" switch. Only the settings page turns it on. Real pages stay
  exactly as before.
- Adds `src/pages/site-settings.astro`, hidden from Google, which Markstage opens as the Site settings page.
- Locks each part in `markstage.config.mjs` (no move, no remove).
- Tests an edit in every part. On the real move: 16 test edits, about 92 fields clickable on the page; the
  rest (screen-reader names, placeholders, error messages, a "show the exit popup" switch) in the side panel.

## How you check it worked

1. Open the editor, then **Site settings**.
2. Click the footer heading, change a word, Save.
3. Ask the AI for `git diff` of the settings file. Only that word changed.
4. Open the home page in a normal browser tab: the footer shows your word. Ask the AI to undo it.
5. The AI runs the QA check (step 07). Its header, footer and menus part passes: every menu item, footer link
   and legal link from the live site is there.

## Common problems

- **Typing in the footer is ignored and Save does nothing.** This is what happened first on the real move.
  Markstage, for safety, only accepts edits on the page whose field path starts with `sections.<number>`. Fields
  at the top of a file can never be edited on the page. That is why the settings move into parts. This is a
  workaround for a gap in Markstage that 0.6.0 closed (`settings` in the config, docs/SETTINGS-PAGE.md). On 0.6.0
  or newer, switch to it: save the built pages and the settings file first, switch, diff, and let the reshape
  script and the locked parts go (lesson 23). Keep a comment in them that says so until then.
- **"Add section" on the settings page.** It offers only the part names, and in the local editor it can add a
  duplicate part, which the build then refuses. The locks and the "exactly once" check protect you; tell your
  team not to add parts.
- **An old error after the change.** The local server caches content. If it shows an error about a field that no
  longer exists, the AI clears the cache (`.astro/data-store.json` and `node_modules/.astro/data-store.json`)
  and restarts the server.
- **Raw colours in the header, footer and popups.** These parts have the most one-off values (a border grey, a
  popup overlay). Give each colour a semantic name in the theme (`--color-line`, `--color-overlay`) and let the
  component token read it (`--footer-border: var(--color-line)`). The design-value check fails on a raw colour
  in a component token (step 08).
- **Forms in the footer and pop-ups.** Do not rebuild each WordPress form copy as its own form. Move them to one
  Markstage form with variants and test each look on a local Markstage server (lesson 28, step 10).
- **Words hard-coded in code.** Small labels hide in components ("Skip to content", the 404 text, "Back to
  posts"). Move every one into settings. Search the components for plain text before you call this done.

Next: [Step 07. Compare with live](07-compare-with-live.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
