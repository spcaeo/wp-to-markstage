// Helpers for section converters (migration/convert/sections/*.mjs). They read WordPress block HTML with
// node-html-parser and return clean field values: plain text, small rich HTML, images, links, buttons.
// Generic: the site-specific bits (host names, section classes) come from ../config.mjs.
import { localize } from './media.mjs';
import { SITE_HOSTS, SECTION_ROOT_CLASSES } from '../config.mjs';

export { SECTION_ROOT_CLASSES };

export const ctxFor = (kind, index) => ({ kind, index });

/** Has every class in the list. */
export const hasClass = (el, ...names) => {
  const cls = (el?.getAttribute?.('class') ?? '').split(/\s+/);
  return names.every((n) => cls.includes(n));
};

/** Collapsed visible text. */
export const text = (el) => (el ? el.text.replace(/\s+/g, ' ').replace(/&nbsp;/g, ' ').trim() : '');

const ALLOWED = new Set(['a', 'strong', 'b', 'em', 'i', 'br', 'p', 'ul', 'ol', 'li', 'span', 'sup', 'sub', 'code', 'mark']);

/**
 * Small rich HTML: keeps inline marks, links (href only; site links made relative), lists and paragraphs; drops
 * classes, styles and wrapper divs. `inner` true returns the element's children only.
 * ADAPT: `highlight` is the class your theme uses for a highlighted phrase; it becomes <mark>.
 */
export function rich(el, { inner = true, highlight = 'has-highlight' } = {}) {
  if (!el) return '';
  const clean = (node) => {
    if (node.nodeType === 3) return node.rawText;
    if (node.nodeType !== 1) return '';
    const tag = node.rawTagName?.toLowerCase();
    const kids = node.childNodes.map(clean).join('');
    if (!ALLOWED.has(tag)) return kids;
    if (tag === 'br') return '<br>';
    if (tag === 'span') return node.classList?.contains(highlight) ? `<mark>${kids}</mark>` : kids;
    if (tag === 'a') return `<a href="${siteHref(node.getAttribute('href') ?? '#')}">${kids}</a>`;
    return `<${tag}>${kids}</${tag}>`;
  };
  const out = inner ? el.childNodes.map(clean).join('') : clean(el);
  return out.replace(/\s+/g, ' ').replace(/&nbsp;/g, ' ').trim();
}

const hostRe = new RegExp(`^https?://(${SITE_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|')})(?=/|$)`);

/** Site links become paths ("/about-us/"); other links stay absolute. */
export function siteHref(href) {
  if (!href) return '#';
  return href.replace(hostRe, '') || '/';
}

/** An <img> (or the first one inside el) as an image field. The src is made local and the file queued for download. */
export function img(el) {
  if (!el) return undefined;
  const i = el.rawTagName?.toLowerCase() === 'img' ? el : el.querySelector('img');
  if (!i) return undefined;
  const style = i.getAttribute('style') ?? '';
  const px = (k) => Number(style.match(new RegExp(`(?:^|;)\\s*${k}\\s*:\\s*([\\d.]+)px`))?.[1]) || undefined;
  const w = Number(i.getAttribute('width')) || px('width');
  const h = Number(i.getAttribute('height')) || px('height');
  return { src: localize(i.getAttribute('src')), alt: (i.getAttribute('alt') ?? '').trim(), ...(w ? { width: w } : {}), ...(h ? { height: h } : {}) };
}

/**
 * An <a> as a button field {text, href, style, action}.
 * ADAPT: `isPopup` decides which links open your site's quote/contact popup instead of navigating
 * (on the real move: href "#" or a special class).
 */
export function btn(a, { style, isPopup = (href, cls) => href === '#' } = {}) {
  if (!a) return undefined;
  const href = a.getAttribute('href') ?? '#';
  const cls = a.getAttribute('class') ?? '';
  const st = style ?? (/\b(ghost|outline)\b/.test(cls) ? 'ghost' : 'primary');
  return { text: text(a), href: href === '#' ? '#' : siteHref(href), style: st, action: isPopup(href, cls) ? 'quote' : 'link' };
}

/** The heading level of an h1..h4 element (2 when unknown). */
export const level = (el) => Number(el?.rawTagName?.match(/^h([1-4])$/i)?.[1] ?? 2);
