// Pure helpers: text, URL and image-name normalising, plus small diff tools.

/** Whitespace, quotes, dashes, nbsp, zero-width characters. */
export function normText(s) {
  return String(s ?? '')
    .normalize('NFKC')
    .replace(/[​-‍﻿­]/g, '')
    .replace(/[‘’‚′`´]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hostSet(cfg) {
  const set = new Set(cfg.siteHosts.map((h) => h.toLowerCase()));
  for (const o of [cfg.liveOrigin, cfg.localOrigin]) set.add(new URL(o).host.toLowerCase());
  return set;
}

export function isInternal(raw, base, hosts) {
  try {
    const u = new URL(raw, base);
    return /^https?:$/.test(u.protocol) && hosts.has(u.host.toLowerCase());
  } catch {
    return false;
  }
}

/** Site links become "/path?x#y" (no host, no trailing slash). Others keep their host. */
export function normUrl(raw, base, hosts) {
  if (raw == null) return '';
  const r = String(raw).trim();
  if (!r) return '';
  if (r === '#') return '#'; // placeholder link (menu toggles)
  let u;
  try {
    u = new URL(r, base);
  } catch {
    return r;
  }
  if (!/^https?:$/.test(u.protocol)) return r.replace(/\s+/g, '');
  let path = u.pathname.replace(/\/index\.html?$/i, '/');
  if (path.length > 1) path = path.replace(/\/+$/, '');
  if (hosts.has(u.host.toLowerCase())) return path + u.search + u.hash;
  return `${u.protocol}//${u.host.toLowerCase()}${path === '/' ? '' : path}${u.search}${u.hash}`;
}

/**
 * A comparable name for an image: file name without folder, size suffix (-300x200), "-scaled",
 * retina marker, build hash or extension. Unwraps /_next/image?url=... and /_image?href=... wrappers.
 */
export function imageStem(raw, base) {
  if (!raw) return '';
  let u;
  try {
    u = new URL(raw, base);
  } catch {
    return String(raw);
  }
  if (u.protocol === 'data:') return '';
  for (const key of ['url', 'href', 'src']) {
    const inner = u.searchParams.get(key);
    if (inner && /\.(png|jpe?g|webp|avif|gif|svg|ico)(\?|$)/i.test(inner)) {
      try {
        u = new URL(inner, u);
      } catch {
        /* keep outer */
      }
      break;
    }
  }
  let name = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
  name = name.replace(/\.(png|jpe?g|webp|avif|gif|svg|ico)$/i, '');
  name = name.replace(/\.[A-Za-z0-9_-]{8}$/, ''); // Astro build hash (name.hash.ext)
  name = name.replace(/-\d{2,5}x\d{2,5}$/, '').replace(/-scaled$/, '').replace(/@\dx$/, '');
  return name.toLowerCase();
}

export function words(s) {
  return s ? s.split(' ').filter(Boolean) : [];
}

/** Dice score on word multisets: 1 = same words, 0 = nothing shared. */
export function diceWords(a, b) {
  const wa = words(a);
  const wb = words(b);
  if (!wa.length || !wb.length) return 0;
  const m = new Map();
  for (const w of wa) m.set(w, (m.get(w) || 0) + 1);
  let common = 0;
  for (const w of wb) {
    const c = m.get(w);
    if (c) {
      common++;
      m.set(w, c - 1);
    }
  }
  return (2 * common) / (wa.length + wb.length);
}

/** Longest-common-subsequence edit script. Returns [{op:'same'|'del'|'add', a?, b?}]. */
export function diffSeq(a, b, eq = (x, y) => x === y) {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = eq(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (eq(a[i], b[j])) {
      ops.push({ op: 'same', a: a[i], b: b[j] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ op: 'del', a: a[i++] });
    else ops.push({ op: 'add', b: b[j++] });
  }
  while (i < n) ops.push({ op: 'del', a: a[i++] });
  while (j < m) ops.push({ op: 'add', b: b[j++] });
  return ops;
}

/** Word-level diff text: removed words as [-word-], added words as {+word+}. */
export function wordDiff(liveText, localText) {
  const ops = diffSeq(words(liveText), words(localText));
  const out = [];
  let del = [];
  let add = [];
  const flush = () => {
    if (del.length) out.push(`[-${del.join(' ')}-]`);
    if (add.length) out.push(`{+${add.join(' ')}+}`);
    del = [];
    add = [];
  };
  for (const o of ops) {
    if (o.op === 'same') {
      flush();
      out.push(o.a);
    } else if (o.op === 'del') del.push(o.a);
    else add.push(o.b);
  }
  flush();
  return out.join(' ');
}

/** True when `needle` appears in `hay` as whole words. */
export function containsPhrase(hay, needle) {
  let from = 0;
  for (;;) {
    const i = hay.indexOf(needle, from);
    if (i < 0) return false;
    const before = i === 0 ? ' ' : hay[i - 1];
    const after = i + needle.length >= hay.length ? ' ' : hay[i + needle.length];
    if (!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}]/u.test(after)) return true;
    from = i + 1;
  }
}

export function slugFor(path) {
  const p = path.replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '');
  return p ? p.replace(/[^A-Za-z0-9._-]+/g, '-') : 'home';
}
