---
title: "Step 00. Before you start"
description: "Get the tools, the logins and the main decisions ready before you move your WordPress site to Markstage."
---

# Step 00. Before you start

**Goal:** have the tools, the logins and the main decisions ready, so the AI never waits on you mid-step.

> **Using the wizard?** If you typed "Start converting my WordPress site" (see the README's "Start here"), the
> assistant does this step with you, one question at a time. The prompts on these pages are what it does for you;
> use them only if you work without the wizard.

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
5. **Pick a folder** for the new project. Suggested: `conversion/site` inside this guide's folder (git ignores
   the whole `conversion/` folder; the new site has its own git history).
6. **Pick one page to review first.** The home page is best: it has the most kinds of sections.

## Step 0: the ports (the AI does this, at the very start)

A **port** is the number at the end of a local address, like the `34417` in `http://127.0.0.1:34417/`. Two
programs cannot use the same port at once. Many tools use the same few numbers (3000, 4321, 5173, 8080), so a new
project that takes one of them clashes sooner or later with something else on your computer.

So the AI picks the ports itself, once, before anything else:

- A **random odd 5-digit number** between 10001 and 59999, never a common port.
- **Checked free:** nothing is listening on it on this computer (`127.0.0.1` or `0.0.0.0`), and no other project
  it can see has written it in its settings. If it is taken, it tries the next odd number.
- **Two of them:** the picked number N for the dev server (the site while it is being built), and N+2 for the
  preview server (the finished, built site).
- **Written down:** into `conversion/PROGRESS.md` now, and into the new site's `package.json` scripts in step 04,
  so every later session uses the same ones.
- **This computer only:** the servers listen on `127.0.0.1`, never on your network.

The tool is `templates/tools/pick-port.mjs` (Node.js only, nothing to install):

```
node templates/tools/pick-port.mjs
```

It prints one free odd number N, for example `34417`. The wizard writes "Dev port: 34417, preview port: 34419"
(N and N+2) into `conversion/PROGRESS.md`. If it cannot find a free port after 50 tries, it says so and stops with
an error. In these docs, `<dev-port>` and `<preview-port>` stand for your two numbers.

In step 04, once the site folder exists, the same tool checks the two ports are still free and writes them into
the site's scripts (see step 04).

## What you give the AI

Paste this at the start of a fresh session:

```
I want to move my WordPress website to Markstage (https://github.com/spcaeo/markstage), a Git-based editor for
Astro sites. Before we start, please check my computer has Node.js 22.23.4 or newer, Python 3 and git, and tell
me in simple words what is missing and how to get it. Do not install anything yet, and do not start the move.
Then pick a free port with node templates/tools/pick-port.mjs and write "Dev port: N, preview port: N+2" into
conversion/PROGRESS.md (copy it from templates/PROGRESS.example.md). Never use a common port.
```

## What the AI does

It runs a few read-only commands (`node --version`, `python3 --version`, `git --version`) and tells you what is
missing. It picks the two ports and starts the progress file.

## How you check it worked

- The AI lists each tool with a version number, or says exactly what to install.
- It tells you the two port numbers, and `conversion/PROGRESS.md` exists with them in it.

## Common problems

- **Node is too old.** Astro 7.4 needs Node 22.23.4 or newer on the 22 line. Install Node 24 and try again.
- **"No free port found."** Very rare. The AI runs the tool again with more tries (`--tries 200`).
- **You do not have an admin login.** Ask whoever runs your WordPress for a temporary admin account. An editor
  account cannot see drafts, menus or redirects, so the inventory will be incomplete.

Next: [Step 01. Give access](01-give-access.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
