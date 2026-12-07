// Proves that the whole look comes from ONE theme file. Run: npm run test:theme
// TEMPLATE. ADAPT: only the SETTINGS block below (theme file name, pages, the CSS selectors of your header, footer,
// popups and sections, and the alt rules if your token names differ). Everything under it is generic.
//
// What it does
//  1. Checks that test/fixtures/theme-alt.css (a deliberately different, throw-away theme) sets every token the real
//     theme sets. Stale? run: node tools/theme-swap-test.mjs --update-fixture
//  2. Copies the site to a temp folder (the real src/ and dist/ are never touched, the dev server never sees the alt
//     theme) and builds it twice there: once with the real theme, once with src/styles/index.css pointing at the alt theme.
//  3. Opens both builds in one headless browser (pages /, /site-settings/, /404.html at 1440 and 390 wide) and compares
//     computed styles region by region: header, every section type, footer, popups (the regions in SETTINGS).
//     For each region and each look category (font, size, colour, radius, shadow, spacing, motion...) in which the real
//     theme gives a value, the alt theme must change at least one element. A region that does not move means a
//     component carries a hard-coded design value.
//  4. Today's look unchanged: if a baseline exists (test/fixtures/theme-baseline.json), the build with the real theme
//     must give exactly the same computed styles as the baseline. Save it once, BEFORE you move literal values into
//     tokens:  node tools/theme-swap-test.mjs --save-baseline   and keep it until the move is finished and checked.
//  5. Deletes the temp folder and confirms src/styles/index.css is byte for byte what it was.
//
// Needs: the dependencies installed (astro, playwright with chromium). No network (outside requests are blocked).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

