# Principles

Five rules shaped every step of the real move. Each one is here with why it exists and how a tool enforces it.
A rule that only lives in a note gets forgotten; a rule in the build cannot be skipped.

## 1. Everything goes through Markstage. No shortcuts.

**The rule.** Every visible word, picture and link comes from a content file that Markstage edits. No words typed
into a component. No raw HTML from WordPress stored as a page section. If something cannot be edited in
Markstage, stop and say so.

**Why.** The whole point of the move is that your team edits the site without a developer. Every shortcut is a
place they cannot reach. Shortcuts also hide: a raw HTML blob looks fine until someone needs to change one word
in it.

**How it is enforced.**
- The page converter stops on any section it cannot convert. There is no "keep the HTML" fallback.
- `explicit.ts` stops the build when a value is missing from its file (so the editor would not see it).
- The settings (header, footer, popups) are a page in the editor too, not a hidden file.
- The done-check: edit and save one field in the editor, every time.

## 2. Two phases: same look first, new look second

**The rule.** Phase A rebuilds the site so it looks and behaves exactly as today. Phase B changes the look, only
after phase A is checked.

**Why.** If you change the system and the look at once, nobody can tell what broke. With the old look as the
target, "is it right?" has a measurable answer: compare with the live site. Phase B is then a design question
only.

**How it is enforced.** Side-by-side measurement with the live site at 1440 and 390 pixels (step 07).

## 3. Reuse: one component per pattern

**The rule.** One section type per pattern on the site, with **named variants** (a short fixed list, like
`image-top | image-side | icon-list`) for real layout differences. Shared parts for the things every section has
(the band, the heading, buttons, pictures). Never a one-off copy of a section.

**Why.** A restyle changes each pattern once. The reference site studied on the real move had 116 one-off
components out of 141; restyling it would mean 116 edits. On the real move the home page's 17 sections were
built from 13 section types, which the other page templates are planned to reuse.

**How it is enforced.**
- Each section type is one folder (`schema.ts` plus `Section.astro`) that registers itself. Adding a type is
  adding a folder; nothing else to edit, so nobody is tempted to work around it.
- Variants are an enum in the schema, so the editor offers a fixed choice, not free text.

## 4. Design tokens in one theme file, in three layers

**The rule.** Every colour, font, size, radius, shadow, spacing and motion value lives in one theme file, in
three layers:

| Layer | Example | Who uses it |
|---|---|---|
| **Primitives**: the raw palette | `--p-blue-600: #2563eb` | only the theme file itself |
| **Semantic roles**: what a value is for | `--color-brand: var(--p-blue-600)` | components |
| **Component tokens**: one part's settings | `--btn-radius`, `--card-border`, `--sec-pad-y` | that component |

Components read only semantic and component tokens. A new look is a second theme file with the same names.

**Why.** It turns phase B from a rewrite into a file swap plus a few component variants. It also lets Markstage's
"Design & Code" screen show the tokens as pickers.

**How it is enforced.** `check-components.mjs` fails the build when a component or layout writes its own colour
(hex, `rgb()`, `hsl()`).

## 5. Converters, not hand-typing

**The rule.** Content moves from WordPress through code: one converter per section type, re-runnable, that never
overwrites a page someone already edited in Markstage.

**Why.** Typing content by hand introduces mistakes and cannot be repeated. A converter can be fixed and re-run
for all 150 pages at once. On the real move, one converter fix gave 141 pictures their correct sizes in one run.

**How it is enforced.** `pages.mjs` stops on an unknown section, keeps a copy of what it last wrote, and refuses
to overwrite a changed page without `--force`.

## And for the people (and AIs) doing the work

- **One owner per shared thing.** One lead commits. One lead starts and restarts the local server. Each builder
  owns its own folders and its own block in the theme file.
- **Say what was run.** Every report says per claim: ran, or inferred.
- **Clean up.** Every helper closes its browser and stops what it started, and says "Cleaned: ...".
- **Secrets stay private.** Logins live only in private memory, never in the project, a report or a commit.
