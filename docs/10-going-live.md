---
title: "Step 10. Going live"
description: "Run the Markstage editor on your own server, set up forms, and switch your live address to the new site."
---

# Step 10. Going live

**Goal:** the editor runs on your own server at `cms.<your-domain>`, the site is published from it, forms work,
and the live address switches to the new site with nothing lost.

> **Honest note.** On the real move this step had not been done yet when this guide was written. What is here
> comes from Markstage's own deploy docs (`docs/DEPLOY.md` in the Markstage repo) and from the gaps found while
> building. Follow Markstage's docs for the exact commands.

> **Before the switch.** Run the final audit (step 08, lesson 36) and its re-check. Write redirects as one hop and
> test the nginx config with `nginx -t` (lesson 39). Write a `sitemap.xml` and a `robots.txt`.

## What you do

Decide four things, one at a time, then let the AI set up the server and run a rehearsal before the switch.

1. **Where the server runs**, and who can log in to it.
2. **Where form messages go**: Markstage's own Inbox, and which email address gets a copy.
3. **Spam protection** for forms (reCAPTCHA v3 or Turnstile), and the **file upload** limits (see below).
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
- forms post to Markstage's Inbox and email a copy to <team-email-address>: one Markstage form for each kind of
  form, with variants for its looks (lesson 28);
- the city database for forms is a deploy step: `markstage-server geoip update <city database file or address>`,
  and again every month;
- nightly backups, and try one restore.
Do a full rehearsal on a test address first, and tell me what you checked before we switch the real address.
```

## What the AI does

- Sets up the server (Docker or a plain service) with three host names: editor, preview and public site.
- Sets up the forms: the site's forms post to `/markstage/forms/<form-id>` on the site's own host, and the
  server must list the site hosts, trust the proxy, and pass that path through.
- Puts the visitor's-city lookup in as a deploy step (the city database file, refreshed monthly), so the browser
  never calls a lookup service and no lookup key is visible in the page.
- Runs `markstage-server media index` once, so the library lists the picture files already on disk.
- Sets up the push to your git remote, so writers' changes are not only on the server.
- Runs a rehearsal: publish a change, see it live on the test address, roll it back.
- Sets the **production switch** for the real deploy only: `SITE_ENV=production` in the Markstage server's build
  environment (`commands.env` in its config, see Markstage's `docs/DEPLOY.md`). Local builds, tests and previews
  never have it, so they never send a visit into your analytics. Then checks the live page really has the tag.
- Before the switch: runs the final checks below, and checks the release line in the footer against the release
  on disk.

## The production switch for tracking

In step 04 the site was set up so that **tracking is off in every build** unless `SITE_ENV=production` is set
(`tools/tracking-switch.mjs`). That keeps your analytics clean while you build. It also means the live site has no
tracking until you switch it on for the real deploy. Two steps, in this order:

1. **Set `SITE_ENV=production`** in the build environment of the Markstage server that builds the live release
   (its `commands.env`). Not in the site's repository, not in `.env` files that local builds read. Markstage's
   preview builds keep their own no-tracking flag, so previews stay clean.
2. **Check the live page has the tag.** After the first live publish:
   `node tools/check-tracking.mjs https://www.example.com/ --expect present` (or look for the tag manager in the page
   source). If it says "no tracking found", the switch is not set on the server, or no ID is set in Site settings
   > Tracking. Then, once, in the analytics' real-time view, open the live site yourself and see one visit.

A local build must still pass `npm run test:tracking` (no tracking in the built pages) at every release.

## The final checks, on the built site

Run against the built site on the preview server (`npm run build`, then `npm run preview`, on your
`<preview-port>`, listening on `127.0.0.1` only), not the dev server:

1. **The sitemap check** (`tools/check-sitemap.mjs`, from `templates/tools/check-sitemap.mjs`). Take the old
   sitemap's URL list (saved in step 02) and the new site's sitemap. Request every old URL from the built site.
   **Zero missing, zero 404s**: each one opens a page, or redirects to the same target as before with the same
   code. The new sitemap lists the same URLs as the old one (same addresses, same trailing slash), and no noindex
   page is in it. With more than one market, every extra market's copy of every page is there too, and each
   sitemap entry lists the full hreflang set.
