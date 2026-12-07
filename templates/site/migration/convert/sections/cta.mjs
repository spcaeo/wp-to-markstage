// EXAMPLE converter: a call-to-action band (a heading, a short text, one button, an optional picture) -> `cta`.
// The file name (cta) is the section type: it must match the folder src/components/sections/cta/.
// ADAPT: the classes in match() and the selectors in convert() to your theme's HTML.
//
// Every field the schema has must be written here, even when it has a default (look, headingLevel): Markstage
// learns a page's fields from the file, and src/lib/cms/explicit.ts stops the build when one is missing.
import { hasClass, img, text, level, rich, btn } from '../../lib/html.mjs';

export const match = (el) => hasClass(el, 'my-theme-cta');

export function convert(el) {
  const h = el.querySelector('h2, h3');
  const p = el.querySelector('p');
  // the button is a link that is not inside the text (a link inside a paragraph stays part of the rich text)
  const a = el.querySelectorAll('a').find((x) => x.parentNode?.rawTagName?.toLowerCase() !== 'p');
  const figure = el.querySelector('figure');
  if (!h) throw new Error('cta: no heading');
  return {
    look: hasClass(el, 'is-light') ? 'light' : 'dark',
    heading: text(h),
    headingLevel: level(h),
    ...(p ? { text: rich(p) } : {}),
    ...(a ? { button: btn(a) } : {}),
    ...(figure ? { image: img(figure) } : {}),
  };
}
