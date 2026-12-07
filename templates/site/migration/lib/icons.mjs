// Inline <svg> icons in WordPress content (icons drawn inline in the HTML) become small SVG files in public/uploads/icons/ and
// image fields, so Markstage can replace them. The file name is a hash of the drawing: the same icon is one file.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const DIR = path.join(ROOT, 'public/uploads/icons');

/** An inline <svg> element as an image field {src, alt}. The drawing is saved with a black stroke (it is drawn as a mask). */
export function inlineIcon(svg) {
  if (!svg) return undefined;
  const inner = svg.innerHTML.trim();
  const viewBox = svg.getAttribute('viewBox') ?? svg.getAttribute('viewbox') ?? '0 0 24 24';
  const sw = svg.getAttribute('stroke-width') ?? '1.75';
  const file = `icon-${crypto.createHash('sha1').update(viewBox + sw + inner).digest('hex').slice(0, 10)}.svg`;
  const body = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" stroke="#000" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>\n`;
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, file), body);
  return { src: `/uploads/icons/${file}`, alt: '' };
}
