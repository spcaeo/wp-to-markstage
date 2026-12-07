// Fails when a component, layout or page writes its own colour instead of reading a token from the theme file
// (src/styles/theme/*.css). A new look (phase B) depends on this: every colour must live in the theme.
// Runs inside `npm run build`, so it cannot be skipped. Run alone: node tools/check-components.mjs
// ADAPT: DIRS if your components live elsewhere. Add more patterns (fixed radius, shadow) if you want them caught too.
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const DIRS = ['src/components', 'src/layouts', 'src/pages'];
const BAD = [
  { re: /#[0-9a-fA-F]{3,8}\b(?![-\w])/g, what: 'hex colour' },
  { re: /\brgba?\(\s*\d/g, what: 'rgb() colour' },
  { re: /\bhsla?\(\s*\d/g, what: 'hsl() colour' },
];

async function* files(dir) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(astro|css)$/.test(e.name)) yield p;
  }
}

const problems = [];
for (const d of DIRS) {
  for await (const f of files(path.join(ROOT, d))) {
    const src = await fs.readFile(f, 'utf8');
    // only style blocks and style attributes are checked; SVG paths and ids in markup are fine
    const styles = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|style="([^"]*)"/g)].map((m) => m[1] ?? m[2]);
    const css = f.endsWith('.css') ? src : styles.join('\n');
    for (const { re, what } of BAD) {
      for (const m of css.matchAll(re)) problems.push(`${path.relative(ROOT, f)}: ${what} "${m[0]}"`);
    }
  }
}
if (problems.length) {
  console.error(`Components must use theme tokens (src/styles/theme/). ${problems.length} problem(s):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('check-components: every colour comes from the theme');
