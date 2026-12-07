// Stored JSON-LD (structured data for Google) minus what Markstage builds itself. Pure functions, with a test
// (test/jsonld.test.mjs). Used by migration/convert/pages.mjs.

/**
 * The JSON-LD types Markstage's <Head> (`@markstage/astro/seo`, 0.6.0) builds on every page, from the head settings
 * and the page's own fields: the Organization (Site settings > Search & AI > Organization), WebSite, WebPage, the
 * BreadcrumbList, a FAQPage for each `faq` section and a VideoObject for each `video` section. Also add the type of a
 * collection's `schema` (for example BlogPosting) if one is set. A stored copy of any of them is a second, drifting
 * one on the page (Google may flag duplicates), and a converter that keeps writing them brings them back with every
 * new page. Check this list against HEAD-KIT.md "Structured data from the fields" when you upgrade Markstage.
 */
export const BUILT_BY_MARKSTAGE = ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList', 'FAQPage', 'VideoObject'];

/**
 * Stored JSON-LD (text, with or without its <script> tag) without the types in `built`. What is left (for example a
 * Person, a Product or a LocalBusiness that no field of the page makes) goes in `extraJsonLd` and is passed to
 * `<Head jsonLd={...}>`. Returns '' when nothing is left. Throws on text that is not JSON.
 */
export function stripBuilt(raw, built = BUILT_BY_MARKSTAGE) {
  const json = JSON.parse(String(raw).trim().replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, ''));
  const isBuilt = (n) => [].concat(n?.['@type'] ?? []).some((t) => built.includes(t));
  if (Array.isArray(json['@graph'])) {
    json['@graph'] = json['@graph'].filter((n) => !isBuilt(n));
    if (!json['@graph'].length) return '';
  } else if (isBuilt(json)) return '';
  return JSON.stringify(json, null, 2);
}
