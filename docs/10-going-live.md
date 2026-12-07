# Step 10. Going live

**Goal:** the editor runs on your own server at `cms.<your-domain>`, the site is published from it, forms work,
and the live address switches to the new site with nothing lost.

> **Honest note.** On the real move this step had not been done yet when this guide was written. What is here
> comes from Markstage's own deploy docs (`docs/DEPLOY.md` in the Markstage repo) and from the gaps found while
> building. Follow Markstage's docs for the exact commands.

## What you do

Decide four things, one at a time, then let the AI set up the server and run a rehearsal before the switch.

1. **Where the server runs**, and who can log in to it.
2. **Where form messages go**: Markstage's own Inbox, and which email address gets a copy.
3. **Spam protection** for forms (see below).
4. **When to switch** the live address.

## What you give the AI

```
Set up the Markstage server for my site, following Markstage's docs/DEPLOY.md:
- the editor at https://cms.<your-domain>, drafts preview at https://preview.<your-domain>, the public site at
  https://www.<your-domain>;
- sign-in with two-factor for my team;
- a publish runs validate, build and checks, and switches the live release in one step; a failed build changes
  nothing live;
- after each publish the live commit is pushed to our private git remote (deploy key and environment set);
- forms post to Markstage's Inbox and email a copy to <team-email-address>;
- nightly backups, and try one restore.
Do a full rehearsal on a test address first, and tell me what you checked before we switch the real address.
```

## What the AI does

- Sets up the server (Docker or a plain service) with three host names: editor, preview and public site.
- Sets up the forms: the site's forms post to `/markstage/forms/<form-id>` on the site's own host, and the
  server must list the site hosts, trust the proxy, and pass that path through.
- Sets up the push to your git remote, so writers' changes are not only on the server.
- Runs a rehearsal: publish a change, see it live on the test address, roll it back.
- Before the switch: checks every old URL from the inventory against the new site (page or redirect), and the
  release line in the footer against the release on disk.

## How you check it worked

- You log in at `cms.<your-domain>`, change a word, publish, and see it on the test address within a few minutes.
- A test message sent through each form arrives in the Inbox and by email.
- The old-URL check shows 0 lost addresses.
- The footer shows the new release line (for example `v1.0.0 · build 42 · <date and time>`).

## Things to plan for (found on the real move)

- **Forms do not send on your own computer.** The local editor does not serve the form path; a test send shows
  the error message. That is expected. Forms only work on the server.
- **No file upload.** Markstage forms are text only. A "attach your brief" field sends only the file name.
  Decide: drop the field, or ask visitors to email the file.
- **No captcha by default.** Markstage forms have a hidden trap field and a minimum time check. Cloudflare
  Turnstile can be added. Your old site may use reCAPTCHA; decide what you need.
- **No thank-you email to visitors** unless you turn it on, and no email at all unless the server's mail
  settings are set.
- **Paid fonts.** Check the font licence covers the new address. Keep a fallback font sized to match.
- **Tracking scripts.** List them from the look audit (tag manager, analytics) and add them on purpose.
- **Pictures in git.** Markstage keeps media in the repo. Use modern formats (WebP) and copy only used files.
- **Markstage is pre-release (version 0.x).** Pin the version and test every upgrade on a copy first.

Next: [Step 11. The new look](11-new-look.md)
