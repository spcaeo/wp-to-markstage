# Conversion progress

<!-- The wizard copies this file to conversion/PROGRESS.md at the start and keeps it up to date.
     NO SECRETS here: no password, no login name, no private admin path, no key or token.
     conversion/ is git-ignored, so this file stays on this computer. -->

## Where we are

- **Current step:** 00. Before you start
- **Next step (one line):** check the computer's tools
- **Last session:** <date>

## Settings (reused by every session)

| What | Value |
|---|---|
| Dev server port | <N> (odd, picked once at step 00 by `templates/tools/pick-port.mjs`; step 04 writes it into `package.json` with `--port <N> --write package.json`) |
| Preview server port | <N+2> (always the dev port + 2) |
| Servers listen on | 127.0.0.1 only |
| Live site address | https://www.<your-domain> |
| Primary market | <for example en-US, at the root: `/`> |
| Other markets | none / <for example en-CA at `/en-ca/`> (each page gets a copy; see `docs/principles.md`) |
| WordPress admin | known (kept private, not written here) |
| Two-factor on the temporary account | no / yes (plan: ...) |
| Goal | same look only / same look, then a new look like <reference-site> |
| Markstage copy | <path, or "fetched into conversion/markstage"> |
| New site folder | conversion/site |
| Helpers at most | <number> |
| Pages to convert | all / <list> |

## Steps

| Step | Status | Date | Notes (key numbers) |
|---|---|---|---|
| 00. Before you start | open | | |
| 01. Give access | open | | |
| 02. Inventory | open | | pages by type: ... |
| 03. Study and plan | open | | |
| 04. Foundation | open | | |
| 05. First page (home) | open | | |
| 06. Site settings | open | | |
| 07. Compare with live (QA) | open | | |
| 08. Checks before "done" | open | | |
| 09. All other pages | open | | |
| 10. Going live | open | | |
| 11. The new look | open | | |

## Pages by type

Counted in step 02 (from the inventory). "Done" means QA pass, and checked by you for the first pages.

| Type | Pages | Done | Template (section types it uses) |
|---|---|---|---|
| home | 1 | 0 | |
| <type, for example service> | <number> | 0 | |

## Pages

One line per page. Status: waiting, converted, QA pass, checked by you. Other-market copies are not listed one
by one; they follow their page (note it in Decisions if one is different).

| Path | Template | Status | QA result and date | QA report |
|---|---|---|---|---|
| / | home | waiting | | |

## Decisions

- <date>: <what was decided, and why, in one line>

## Open questions for the person

- (none)