2. **The QA check on every page** against the live site (step 07), now on the built site.
3. **Speed.** Lighthouse (Google's page speed check) on the home page and one page of each template, on the built
   site. Compare with the live site; the new site should be as fast or faster.

## How you check it worked

- You log in at `cms.<your-domain>`, change a word, publish, and see it on the test address within a few minutes.
- A test message sent through each form arrives in the Inbox and by email.
- The sitemap check shows 0 missing addresses and 0 pages "not found" (404).
- The QA check passes on every page on the built site.
- The live page holds the tracking tag (the check above), and a local build of the same site does not.
- The footer shows the new release line (for example `v1.0.0 · build 42 · <date and time>`), and its build number
  is the number of git commits (`git rev-list --count HEAD`), the same as on your own computer.

## Things to plan for (found on the real move)

- **Forms do not send from the site's dev server.** It does not serve the form path; a test send shows the error
  message. That is expected. Test forms on a **local Markstage server** with a fresh, empty data folder, and
  again on the real server. Never test through the old live site.
- **One form, with variants (Markstage 0.7.1 and newer).** If the site has a footer form, a quote popup, a contact
  page form and an exit popup, do not make four near-copies. Make **one** form with `variantBy` and `variants`,
  and post every look to `/markstage/forms/<id>` with `data-markstage-form` and `initForms()` from
  `'@markstage/astro/forms'`. See lesson 28 for the field types (phone, file) and the bot check. On older
  Markstage, give each form its own id so the server can check each one's own fields.
- **The visitor's city.** The old site may look it up from the browser with a third-party service and a key
  visible in the page. Markstage's server does it itself, from a city database file, with no key and nothing sent
  anywhere. Make `markstage-server geoip update` a deploy step, refresh it monthly, drop the browser lookup, and
  tell whoever owns the old key to replace it.
- **File upload.** From Markstage 0.7.1 a form can have a file field (`{type: 'file', accept, maxBytes}`). Set a
  sensible `maxBytes` and check the web server in front accepts a request that big. On older Markstage, forms
  were text only (a small size limit, and an "attach your brief" field sent only the file name): then drop the
  field or ask visitors to email the file, and make that a condition for going live.
- **Bot check.** Markstage forms have a hidden trap field and a minimum time check. Turnstile is built in, and
  from 0.7.1 so is reCAPTCHA v3 (`human: {kind: 'recaptcha-v3', siteKey, action, minScore}`). The **secret key**
  goes only in the server's environment. Load the vendor's script only in the production build. If the secret is
  missing, messages are let through and marked, so no lead is lost. If your old site used hCaptcha, switch to
  one of the two.
- **No thank-you email to visitors** unless you turn it on, and no email at all unless the server's mail
  settings are set.
- **Paid fonts.** Check the font licence covers the new address. Keep a fallback font sized to match.
- **No redirect by the visitor's country.** It is tempting to send Canadian visitors to `/en-ca/` automatically.
  Do not: Google crawls mostly from one country and would never see the other copies. The footer's country switch
  lets people choose.
- **Tell Google about the markets.** After the switch, submit the new sitemap in Google Search Console and watch
  its international targeting report for hreflang errors.
- **Tracking scripts.** List them from the look audit (tag manager, analytics) and set them in Markstage's head kit
  (Site settings › Tracking), not in code. Leave a box empty if another tool already runs that script. They are
  off in every build until the production switch above is set on the server. Never test with a local build that has
  tracking on: on the real move one browser test sent about 4 real visits into the live analytics.
- **The sitemap and `robots.txt`.** Markstage 0.6.0 writes them (head kit, docs/HEAD-KIT.md "Sitemap and
  robots.txt", switched on in Site settings, Search & AI): only live, indexable pages, hreflang alternates, and one
  block per AI crawler the owner keeps out. Let the address check compare the sitemap with the old one. On an older
  Markstage, use Astro's sitemap with a filter for noindex pages and a plain `robots.txt` (a marked stop-gap).
- **Redirects.** The ones made in an SEO plugin are not in the WordPress export. Check that the redirects store
  (`src/site/redirects.json`) holds every row of the inventory's redirect list (the import names each row it
  could not take: patterns, switched-off rows, a 410), that the built `_redirects` has the chains followed, and that
  the Redirects screen shows no loops.
- **Pictures in git.** Markstage keeps media in the repo. Use modern formats (WebP) and copy only used files.
- **Markstage is pre-release (version 0.x).** Pin the version and test every upgrade on a copy first.

**Recommended order:** go live with today's look first, then restyle (step 11). One change at a time: if something
breaks, you know which change did it. The wizard still asks you (you may prefer to restyle first).

Next: [Step 11. The new look](11-new-look.md)

---

Built for [Markstage](https://github.com/spcaeo/markstage), the Git-based CMS where you edit the real page. ⭐ Star it on GitHub.
