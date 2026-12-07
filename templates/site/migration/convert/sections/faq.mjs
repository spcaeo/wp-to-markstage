// EXAMPLE converter: an FAQ block (a heading and <details> rows; the answer is inside the row or in the block that
// follows it) -> `faq`.
// The FAQ structured data for Google is NOT converted: Markstage's <Head> builds the FAQPage from these items (the
// section kind `faq`, `items` with `question` and `answer`), so a stored copy would be a second one (see stripBuilt()
// in ../pages.mjs). If you rename the section kind or the two keys, tell Head (the `sectionRules` prop).
// ADAPT: the classes in match() and the selectors below.
import { hasClass, text, rich, level } from '../../lib/html.mjs';

export const match = (el) => hasClass(el, 'my-theme-faq');

export function convert(el) {
  const h = el.querySelector('h2, h3');
  const wrap = el.querySelector('.my-theme-faq-list') ?? el;
  const kids = wrap.childNodes.filter((n) => n.nodeType === 1);
  const items = [];
  kids.forEach((k, i) => {
    if (k.rawTagName?.toLowerCase() !== 'details') return;
    const inside = k.querySelectorAll('p').filter((p) => text(p));
    const next = kids[i + 1];
    const answer = inside.length ? inside.map((p) => `<p>${rich(p)}</p>`).join('')
      : next && next.rawTagName?.toLowerCase() !== 'details' ? next.querySelectorAll('p').map((p) => `<p>${rich(p)}</p>`).join('') : '';
    const q = text(k.querySelector('summary'));
    if (!q || !answer) throw new Error(`faq: row ${items.length + 1} ("${q.slice(0, 40)}") has no ${q ? 'answer' : 'question'}`);
    items.push({ question: q, answer });
  });
  return { heading: text(h), headingLevel: level(h), openFirst: true, items };
}
