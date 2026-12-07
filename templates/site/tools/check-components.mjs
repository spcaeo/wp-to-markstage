// TEMPLATE. ADAPT: only the SETTINGS block below (folders, theme folder, the allow-list). Everything under it is generic.
// Guards the theme contract: a restyle (phase B) swaps ONE theme file, so components must not carry design values.
// Run: node tools/check-components.mjs   (also run by `npm run check` and `npm run build`)
//
// Rule 1  colours: no hex, rgb(), hsl() in component, layout or page styles.
// Rule 2  design values: no literal font-size, line-height, font-family, font-weight, letter-spacing, border-radius,
//         box-shadow, transition/animation time or easing. They must be var(--token). See ALLOW for the few structural cases.
// Rule 3  every var(--name) used in components, layouts, pages and base.css must exist (in the theme, or be set by the
//         component itself), so a typo or a forgotten token cannot slip through.
// Rule 4  every theme file under src/styles/theme/ sets every token the components use.
//
// Rule 5  spacing: no literal px/rem in padding, margin or gap (use a --space-* step or a component token). 0, auto, %, em
//         and env() are structure.
//
// Rule 6  colours in the theme: a theme file has three layers. A raw colour (hex, rgb(), hsl() ...) may stand only in
//         a primitive (--p-*), a semantic colour name (--color-*) or a shadow (--shadow-*). Every other token, the
//         component tokens (--btn-*, --card-*, --sec-* ...), must take its colour from the semantic layer:
//         var(--color-...) or color-mix() of those. So changing "border grey" once in the theme changes every border.
//         url(...) is ignored (a picture is not a colour). Rare exceptions: SETTINGS.allowThemeColours (empty).
//
// Rule 7  duplicate tokens: the same custom property set twice in ONE block of a theme file (for example --space-24 twice
//         in :root, or once in each of two :root blocks) is an error. CSS lets the later one win without a word, so a new token that reuses an old name
//         silently moves every section that read the old one. The same name in different blocks (a media query, a
//         [data-theme] block) is fine: that is how a theme overrides itself on purpose.
//
// Markstage 0.6.0 ships `markstage check tokens` (docs/DESIGN-TOKENS.md): raw colours and sizes in components, unknown
// var(), colours in component tokens. Run it too (`npm run check:tokens`). This file stays for what it does not cover:
// font family, weight, line height, letter spacing, radius, shadow and motion literals (rule 2), every theme file
// setting every token in use (rule 4), the --space-* scale (rule 5) and duplicate tokens (rule 7).
//
// Not checked on purpose: widths, heights, positions and breakpoints (layout structure).
import fs from 'node:fs/promises';
import path from 'node:path';

