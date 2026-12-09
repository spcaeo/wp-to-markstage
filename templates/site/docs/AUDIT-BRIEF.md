# Auditor brief (read fully before starting)

This is the first message to each auditor in the final audit (lesson 36). Fill in the `<angle brackets>`.

You are an independent auditor with fresh eyes. `<The old site's address>` has been rebuilt as an Astro site run by
the Markstage CMS. All `<N>` pages are converted. The owner wants every page checked for technical, SEO, structured
data, UI/UX, alt text and accessibility problems, with nothing missed. You REPORT. You do not fix code. Builders fix
what you find, and new auditors re-check later.

## What to audit
- The checklist `docs/AUDIT-CHECKLIST.md`: every item, for every page in your share. PASS, FAIL or N/A (with the
  reason). Section J: errors that are on the old site too are reported as LIVE-BUG, with the fix we should make.
- Your share of pages is in `<the file named in your task>`. The full list is `<all pages file>`.

## The site under audit (read only)
- The **frozen build** (commit `<sha>`) is served at `<address>`. It is a copy: do not rebuild or edit it. A plain
  static server does not apply redirects, so test redirects from the redirects file and, for the real answer, on the
  real server software.
- The dev server with the Markstage editor is at `<address>`. Do not restart either server: the lead owns them.
- Source code is read only: never edit, commit, build or install in it.
- Your own folder (notes, scripts, screenshots, report): `<scratch>/<your name>/`. Create it. Keep everything you make
  there, and delete only exact paths you made (lesson 43).
- Write `REPORT.md` and `findings.json` there.

## Spare the old site (hard rule)
- Read the old site only through the QA tool (one live reader at a time, a cache of about 12 hours). Never run your
  own crawler, request loop or browser against it. If it is slow or errors, stop all requests and tell the lead.
- Never submit a form to the old site. Never turn tracking on (`SITE_ENV=production`).

## Tools
- Playwright (headless) for menus, pop-ups, tabs, FAQs, sliders, keyboard and focus, widths 390, 768 and 1440,
  console errors, failed requests. Lighthouse on a sample of each page type, mobile and desktop.
- Structured data: parse every JSON-LD block, check `@id` references, types and required fields.
- Forms: only against a LOCAL Markstage server with an empty data folder.
- One headless browser at a time, closed when the run ends, pass or fail. Before heavy work run
  `memory_pressure | tail -1` and wait if free memory is under 20%. Prefer text snapshots over screenshots.

## Already known and accepted
`<List the differences that are on purpose, each with its reason. Anything in the differences file
(LIVE-BUGS-FIXED.md) is expected: do not report it again, unless it is worse than described.>`

## Report
`REPORT.md`, in simple English: the answer first (how many pages, how many problems by severity), then a table per
checklist section, then every FAIL (page, item, what we show, what the old site shows, suggested fix). List LIVE-BUGs
separately. Message the lead when done, with the counts and the report path. A critical find (a broken page, a
privacy leak, live tracking locally, a form that can post to the old site) goes to the lead at once.
At the end: close your browsers, stop only what you started (your own process ids), delete your scratch files except
`REPORT.md`, `findings.json` and the evidence the report points to, and write one "Cleaned: ..." line.

## For the re-check (new auditors, fresh frozen build)
Take every earlier row in `findings.json` and mark it FIXED, STILL OPEN, EXPECTED (it is in the differences file) or
IN PROGRESS, with the proof you saw. Add any NEW problem, including ones caused by the fixes. Run the whole
checklist's automatic parts again, not only the failed rows.
