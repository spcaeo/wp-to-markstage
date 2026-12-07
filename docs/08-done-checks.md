# Step 08. Checks before "done"

**Goal:** a page is only "done" when four checks pass, each one run and seen, not assumed. Ask for them for
every page, every time.

## The four checks

| # | Check | What it proves | How the AI runs it |
|---|---|---|---|
| 1 | **The build passes** | The site can be published. The colour check and the "every field written" check also pass, because they run inside the build | `npm run build` |
| 2 | **No editor markers in the built site** | Visitors never get Markstage's editing attributes | `grep -c 'data-ms-' dist/index.html` (and other built pages) shows `0` |
| 3 | **The editor opens, edits and saves one field** | The page really is editable, not only displayed | Open the page in the editor, change one word on the page, Save, `git diff` shows only that word, then undo |
| 4 | **Side-by-side measurement with live** | It looks the same | The step 07 table, at 1440 and 390 pixels wide |

## What you give the AI

```
Before you tell me the page is done, run these four checks and show me the result of each, saying what you ran
and what you saw:
1) npm run build passes;
2) the built pages contain no data-ms- attributes;
3) in the editor, change one word on the page, save, show me git diff (only that word), then undo it;
4) the side-by-side measurement with the live page at 1440 and 390 pixels.
Then commit, and tell me what you cleaned up (browsers, servers, scratch files).
```

## What the AI does

Runs each check and reports it per line: what was run, what was seen. Commits. Writes one "Cleaned: ..." line.

## How you check it worked

- Each of the four lines says **ran** and gives a result, not "should work".
- Try check 3 yourself once. It takes a minute and is the one that matters most to your team.

## Common problems

- **"Done" without check 3.** A page can build and look perfect and still not be editable (see step 06). Always
  ask for an edit-and-save test.
- **A report that over-claims.** A helper's report reads the same whether it ran a check or not. Ask "what did
  you run, and what did you see?"
- **Leftovers.** Browsers, local servers and screenshot folders left running or lying around slow your computer.
  Ask for the "Cleaned:" line every time.

Next: [Step 09. All other pages](09-all-other-pages.md)