// ====================================================================================================================
// SETTINGS: the only part to edit when you copy this tool into another project. Everything below the next line is generic.
// ====================================================================================================================
const SETTINGS = {
  // project root: CHECK_ROOT lets a test (test/check-components.test.mjs) point the check at a small fixture site
  root: process.env.CHECK_ROOT ? path.resolve(process.env.CHECK_ROOT) : path.resolve(new URL('..', import.meta.url).pathname),
  // folders whose styles must read tokens only (every .astro / .css file inside, <style> blocks and style="" attributes)
  componentDirs: ['src/components', 'src/layouts', 'src/pages'],
  // single files held to the same rules (the global layer)
  extraFiles: ['src/styles/base.css'],
  // folder of the theme files: the only place literals are allowed; every file in it must set every token in use
  themeDir: 'src/styles/theme',
  // file types that carry styles: 'astro' (style blocks) and 'css' (whole file). Add 'vue', 'svelte' etc. if you use them.
  fileTypes: ['astro', 'css'],
  // Rule 6: tokens whose names start with one of these may hold a literal colour (the primitive and semantic layers,
  // and shadows, which need a colour inside the shadow). Keep it as short as it is.
  literalColourPrefixes: ['--p-', '--color-', '--shadow-'],
  // Rule 6 exemptions, empty by default: [{ token: /^--brand-gradient$/, reason: 'a gradient the theme cannot name' }].
  // Each needs a reason. Prefer a new --color-* token over an entry here.
  allowThemeColours: [],
  /*
   * Allow-list for structural values that are not design. Each entry: file (substring of the path, '*' = any file),
   * prop, value (RegExp tested on the declaration value with var(...) removed), and the reason. Keep it short.
   */
  allow: [
    { file: '*', prop: 'line-height', value: /^(1|1em|0|normal|inherit)$/, reason: 'line-height 1 / 1em / normal / inherit is structure (icons, buttons, digit reels, resets), not a type scale step' },
    { file: '*', prop: 'font', value: /^inherit$/, reason: 'font: inherit resets a button or input to the surrounding text' },
    { file: '*', prop: 'font-family', value: /^(inherit)$/, reason: 'inherit passes the theme font down' },
    { file: '*', prop: 'font-weight', value: /^(inherit|normal)$/, reason: 'inherit / normal is a reset' },
    { file: '*', prop: 'letter-spacing', value: /^(0|normal|inherit)$/, reason: 'a reset' },
    { file: '*', prop: 'border-radius', value: /^(0|0 0|0 0 0 0|inherit)$/, reason: 'square corners (0) are a reset; any real radius must be a token' },
    { file: '*', prop: 'box-shadow', value: /^(none|inherit)$/, reason: 'removing a shadow' },
    { file: '*', prop: 'font-size', value: /^(0|inherit|100%)$/, reason: 'a reset' },
    { file: '*', prop: 'transition', value: /^none$/, reason: 'no transition' },
    { file: '*', prop: 'animation', value: /^none$/, reason: 'no animation' },
    { file: 'src/styles/base.css', prop: 'margin', value: /^-1px$/, reason: '.sr-only: the visually-hidden pattern (1px box pulled back by 1px), not a design spacing' },
    { file: 'src/styles/base.css', prop: 'animation-duration', value: /^0\.01ms$/, reason: 'prefers-reduced-motion: switches motion off for every element' },
    { file: 'src/styles/base.css', prop: 'transition-duration', value: /^0\.01ms$/, reason: 'prefers-reduced-motion: switches motion off for every element' },
  ],
};
// ====================================================================================================================

const ROOT = SETTINGS.root;
const DIRS = SETTINGS.componentDirs;
const EXTRA_FILES = SETTINGS.extraFiles;
const THEME_DIR = SETTINGS.themeDir;
const ALLOW = SETTINGS.allow;
const FILE_RE = new RegExp(`\\.(${SETTINGS.fileTypes.join('|')})$`);

