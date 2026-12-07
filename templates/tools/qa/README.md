# QA: compare a converted page with the live page

What it does: for each page you name, it opens the old page (live) and the new page (on your computer) in a
headless browser, compares them, and writes a report you can read. A page is **done** only when it passes.

**ADAPT:** `config.mjs` (the live address, the selectors of your main content, the fade-in classes, the markets).
Nothing in the code is specific to one site. The dev and preview ports are read from `package.json`
(`node tools/pick-port.mjs --port <N> --write package.json` puts them there).

## Set up once

1. Copy this folder to `tools/qa/` in the new site.
2. Add the dependencies, with exact versions: `npm install --save-dev --save-exact playwright axe-core`, then
   `npx playwright install chromium` (once).
3. Add to `package.json` scripts: `"qa": "node tools/qa/run.mjs"`.
4. Open `tools/qa/config.mjs` and set `liveOrigin`, `siteHosts`, and (only if the defaults do not find them)
   `mainSelectors`, `bandSelector`, `revealSelectors`, `storage` (see the comments there).
5. For more than one market, set `markets` (see "Markets" below).

## Run it

```
npm run dev                      # in one terminal: the new site must be running
npm run qa -- /                  # one page (the home page); report in qa/reports/home.md
npm run qa -- /about/ /contact/  # several pages, one after another
npm run qa -- / --built          # check the BUILT site (starts `npm run preview` for you, stops it after)
npm run qa -- --help             # every flag
```

Use `--built` once before you call a page done: the dev server can hide problems the build shows (and the build
has no editor attributes, so the editor check is skipped there).

Be gentle with the live site (it may sit behind a firewall such as Cloudflare): the tool loads one page at a time
and pauses between loads. Do not run it in parallel.

**Exit code:** 0 = PASS (or pass with warnings), 1 = something from the live page is missing or different,
2 = the check could not run (server down, page blocked). `--strict` makes warnings fail too.

## What it checks

| Check | What is compared | PASS means |
|---|---|---|
| Content | Every text block in the main content, also inside closed accordions, tabs and sliders; spaces, quotes and dashes cleaned first | No words missing or changed |
| Headings | The heading outline, and exactly one H1 | Same outline |
| Links | Where each link goes (own-site links as paths), new-tab and nofollow on outside links. `href="#"` and `javascript:` links, and `#` links that open or close something (`toggleSelector`), are menu toggles and are skipped. The same page with and without a trailing slash is reported as a URL difference (`trailingSlash: 'keep'`, the default), never as a missing link; set `'ignore'` to accept it | Same links, same slashes |
| Broken links | Every own-site link and image on the new page is requested once | None broken. A link to a page you have not converted yet (live answers 200) is only a warning |
| Images | Each picture by file name, plus its alt text; broken pictures. Icons drawn with CSS (mask or background) count as pictures; list other icon elements in `iconSelectors` | Same pictures and alt |
| SEO and head | Title, description, canonical, robots, Open Graph and Twitter tags, html lang, JSON-LD types, FAQ count | Same as live |
| Header, footer, menus | Compared once per run, details in `_chrome.md` | Same |
| Layout | The page's bands (sections) at 1440 and 390 px wide, with fade-ins switched off | Same heights within 8 px |
| Accessibility | axe-core on both pages | No NEW serious or critical problems (a problem already on live is not counted against the new page) |
| Console and network | Errors, failed requests and 4xx/5xx on the new page | None (known dev-only noise is ignored: see `ignore*Patterns`) |
| Editor coverage | Every text block, picture and link on the page has an editable Markstage field | None without one (dev server only) |
| Markets and hreflang | Only when `markets` has two or more entries: see below | All agree |

**How to read the report.** `qa/reports/<page>.md` starts with the result and a one-line table per check. PASS =
same as live. WARN = a small difference, or something extra on the new page. FAIL = something from live is missing
or changed. Under the table, each check lists the exact words, links or pictures. `_chrome.md` holds the header and
footer result; `.json` files hold the same data for tools. Fix the FAIL lines, run the page again, repeat until PASS.
A WARN is yours to judge: record why you accept it.

## Markets (international SEO)

Set `markets` in `config.mjs` to the same list as `locales` in `markstage.config.mjs`, root market first, for example
`[{ code: 'en-US', prefix: '' }, { code: 'en-CA', prefix: '/en-ca' }]`, and `xDefault` if x-default is not the root
market. Or pass `--markets en-US:,en-CA:/en-ca`. For every page you check, the tool then also verifies:

- `<html lang>` is the market's code, and `og:locale` matches;
- exactly one canonical, and it is the page itself (a page that is noindex or canonical elsewhere must emit no
  hreflang at all);
- the full hreflang set: one link per market and `x-default`, each with a full address and the right path;
- every other market's copy answers 200, is not noindex, is its own canonical, and lists the **same** set back.

A path inside an extra market's folder (for example `/en-ca/about/`) has no live page to compare with, so it only
gets this check.

## Unit tests (no browser)

```
node --test "tools/qa/test/*.test.mjs"
```