// ====================================================================================================================
// SETTINGS: the only part to edit when you copy this tool into another project. Everything below the next line is generic.
// ====================================================================================================================
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const SETTINGS = {
  // the real theme: a CSS file with one :root { --token: value; } block
  themeFile: 'src/styles/theme/example.css', // ADAPT: your theme file
  // the throw-away alt theme this tool writes (--update-fixture) and builds with; never imported by the real site
  fixtureFile: 'test/fixtures/theme-alt.css',
  // computed styles of the real theme's build, saved with --save-baseline; when present, they must not change
  baselineFile: 'test/fixtures/theme-baseline.json',
  // the stylesheet that imports the active theme with one line  @import './theme/<name>.css';  (swapped in the temp copy only)
  indexCss: 'src/styles/index.css',
  themeImport: /(@import\s+['"]\.\/theme\/)[\w-]+(\.css['"])/, // $1 and $2 are kept, the name between them is replaced
  altThemeName: 'theme-alt',                                    // the fixture is copied to <themeDir>/theme-alt.css in the temp copy
  themeDir: 'src/styles/theme',

  // pages to compare (built output paths served as they are) and viewport widths
  // ADAPT: pick pages that together show every section type, the header, the footer and every popup
  // (the site settings page draws the popups open)
  pages: ['/', '/site-settings/', '/404.html'],
  widths: [1440, 390],

  // how to build into a given folder: [command, ...args]; the out dir is appended as outDirFlag + dir. Run inside the temp copy.
  buildCommand: (root) => [process.execPath, path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build'],
  outDirFlag: '--outDir',
  // what the temp copy needs: folders/files copied, and folders linked from the real tree (large or read-only)
  copyEntries: ['src', 'package.json', 'astro.config.mjs', 'markstage.config.mjs', 'markstage.pin', 'tsconfig.json'],
  linkEntries: ['node_modules', 'public'],
  builtCssDir: '_astro', // where the build puts its CSS (checked to be non-empty)

  // Regions to compare: every element under the root(s) of a selector. outermost: ignore matches nested in another match.
  // ADAPT: the selectors of your own header, footer, popups and other site-wide parts.
  regions: [
    { name: 'header', selector: 'body > header' },
    { name: 'not-found', selector: '.not-found' },
    { name: 'footer', selector: 'body > footer' },
    { name: 'popup', selector: 'dialog', outermost: true },
  ],
  // Section types: each match becomes a region "section:<first class that is not in ignoreClasses>". Tried after `regions`.
  sections: { selector: 'main > section, main > div > section', ignoreClasses: /^(sec|sec--\w+|wrap)$/ }, // ADAPT: your shared band classes
  // folder with one sub folder per section type (names starting with _ are shared code): used to warn when a type is on no tested page
  sectionTypesDir: 'src/components/sections',
  // regions that must exist on at least one tested page
  requiredRegions: ['header', 'footer', 'popup', 'not-found'], // ADAPT
  // addresses the browser may load; everything else (web fonts, analytics) is blocked so the run is offline and repeatable
  localOrigin: 'http://127.0.0.1',

  /*
   * How each token of the real theme is changed in the alt theme. First matching rule wins; a value made only of var()
   * is always kept (it follows the token it points at). Rules match on the TOKEN NAME, so adapt them to your naming.
   * Anything no rule matches gets the generic treatment below: colours hue-rotated, lengths x1.15, times x2.
   */
  altRules: [
    { name: /^--font-heading$/, value: () => "'Courier New', Courier, monospace" },
    { name: /^--font-body$/, value: () => "'Trebuchet MS', Verdana, sans-serif" },
    { name: /^--fw-/, value: (v) => ({ 300: '200', 400: '300', 500: '600', 600: '700', 700: '800' }[v] ?? v) },
    { name: /radius/, value: (v) => (/^[\d.]+(px|%)$/.test(v) ? '3px' : v) },
    { name: /(^--ease|-ease(-\w+)?$)/, value: (v) => (/cubic-bezier/.test(v) ? 'cubic-bezier(0.9, 0, 0.1, 1)' : v === 'ease' ? 'linear' : 'ease-in') },
    { name: /tracking/, value: () => '0.03em' },
    { name: /(^--lh-|-lh(-\w+)?$)/, value: (v) => (/^[\d.]+$/.test(v) ? String(Math.round(parseFloat(v) * 1.1 * 100) / 100) : null) },
    { name: /-ratio(-\w+)?$/, value: () => '4 / 3' },
    { name: /^--band-gap$/, value: () => '2rem' },
  ],
  colourHueShift: 150, // degrees
  lengthScale: 1.15,   // px lengths of 3px and more (hairlines stay)
  timeScale: 2,        // seconds and milliseconds
};
// ====================================================================================================================

const THEME_REL = SETTINGS.themeFile;
const FIXTURE = path.join(ROOT, SETTINGS.fixtureFile);
const INDEX_CSS = path.join(ROOT, SETTINGS.indexCss);
const PAGES = SETTINGS.pages;
const WIDTHS = SETTINGS.widths;

// ---------------------------------------------------------------------------------------------------------------
// the alt theme: every value of the real theme, changed on purpose
// ---------------------------------------------------------------------------------------------------------------

/** the custom properties set in the :root block of a theme file, in order: [[name, value, comment]] */
function readTokens(css) {
  const root = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
  const out = [];
  for (const line of root.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+)\s*:\s*(.+?);\s*(?:\/\*.*\*\/)?\s*$/);
    if (m) out.push([m[1], m[2].trim()]);
  }
  return out;
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (s === 0) return [l, l, l].map((v) => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map((v) => Math.round(v * 255));
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
/** rotate the hue, add colour to greys, pull pure white and black off the extremes (so white and black change too) */
function shiftColour(r, g, b) {
  let [h, s, l] = rgbToHsl(r, g, b);
  h += SETTINGS.colourHueShift; s = Math.max(s, 0.35);
  if (l > 0.97) l = 0.93; else if (l < 0.03) l = 0.1;
  return hslToRgb(h, s, l);
}
function shiftColours(v) {
  v = v.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (_, hex) => {
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
    const [r, g, b] = shiftColour(...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)));
    const alpha = hex.length === 8 ? hex.slice(6) : '';
    return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('') + alpha;
  });
  return v.replace(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[/,]\s*([\d.]+%?))?\s*\)/g, (_, r, g, b, a) => {
    const [r2, g2, b2] = shiftColour(+r, +g, +b);
    return `rgb(${r2} ${g2} ${b2}${a ? ' / ' + a : ''})`;
  });
}
const round = (n) => String(Math.round(n * 100) / 100);

