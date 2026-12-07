// Images: every WordPress picture a converted page uses is copied into public/uploads/ under the same YYYY/MM/name
// path it had in wp-content/uploads, and the content points at /uploads/... (the Markstage canvas only draws
// pictures served by the site itself). Copies are reused: a file already on disk is never downloaded again.
// Only used pictures are copied, never the whole media library.
import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_HOSTS } from '../config.mjs';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const PUBLIC = path.join(ROOT, 'public');
const queue = new Map(); // local path -> source URL

/** Turns any form of an upload URL into the original file URL (unwraps a Next.js /_next/image?url=... wrapper). */
export function originalUrl(raw) {
  if (!raw) return raw;
  let u = raw.replace(/&amp;/g, '&');
  const m = u.match(/\/_next\/image\/?\?url=([^&]+)/);
  if (m) u = decodeURIComponent(m[1]);
  return u;
}

/** The site path for an upload URL, and queues its download. Other URLs are returned unchanged. */
export function localize(raw) {
  const u = originalUrl(raw);
  if (!u) return u;
  for (const { host, prefix } of UPLOAD_HOSTS) {
    const m = u.match(new RegExp(`^https?://${host.replace(/\./g, '\\.')}/wp-content/uploads/(.+)$`));
    if (!m) continue;
    const local = `/uploads/${prefix}${decodeURIComponent(m[1].split('?')[0])}`;
    queue.set(local, u.split('?')[0]);
    return local;
  }
  return u;
}

/** Downloads every queued file that is not on disk yet. Returns counts and failures. */
export async function flush({ concurrency = 6 } = {}) {
  const todo = [];
  for (const [local, url] of queue) {
    const file = path.join(PUBLIC, local);
    try { await fs.access(file); } catch { todo.push([file, url]); }
  }
  let ok = 0;
  const failed = [];
  const run = async () => {
    while (todo.length) {
      const [file, url] = todo.shift();
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'site-migration/1.0' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
        ok++;
      } catch (e) { failed.push(`${url}: ${e.message}`); }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, run));
  return { queued: queue.size, downloaded: ok, failed };
}
