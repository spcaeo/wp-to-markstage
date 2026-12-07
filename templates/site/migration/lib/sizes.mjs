// Gives every local picture in converted content its real width and height (read from the file in public/), so the
// browser keeps the picture's space before it loads: no page jump, and sections are their true height from the start.
// WordPress markup mostly has no sizes. Runs after media.flush(), when every file is on disk.
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const cache = new Map();

async function dims(src) {
  if (!cache.has(src)) {
    const file = path.join(ROOT, 'public', decodeURIComponent(src.split(/[?#]/)[0]));
    cache.set(src, sharp(file).metadata().then((m) => (m.width && m.height ? { width: m.width, height: m.height } : null), () => null));
  }
  return cache.get(src);
}

const isLocalImage = (o) => o && typeof o === 'object' && !Array.isArray(o) && typeof o.src === 'string' && 'alt' in o && o.src.startsWith('/');

/** Returns `value` with width/height added to each local {src, alt} picture that lacks them; `missing` collects files it could not read. */
export async function sizeImages(value, missing = []) {
  if (Array.isArray(value)) return Promise.all(value.map((v) => sizeImages(v, missing)));
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [k, v] of Object.entries(value)) out[k] = await sizeImages(v, missing);
  if (isLocalImage(out) && !(out.width && out.height)) {
    const d = await dims(out.src);
    if (d) Object.assign(out, d);
    else missing.push(out.src);
  }
  return out;
}
