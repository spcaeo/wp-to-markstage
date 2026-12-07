// Splits one WordPress page into its sections, and says out loud about everything it did not turn into one.
// Used by migration/convert/pages.mjs. Generic: the classes come from ../config.mjs (SECTION_ROOT_CLASSES, SKIP_BLOCKS).
//
// Every top-level block of the page ends up in exactly one of three lists:
//   sections  an element carrying one of the section root classes: it goes to a section converter
//   skipped   page furniture the site does not want, matched by a rule in SKIP_BLOCKS (each rule has a reason)
//   unknown   anything else that has visible text or a picture: the run FAILS and lists it
// A block that has no text and no picture or media (an empty wrapper) is nothing, and is ignored.
//
// Why: an earlier splitter walked into every wrapper and quietly passed over whatever it did not recognise, so a
// whole band of a page could vanish and nobody was told. Only the comparison with the live page caught it.
import { parse } from 'node-html-parser';

export { parse };

const MEDIA = 'img, picture, video, audio, iframe, svg, canvas, form, input, object, embed';

const classesOf = (el) => (el.getAttribute?.('class') ?? '').split(/\s+/).filter(Boolean);
const tagOf = (el) => el.rawTagName?.toLowerCase() ?? '';

/** Short, readable description of a block for the report: its tag, classes and first words. */
export function describe(el) {
  const words = el.text.replace(/\s+/g, ' ').trim().slice(0, 80);
  const cls = classesOf(el).join(' ');
  return `<${tagOf(el)}${cls ? ` class="${cls}"` : ''}> "${words}"`;
}

const matches = (el, rule) =>
  (!rule.tag || tagOf(el) === rule.tag) && (!rule.classes || rule.classes.some((c) => classesOf(el).includes(c)));

/**
 * @param root          a node-html-parser element (the page content)
 * @param rootClasses   classes that mark a section (SECTION_ROOT_CLASSES)
 * @param skip          known page furniture to leave out on purpose: [{ tag?, classes?: [..], reason }] (SKIP_BLOCKS)
 * @returns {{ sections: object[], skipped: {reason: string, what: string}[], unknown: string[] }}
 */
export function splitPage(root, { rootClasses, skip = [] }) {
  for (const r of skip) {
    if (!r.reason) throw new Error('SKIP_BLOCKS: every rule needs a reason (why is it safe to leave this out?)');
    if (!r.tag && !r.classes?.length) throw new Error(`SKIP_BLOCKS: the rule "${r.reason}" needs a tag or classes`);
  }
  const isSection = (el) => rootClasses.some((k) => classesOf(el).includes(k));
  const holdsSection = (el) => el.querySelectorAll('*').some(isSection);
  const hasContent = (el) => el.text.trim() !== '' || Boolean(el.querySelector(MEDIA)) || MEDIA.split(', ').includes(tagOf(el));
  const sections = [];
  const skipped = [];
  const unknown = [];
  const walk = (parent) => {
    for (const c of parent.childNodes) {
      if (c.nodeType === 3) {
        const t = c.text.replace(/\s+/g, ' ').trim();
        if (t) unknown.push(`loose text "${t.slice(0, 80)}"`);
        continue;
      }
      if (c.nodeType !== 1) continue;
      if (isSection(c)) { sections.push(c); continue; }
      if (holdsSection(c)) { walk(c); continue; } // a plain wrapper around sections: look inside it
      const rule = skip.find((r) => matches(c, r));
      if (rule) { skipped.push({ reason: rule.reason, what: describe(c) }); continue; }
      if (hasContent(c)) unknown.push(describe(c));
    }
  };
  walk(root);
  return { sections, skipped, unknown };
}

/** "3 x empty spacer, 1 x share buttons" for the log. */
export function skippedSummary(skipped) {
  const by = new Map();
  for (const s of skipped) by.set(s.reason, (by.get(s.reason) ?? 0) + 1);
  return [...by].map(([reason, n]) => `${n} x ${reason}`).join(', ');
}
