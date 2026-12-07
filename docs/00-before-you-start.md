# Step 00. Before you start

**Goal:** have the tools, the logins and the main decisions ready, so the AI never waits on you mid-step.

## What you do

1. **Check your computer.** You need Node.js 22.23.4 or newer (Node 24 is fine), Python 3 and git. If you are
   not sure, ask the AI to check (prompt below).
2. **Make a temporary admin account in WordPress** for the AI, with its own password. Do not share your own
   login. You will delete or change it when the move is done.
3. **Write down three addresses:**
   - the WordPress login page (for example `<your-wordpress-admin-url>`),
   - the live site (for example `https://www.<your-domain>`),
   - where the editor will live later (for example `https://cms.<your-domain>`).
4. **Decide the look.** Phase A always keeps today's look. If you want a new look later (phase B), note the site
   whose look you like, and its code folder if you have it.
5. **Pick a folder** for the new project, for example `~/Projects/<your-site>-markstage`.
6. **Pick one page to review first.** The home page is best: it has the most kinds of sections.

## What you give the AI

Paste this at the start of a fresh session:

```
I want to move my WordPress website to Markstage (https://github.com/spcaeo/markstage), a Git-based editor for
Astro sites. Before we start, please check my computer has Node.js 22.23.4 or newer, Python 3 and git, and tell
me in simple words what is missing and how to get it. Do not install anything yet, and do not start the move.
```

## What the AI does

It runs a few read-only commands (`node --version`, `python3 --version`, `git --version`) and tells you what is
missing.

## How you check it worked

The AI lists each tool with a version number, or says exactly what to install.

## Common problems

- **Node is too old.** Astro 7.4 needs Node 22.23.4 or newer on the 22 line. Install Node 24 and try again.
- **You do not have an admin login.** Ask whoever runs your WordPress for a temporary admin account. An editor
  account cannot see drafts, menus or redirects, so the inventory will be incomplete.

Next: [Step 01. Give access](01-give-access.md)