const COLOUR_PREFIXES = SETTINGS.literalColourPrefixes;
const THEME_COLOURS = [
  ...[
    { re: /#[0-9a-fA-F]{3,8}\b(?![-\w])/g, what: 'hex colour' },
    { re: /\brgba?\(\s*\d/g, what: 'rgb() colour' },
    { re: /\bhsla?\(\s*\d/g, what: 'hsl() colour' },
  ],
  { re: /\b(?:oklch|oklab|lch|lab|hwb)\(\s*[\d.-]/g, what: 'colour function' },
];
/** remove url(...) calls (quoted or not) so the colours inside a picture or data URL are not read as colours */
const stripUrls = (v) => v.replace(/url\(\s*(?:'[^']*'|"[^"]*"|[^)]*)\s*\)/gi, ' ');

const COLOURS = [
  { re: /#[0-9a-fA-F]{3,8}\b(?![-\w])/g, what: 'hex colour' },
  { re: /\brgba?\(\s*\d/g, what: 'rgb() colour' },
  { re: /\bhsla?\(\s*\d/g, what: 'hsl() colour' },
];

const TIME = /(?<![\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/; // zero times (0s) are structure
// spacing: padding, margin, gap (and their sides) must use a spacing token; 0, auto, %, em, env() are structure
const SPACING_PROP = /^((padding|margin)(-(top|right|bottom|left|block|inline)(-(start|end))?)?|gap|row-gap|column-gap)$/;
const NONZERO_LENGTH = /(?<![\w.])-?(\d*\.?\d+)(px|rem|pt)\b/g;
const DESIGN_PROPS = new Set([
  'font-size', 'line-height', 'font-family', 'font-weight', 'letter-spacing',
  'border-radius', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius',
  'box-shadow', 'transition', 'transition-duration', 'transition-delay', 'transition-timing-function',
  'animation', 'animation-duration', 'animation-delay', 'animation-timing-function', 'font',
]);

/** remove var(...) calls (balanced, fallbacks included) so only literals are left */
function stripVars(v) {
  let out = '';
  for (let i = 0; i < v.length; ) {
    if (v.startsWith('var(', i)) {
      let depth = 0, j = i + 3;
      for (; j < v.length; j++) {
        if (v[j] === '(') depth++;
        else if (v[j] === ')' && --depth === 0) break;
      }
      out += ' ';
      i = j + 1;
    } else out += v[i++];
  }
  return out.replace(/\s*!important\s*$/, '').replace(/\s+/g, ' ').trim();
}

/** is this declaration a literal design value? returns a reason string or '' */
function literalProblem(prop, rawValue) {
  const v = stripVars(rawValue);
  if (v === '' || /^[\s,/*+-]*$/.test(v)) return ''; // all var(): fine
  if (/^(initial|unset|revert)$/i.test(v)) return '';
  let bad = '';
  switch (prop) {
    case 'font-size': bad = /\d|\b(small|medium|large|x-large|xx-large|smaller|larger)\b/.test(v) ? v : ''; break;
    case 'line-height': bad = /\d/.test(v) ? v : ''; break;
    case 'font-family': bad = v; break;
    case 'font-weight': bad = /\d|bold|lighter|bolder/.test(v) ? v : ''; break;
    case 'letter-spacing': bad = /\d/.test(v) ? v : ''; break;
    case 'font': bad = v; break;
    case 'box-shadow': bad = /\d/.test(v) ? v : ''; break;
    case 'transition': case 'animation':
      bad = TIME.test(v) || /cubic-bezier|steps\(|\bease(-in|-out|-in-out)?\b/.test(v) ? v : ''; break;
    case 'transition-duration': case 'transition-delay': case 'animation-duration': case 'animation-delay':
      bad = TIME.test(v) ? v : ''; break;
    case 'transition-timing-function': case 'animation-timing-function':
      bad = /cubic-bezier|steps\(|\bease(-in|-out|-in-out)?\b/.test(v) ? v : ''; break;
    case 'spacing': bad = [...v.matchAll(NONZERO_LENGTH)].some((m) => parseFloat(m[1]) !== 0) ? v : ''; break;
    default: // border-*-radius family
      bad = /\d/.test(v) ? v : '';
  }
  return bad;
}

function allowed(file, prop, value) {
  const v = stripVars(value);
  return ALLOW.some((a) => (a.file === '*' || file.includes(a.file)) && a.prop === prop && a.value.test(v));
}

async function* files(dir) {
  // a folder that isn't there (git keeps no empty folders) has nothing to check
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (FILE_RE.test(e.name)) yield p;
  }
}

/** the CSS text of a file: style blocks and style="" attributes of an .astro file, the whole of a .css file */
function cssOf(file, src) {
  if (file.endsWith('.css')) return src;
  return [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|style="([^"]*)"/g)].map((m) => m[1] ?? m[2]).join('\n');
}

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** @font-face blocks hold file descriptors (weight, style), not design */
const stripFontFace = (css) => css.replace(/@font-face\s*\{[^}]*\}/g, '');

const problems = [];
const sources = []; // [relative path, source text]

for (const d of DIRS) {
  for await (const f of files(path.join(ROOT, d))) sources.push([path.relative(ROOT, f), await fs.readFile(f, 'utf8')]);
}
for (const f of EXTRA_FILES) sources.push([f, await fs.readFile(path.join(ROOT, f), 'utf8')]);

// ---- rules 1 and 2: colours and literal design values
for (const [rel, src] of sources) {
  const css = stripFontFace(stripComments(cssOf(rel, src)));
  for (const { re, what } of COLOURS) {
    for (const m of css.matchAll(re)) problems.push(`${rel}: ${what} "${m[0]}" (use a colour token)`);
  }
  for (const m of css.matchAll(/(?:^|[;{}\s])([a-z-]+)\s*:\s*([^;{}]+)/g)) {
    const prop = m[1];
    const isSpacing = SPACING_PROP.test(prop);
    if (!DESIGN_PROPS.has(prop) && !isSpacing) continue;
    const value = m[2].trim();
    const bad = literalProblem(isSpacing ? 'spacing' : prop, value);
    if (bad && !allowed(rel, prop, value)) problems.push(`${rel}: ${prop}: ${value} (literal design value; move it to a token)`);
  }
}

// ---- rule 3: every var(--x) must exist
const themeFiles = [];
for await (const f of files(path.join(ROOT, THEME_DIR))) themeFiles.push([path.relative(ROOT, f), await fs.readFile(f, 'utf8')]);
const defined = (text) => new Set([...stripComments(text).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const themeDefs = themeFiles.map(([rel, text]) => [rel, defined(text)]);
const knownEverywhere = new Set(themeDefs.flatMap(([, s]) => [...s]));
// custom properties a component sets itself (style="--i: 3", style={`--x:${y}`}, '--x' in a script, a rule in a style block)
const localDefs = new Set();
for (const [, src] of sources) {
  for (const m of src.matchAll(/(--[a-z][\w-]*)\s*:/g)) localDefs.add(m[1]);
  for (const m of src.matchAll(/setProperty\(\s*['"`](--[\w-]+)/g)) localDefs.add(m[1]);
}
const used = new Map(); // token -> first file
for (const [rel, src] of sources) {
  const text = rel.endsWith('.css') ? stripComments(src) : src;
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) if (!used.has(m[1])) used.set(m[1], rel);
}
for (const [name, rel] of used) {
  if (!knownEverywhere.has(name) && !localDefs.has(name)) problems.push(`${rel}: var(${name}) is not defined in the theme (typo or missing token)`);
}

// ---- rule 4: every theme file sets every token the components use (a theme is a complete set of names)
for (const [rel, set] of themeDefs) {
  const missing = [...used.keys()].filter((n) => !set.has(n) && !localDefs.has(n));
  if (missing.length) problems.push(`${rel}: theme does not set ${missing.length} token(s) the components use: ${missing.join(', ')}`);
}

// ---- rule 6: raw colours stay in the primitive and semantic layers of the theme
for (const [rel, text] of themeFiles) {
  const css = stripUrls(stripComments(text));
  for (const m of css.matchAll(/(?:^|[;{}\s])(--[\w-]+)\s*:\s*([^;{}]+)/g)) {
    const [, token, value] = m;
    if (COLOUR_PREFIXES.some((p) => token.startsWith(p))) continue;
    if (SETTINGS.allowThemeColours.some((a) => a.token.test(token))) continue;
    const found = THEME_COLOURS.find(({ re }) => value.match(re));
    if (found) {
      problems.push(`${rel}: ${token}: ${value.trim()} (${found.what} in a component token; name the colour in the semantic layer, --color-*, then use var(--color-...) or color-mix() of those)`);
    }
  }
}

// ---- rule 7: a custom property is set once per block of a theme file
/** blank out matches but keep every newline, so a position still gives the right line number */
const blank = (text, re) => text.replace(re, (m) => m.replace(/[^\n]/g, ' '));
for (const [rel, text] of themeFiles) {
  const css = blank(blank(text, /\/\*[\s\S]*?\*\//g), /url\(\s*(?:'[^']*'|"[^"]*"|[^)]*)\s*\)/gi);
  const stack = []; // one entry per open block: its selector text
  const seen = new Map(); // "outer > inner" selector path -> (custom property -> line): two blocks with one selector are one block
  let buf = '', parens = 0, line = 1;
  const declaration = () => {
    const m = buf.match(/^\s*(--[\w-]+)\s*:/);
    if (m && stack.length) {
      const where = stack.join(' > ');
      if (!seen.has(where)) seen.set(where, new Map());
      const props = seen.get(where);
      const at = line - (buf.slice(m[0].length).match(/\n/g)?.length ?? 0);
      if (props.has(m[1])) {
        problems.push(`${rel}:${at}: ${m[1]} is set twice in ${where} (first on line ${props.get(m[1])}); the later value silently wins. Use a new name for the new token`);
      } else props.set(m[1], at);
    }
    buf = '';
  };
  for (const ch of css) {
    if (ch === '(') parens++;
    else if (ch === ')') parens = Math.max(0, parens - 1);
    if (ch === '{' && !parens) { stack.push(buf.replace(/\s+/g, ' ').trim() || '(block)'); buf = ''; }
    else if (ch === '}' && !parens) { declaration(); stack.pop(); }
    else if (ch === ';' && !parens) declaration();
    else buf += ch;
    if (ch === '\n') line++;
  }
}

if (problems.length) {
  console.error(`Components must use theme tokens (${THEME_DIR}/*.css). ${problems.length} problem(s):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`check-components: no literal colours (in components or component tokens) or design values; no token set twice in one block; all ${used.size} tokens in use exist in the theme`);