/** the alt value for one token. A value made only of var() stays: it follows the token it points at. */
export function altValue(name, value) {
  if (/^var\(--[\w-]+\)$/.test(value)) return value;
  for (const rule of SETTINGS.altRules) {
    if (!rule.name.test(name)) continue;
    const out = rule.value(value, name);
    if (out != null) return out; // a rule may return null to pass
  }
  let v = shiftColours(value);
  v = v.replace(/(?<![\w.#-])(\d*\.?\d+)px\b/g, (m, n) => (parseFloat(n) >= 3 ? round(parseFloat(n) * SETTINGS.lengthScale) + 'px' : m)); // lengths, 1-2px hairlines stay
  v = v.replace(/(?<![\w.#-])(\d*\.?\d+)(m?s)\b/g, (m, n, u) => (parseFloat(n) > 0 ? round(parseFloat(n) * SETTINGS.timeScale) + u : m)); // times: slower
  return v;
}

function fixtureText(tokens) {
  const lines = tokens.map(([n, v]) => `  ${n}: ${altValue(n, v)};`);
  return `/*
 * Test fixture, not a real theme. A deliberately different set of values for EVERY token in ${THEME_REL}:
 * other fonts and weights, hue-rotated colours, squarer corners, bigger sizes and spacing, slower motion.
 * tools/theme-swap-test.mjs builds the site with this file in place of the real theme (in a temp copy) and checks that
 * the page regions change. Never import this file in the real site.
 * Regenerate after tokens are added to the real theme:  node tools/theme-swap-test.mjs --update-fixture
 */

:root {
${lines.join('\n')}
}
`;
}

const realCss = fs.readFileSync(path.join(ROOT, THEME_REL), 'utf8');
const realTokens = readTokens(realCss);

if (process.argv.includes('--update-fixture')) {
  fs.mkdirSync(path.dirname(FIXTURE), { recursive: true });
  fs.writeFileSync(FIXTURE, fixtureText(realTokens));
  console.log(`wrote ${path.relative(ROOT, FIXTURE)} (${realTokens.length} tokens)`);
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------------------------
// 1. the fixture covers every token
// ---------------------------------------------------------------------------------------------------------------
const failures = [];
if (!fs.existsSync(FIXTURE)) {
  console.error(`${path.relative(ROOT, FIXTURE)} is missing. Create it: node tools/theme-swap-test.mjs --update-fixture`);
  process.exit(1);
}
const altCss = fs.readFileSync(FIXTURE, 'utf8');
const altNames = new Set(readTokens(altCss).map(([n]) => n));
const missing = realTokens.map(([n]) => n).filter((n) => !altNames.has(n));
if (missing.length) {
  console.error(`The alt theme fixture lacks ${missing.length} token(s) the real theme sets: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? ', ...' : ''}\nRun: node tools/theme-swap-test.mjs --update-fixture`);
  process.exit(1);
}

// ---------------------------------------------------------------------------------------------------------------
// 2. build twice in a temp copy
// ---------------------------------------------------------------------------------------------------------------
const indexBefore = crypto.createHash('sha1').update(fs.readFileSync(INDEX_CSS)).digest('hex');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-swap-'));
let browser;
const servers = [];

function build(outDir) {
  const [cmd, ...args] = SETTINGS.buildCommand(ROOT);
  execFileSync(cmd, [...args, SETTINGS.outDirFlag, outDir], { cwd: tmp, stdio: 'pipe', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
}

function serve(dir) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(dir, p);
    if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => { servers.push(server); resolve(server.address().port); }));
}

// What to read from every element. Each category says which properties it covers and when the real theme "gives a value".
const CATEGORIES = {
  'font-family': { props: ['font-family'], used: () => true },
  'font-size': { props: ['font-size'], used: () => true },
  'line-height': { props: ['line-height'], used: (v) => v !== 'normal' },
  'font-weight': { props: ['font-weight'], used: () => true },
  'letter-spacing': { props: ['letter-spacing'], used: (v) => v !== 'normal' && v !== '0px' },
  colour: { props: ['color'], used: () => true },
  background: { props: ['background-color', 'background-image'], used: (v) => v !== 'rgba(0, 0, 0, 0)' && v !== 'none' },
  radius: { props: ['border-top-left-radius', 'border-bottom-right-radius'], used: (v) => v !== '0px' },
  shadow: { props: ['box-shadow'], used: (v) => v !== 'none' },
  spacing: { props: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap'], used: (v) => v !== '0px' && v !== 'normal' },
  motion: { props: ['transition-duration', 'animation-duration'], used: (v) => v !== '0s' && v !== 'auto' && v !== 'none' },
};
const ALL_PROPS = [...new Set(Object.values(CATEGORIES).flatMap((c) => c.props))];

/** runs in the page: every element under a region, with the properties above; regions are named by their root */
function collect({ props, regions: defs, sections }) {
  const regions = {};
  const roots = [];
  for (const d of defs) {
    document.querySelectorAll(d.selector).forEach((el) => {
      if (d.outermost && el.parentElement.closest(d.selector)) return;
      roots.push([d.name, el]);
    });
  }
  const ignore = new RegExp(sections.ignore);
  document.querySelectorAll(sections.selector).forEach((el, i) => {
    const cls = [...el.classList].filter((c) => !ignore.test(c));
    roots.push(['section:' + (cls[0] || 'section' + i), el]);
  });
  const seen = new Set();
  for (const [name, root] of roots) {
    if (seen.has(root)) continue; // the first region that claims an element keeps it
    seen.add(root);
    const list = (regions[name] ||= []);
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (['SCRIPT', 'STYLE', 'PATH', 'USE', 'DEFS'].includes(el.tagName.toUpperCase())) continue;
      const cs = getComputedStyle(el);
      list.push(props.map((p) => cs.getPropertyValue(p)));
    }
  }
  return regions;
}

async function snapshot(browserCtxFactory, base) {
  const out = {};
  for (const width of WIDTHS) {
    const ctx = await browserCtxFactory(width);
    for (const page_ of PAGES) {
      const page = await ctx.newPage();
      await page.route('**/*', (route) => (route.request().url().startsWith(SETTINGS.localOrigin) ? route.continue() : route.abort()));
      await page.goto(base + page_, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      out[`${width}${page_}`] = await page.evaluate(collect, { props: ALL_PROPS, regions: SETTINGS.regions, sections: { selector: SETTINGS.sections.selector, ignore: SETTINGS.sections.ignoreClasses.source } });
      await page.close();
    }
    await ctx.close();
  }
  return out;
}

try {
  // temp copy: sources and config, with node_modules and public linked (nothing in the real tree is changed)
  for (const f of SETTINGS.copyEntries) {
    if (fs.existsSync(path.join(ROOT, f))) fs.cpSync(path.join(ROOT, f), path.join(tmp, f), { recursive: true });
  }
  for (const f of SETTINGS.linkEntries) fs.symlinkSync(path.join(ROOT, f), path.join(tmp, f));

  console.log('theme-swap: building with the real theme ...');
  build('dist-real');
  const idx = path.join(tmp, SETTINGS.indexCss);
  const idxText = fs.readFileSync(idx, 'utf8');
  if (!SETTINGS.themeImport.test(idxText)) throw new Error(`${SETTINGS.indexCss} must import the theme with one line the themeImport setting matches`);
  fs.copyFileSync(FIXTURE, path.join(tmp, SETTINGS.themeDir, SETTINGS.altThemeName + '.css'));
  fs.writeFileSync(idx, idxText.replace(SETTINGS.themeImport, `$1${SETTINGS.altThemeName}$2`));
  console.log('theme-swap: building with the alt theme ...');
  build('dist-alt');
  if (!fs.readdirSync(path.join(tmp, 'dist-alt', SETTINGS.builtCssDir)).some((f) => f.endsWith('.css'))) throw new Error('the alt build has no CSS');

  const require = createRequire(path.join(ROOT, 'package.json'));
  const { chromium } = require('playwright');
  browser = await chromium.launch();
  const mk = (w) => browser.newContext({ viewport: { width: w, height: 900 } });
  const [portA, portB] = [await serve(path.join(tmp, 'dist-real')), await serve(path.join(tmp, 'dist-alt'))];
  const real = await snapshot(mk, `http://127.0.0.1:${portA}`);
  const alt = await snapshot(mk, `http://127.0.0.1:${portB}`);

  // today's look unchanged: the real theme's build must match the saved baseline, element by element
  const baselinePath = path.join(ROOT, SETTINGS.baselineFile);
  if (process.argv.includes('--save-baseline')) {
    fs.mkdirSync(path.dirname(baselinePath), { recursive: true });
    fs.writeFileSync(baselinePath, JSON.stringify({ props: ALL_PROPS, pages: real }));
    console.log(`theme-swap: saved the baseline of today's look to ${SETTINGS.baselineFile}`);
  } else if (fs.existsSync(baselinePath)) {
    const base = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
    if (base.props.join('|') !== ALL_PROPS.join('|')) failures.push(`${SETTINGS.baselineFile} was saved by another version of this tool; save it again`);
    else {
      let same = 0;
      for (const [key, regions] of Object.entries(base.pages)) {
        for (const [region, elsBase] of Object.entries(regions)) {
          const elsNow = real[key]?.[region];
          if (!elsNow || elsNow.length !== elsBase.length) { failures.push(`${key} ${region}: the page structure differs from the baseline (${elsBase.length} vs ${elsNow?.length ?? 0} elements)`); continue; }
          const diffs = [];
          elsBase.forEach((vals, i) => vals.forEach((v, j) => { if (elsNow[i][j] !== v) diffs.push(`element ${i} ${ALL_PROPS[j]}: ${v} -> ${elsNow[i][j]}`); }));
          if (diffs.length) failures.push(`${key} ${region}: today's look changed in ${diffs.length} value(s), first: ${diffs[0]}`);
          else same++;
        }
      }
      console.log(`theme-swap: today's look compared with the baseline, ${same} region(s) unchanged`);
    }
  }

  // ------------------------------------------------------------------------------------------------------------
  // 3. compare, region by region
  // ------------------------------------------------------------------------------------------------------------
  const rows = []; // per region: category -> [changed, used]
  const regionNames = new Set();
  const stats = {};
  for (const key of Object.keys(real)) {
    for (const [region, elsA] of Object.entries(real[key])) {
      const elsB = alt[key]?.[region];
      regionNames.add(region);
      if (!elsB || elsB.length !== elsA.length) { failures.push(`${key} ${region}: the alt build has a different page structure (${elsA.length} vs ${elsB?.length ?? 0} elements)`); continue; }
      const st = (stats[region] ||= {});
      for (const [cat, def] of Object.entries(CATEGORIES)) {
        const idxs = def.props.map((p) => ALL_PROPS.indexOf(p));
        const c = (st[cat] ||= { used: 0, changed: 0 });
        for (let i = 0; i < elsA.length; i++) {
          const a = idxs.map((j) => elsA[i][j]), b = idxs.map((j) => elsB[i][j]);
          if (!a.some((v) => def.used(v))) continue;
          c.used++;
          if (a.join('|') !== b.join('|')) c.changed++;
        }
      }
    }
  }
  const cats = Object.keys(CATEGORIES);
  console.log('\nregion'.padEnd(26) + cats.map((c) => c.slice(0, 11).padStart(12)).join(''));
  for (const [region, st] of Object.entries(stats).sort()) {
    console.log(region.padEnd(25) + cats.map((c) => `${st[c].changed}/${st[c].used}`.padStart(12)).join(''));
    for (const c of cats) if (st[c].used > 0 && st[c].changed === 0) failures.push(`${region}: nothing changed in "${c}" although ${st[c].used} element(s) set it (a hard-coded value in the component?)`);
  }
  console.log('(changed / elements that set it, summed over pages and widths)\n');

  for (const must of SETTINGS.requiredRegions) if (!regionNames.has(must)) failures.push(`region "${must}" was not found on any page`);
  const sectionTypes = fs.readdirSync(path.join(ROOT, SETTINGS.sectionTypesDir), { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('_')).length;
  const sectionsSeen = [...regionNames].filter((r) => r.startsWith('section:')).length;
  if (sectionsSeen < sectionTypes) failures.push(`only ${sectionsSeen} section regions found on the pages but ${sectionTypes} section types exist (a type is not on any tested page, or a root class changed)`);
  console.log(`theme-swap: ${regionNames.size} regions compared (${sectionsSeen} section types of ${sectionTypes})`);
} catch (e) {
  failures.push('theme-swap crashed: ' + (e.stderr ? e.stderr.toString().slice(-1500) : e.stack || e));
} finally {
  try { await browser?.close(); } catch {}
  for (const s of servers) s.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

const indexAfter = crypto.createHash('sha1').update(fs.readFileSync(INDEX_CSS)).digest('hex');
if (indexAfter !== indexBefore) failures.push(`${SETTINGS.indexCss} changed during the test (the alt theme must never be switched on in the real tree)`);
if (fs.readFileSync(INDEX_CSS, 'utf8').includes(SETTINGS.altThemeName)) failures.push(`${SETTINGS.indexCss} refers to the alt theme`);

if (failures.length) {
  console.error(`theme-swap FAILED, ${failures.length} problem(s):\n  ` + failures.join('\n  '));
  process.exit(1);
}
console.log('theme-swap OK: changing the one theme file changes every region (header, every section type, footer, popups); the real theme is untouched');
