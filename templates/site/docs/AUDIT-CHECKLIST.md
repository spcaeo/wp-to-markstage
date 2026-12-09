# Final audit checklist

Used in the final audit (lesson 36). Every auditor works through EVERY item for EVERY page in their share and
reports each item as PASS, FAIL (the page, what the new site shows, what the old site shows) or N/A (with why).
An item left out counts as a FAIL of the audit.

Compare against the old site only through the QA tool's cache and lock: one live reader at a time, never submit a
form to the old site, never turn on tracking (`SITE_ENV=production`) except in the one tracking test (lesson 30).

Adapt the names in `<angle brackets>` to your site (for example the inventory file, the redirects file).

## A. Addresses and links
1. The page answers 200 at the same address as the old site (trailing slash, letter case).
2. Every old address in `<inventory urls file>` and every rule in `<redirects file>`: one 301 to the right final
   page, in one hop (no chain, no loop, no 404). Tested on the real server software (`nginx -t` and a request per
   rule).
3. Every internal link goes to a real page (200, not a redirect). No links to the old WordPress host, localhost,
   preview or test hosts, or an empty `#`.
4. External links: the same target, `target` and `rel` (nofollow, noopener, noreferrer) as the old site. Share links
   are URL-encoded.
5. Anchor links (`#id`) and contents lists point to ids that exist.
6. `tel:`, `mailto:` and chat links are correct.
7. The sitemap lists every indexable page once, and no noindex, editor-only, settings or redirect address.
   `robots.txt` matches the plan.
8. The HTML sitemap page, the menus, the footer and the breadcrumbs link to the right pages.
9. A 404 page exists, returns 404, and is noindex.

## B. Head and SEO
10. Title, meta description, canonical (self, absolute, https, right host), robots: the same as the old site.
11. One H1. The heading outline (H1 to H6) is the same as the old site, with no skipped level added.
12. `html lang`, `og:locale`, `og:title`, `og:description`, `og:url`, `og:image` (with width, height and alt),
    `og:type`, `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`. No text shows an entity
    written twice (`&amp;amp;`).
13. hreflang and `x-default` as planned (say what is present).
14. Favicon, apple-touch-icon and theme colour.
15. No duplicate titles or descriptions across the site.

## C. Structured data (JSON-LD)
16. Valid JSON. Every node has `@context` and `@type`. No broken `@id` reference. No image address on the old
    WordPress host.
17. The same `@type`s as the old site on each page (Organization, WebSite, WebPage, BreadcrumbList, FAQPage,
    Service, Article or BlogPosting, Person, ImageObject, and others).
18. FAQPage question and answer counts and text match the visible FAQ.
19. BreadcrumbList matches the visible trail (or the old site's trail when none shows).
20. Article: headline, dates (published and modified, the same moment as the old site, lesson 38), author, image,
    publisher.
21. Valid under schema.org rules, with no error or warning that Google's rich-results test would raise. One page
    node per page.

## D. Images and media
22. Every `<img>` has alt text: the same as the old site, or meaningful. Decoration uses `alt=""`. No file names,
    typos or stray "(1)" in alt text.
23. `width` and `height` are set (no layout jump). Pictures in the first screen load at once (`eager`), at both
    widths. The rest are lazy.
24. No broken image (every `src` and `srcset` loads 200). The right size for its box (no huge file in a small
    box). A modern format where it helps.
25. SVG icons and logos that carry meaning have a title or `aria-label`.
26. Videos and iframes have a title.

## E. Content and UI/UX (against the old site, at 1440 and 390, plus a 768 spot-check)
27. All visible text is the same: nothing missing, extra or changed, and no placeholder, lorem, "undefined" or
    template text.
28. Layout bands are within 8 px, or the difference is explained in the differences file (lesson 37). Check the
    space below the last band and the fixed or sticky parts too (lesson 42).
29. The header, sticky header, mega menu and mobile menu open, close and link correctly. The logo click lands at the
    top of the home page.
30. Pop-ups open and close, with focus inside and Esc closing them. They do not open on the wrong pages.
31. Tabs, accordions and FAQs, sliders, "Load more", filter chips and contents lists work with a mouse, the keyboard
    and touch.
32. Hover, focus and active states are visible. Buttons look and act like the old ones.
33. Fonts load (no more fallback flash than the old site). Colours match the theme.
34. No sideways scroll at 390. Tap targets are at least 24 px (by hit area, not by growing the box, lesson 41). Text
    is readable without zoom.
35. Every URL shown on screen has its copy and open icons, if your project has that rule.

## F. Accessibility
36. axe-core: no serious or critical problem that is new against the old site.
37. Keyboard: every control can be reached in a sensible order, with a visible focus ring and a visible skip link.
38. Form fields have labels. Errors are announced (aria) and shown by the field.
39. Colour contrast is AA. Landmarks (header, nav, main, footer) are present.
40. Buttons and links are used correctly. No empty button or link. Icon buttons have an `aria-label`. Scrollable
    boxes can take focus and have a name.

## G. Forms
41. Each form shape posts to the LOCAL Markstage server only, is stored with the right shape, and goes on to the
    thank-you page. A quick but real send is not kept as spam.
42. The phone picker posts e164 with the country. File type and size limits work and refuse before the upload. The
    error words are the site's own.
43. The honeypot and the bot check load only in production builds.

## H. Performance and technical (Lighthouse in Chrome, mobile and desktop, on a sample of each page type)
44. Performance, Accessibility, Best Practices and SEO scores, with LCP, CLS and TBT noted. Test behind the real
    server's compression and cache headers when you can, a plain static server makes scores look worse.
45. No console error and no failed network request.
46. No mixed content. No runtime request to the old WordPress host or other old hosts.
47. Caching and compression headers on the built site (note them for the server setup).
48. On local and test builds: no tag manager, analytics, ads or bot-check network call.

## I. Markstage and editing
49. Every page opens in the Markstage editor, and every visible text block is an editable field.
50. Editor-only pages (settings pages) are not in the production build, the sitemap, `llms.txt` or the `.md` copies.
51. The Markdown copies and `llms.txt` exist and leave out the side columns.
52. The release line shows in the footer.
53. The theme-swap test passes (one theme file restyles everything).

## J. Errors on the old site: fix them, do not copy them (lesson 37)
An error that is on the old site and can be fixed here is NOT copied. Report it as LIVE-BUG with the page, what
the old site does and the fix. Builders fix it. Each fix gets a row in the differences file (page, item, old site,
ours), so QA differences from it are known and expected.

Usual finds: a breadcrumb typo (a missing space), an entity written twice in titles, contents links to ids that do
not exist, empty share links, a stray comment-author block, half-width cards from a layout bug, hidden or empty
paragraphs, a hard-break backslash at the end of lines, a link to `#`, broken links, missing alt text or picture
sizes, skipped heading levels, low contrast, console errors, invalid JSON-LD, duplicate titles or descriptions.

Limits: never change meaning, prices, claims, names or legal text. A plain spelling or grammar fix may be made, but
list each one. Anything that changes what the page says, or is a design choice, goes on the owner's list.

## Report shape
Per page: one row per item (PASS, FAIL or N/A). Then a summary table of items by pages with the FAIL counts. Every
FAIL has the page, the item number, what the new site shows, what the old site shows and a suggested fix.
Machine-readable rows go in `findings.json`: `{page, item, severity: critical|major|minor, kind: OURS|LIVE-BUG,
what, live, suggested_fix}`.
