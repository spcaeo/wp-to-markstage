---
title: "Step 01. Give access"
description: "Let the AI log in to your WordPress, confirm what it can see, and keep the login private."
---

# Step 01. Give access

**Goal:** the AI logs in to WordPress, confirms what it can see, and keeps the login private.

## What you do

1. Give the AI the WordPress login page, the temporary username and password, and the live site address.
2. Ask it to **only look**, change nothing, and close the browser when it is done.
3. Ask it to keep the login in its **private memory only**, or in `conversion/.env`, a file git ignores. Never in
   the project, the progress file, a report or a commit.

## What you give the AI

```
Step 1. Please confirm you can log in to my WordPress admin. Only look; change nothing.
Login page: <your-wordpress-admin-url>
Username: <temporary-admin-username>
Password: <temporary-admin-password>
Live site: https://www.<your-domain>
Tell me: the WordPress version, what this account can see (plugins, users, settings), every content type, and
the main plugins (SEO, forms, page builder). Close the browser when you are done and delete any files it saved.
```

Then, once it confirms:

```
Save that login to your private memory for this project, or to conversion/.env after checking that git ignores
that file, because you will need it again. Never write it into the project folder, conversion/PROGRESS.md, a
report, a commit or a message to another agent. Just save and say ok.
```

## What the AI does

- Opens the login page in a browser, logs in, and reads the dashboard: version, menus, plugins, content types.
- Reports what it found in a short table. Changes nothing.
- Closes the browser and deletes the page snapshots the browser tool saved in the folder.
- Saves the login to its private memory (outside the project) or to `conversion/.env` (ignored by git).
- Writes the live site address and "access confirmed" into `conversion/PROGRESS.md`, without the login.

## How you check it worked

- The AI's table lists your content types (for example Pages, Posts and any custom types like "Case studies").
- It names the SEO plugin (for example Rank Math or Yoast). This matters later for titles, descriptions and redirects.
- It says plainly that nothing was changed.

## Common problems

- **The login page has a custom address.** Many security plugins move `/wp-admin/` to a secret path. Give the
  AI that exact path.
- **Two-factor login.** The AI cannot read your phone. Turn two-factor off for the temporary account, or log in
  together when it asks.
- **The live site is not WordPress.** On a "headless" site, WordPress only stores the content and a separate
  front end (often Next.js) shows it. The real move was like this. Tell the AI both addresses; the inventory
  step handles it.
- **The password is now in the chat history.** That is why you made a temporary account. Change or delete it
  when the move is done.

Next: [Step 02. Inventory](02-inventory.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
