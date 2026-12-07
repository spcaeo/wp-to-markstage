// TEMPLATE. Looks for tracking in built pages (a folder) or in one live page (an address).
//   node tools/check-tracking.mjs dist --expect none                    a default build must hold no tracking
//   node tools/check-tracking.mjs https://www.example.com/ --expect present   the live page must hold it
// Exit 0 when the result is what you expected, 1 when not, 2 for a wrong command.
// ADAPT: SIGNS, the text each tool leaves in a page. Add the tools your site uses (look audit, step 03).
import fs from 'node:fs/promises';
import path from 'node:path';

const SIGNS = [
  { tool: 'Tag Manager', re: /googletagmanager\.com\/(?:gtm|gtag)|\bGTM[-][A-Z0-9]{4,}\b/ },
  { tool: 'Google Analytics', re: /google-analytics\.com|\bgtag\(\s*['"]config['"]|\bG-[A-Z0-9]{8,}\b/ },
  { tool: 'Meta Pixel', re: /connect\.facebook\.net|\bfbq\(\s*['"]init['"]/ },
  { tool: 'Hotjar', re: /static\.hotjar\.com|\bhj\(\s*['"]init['"]/ },
  { tool: 'Microsoft Clarity', re: /clarity\.ms/ },
  { tool: 'Plausible', re: /plausible\.io\/js/ },
  { tool: 'LinkedIn Insight', re: /snap\.licdn\.com/ },
];

/** the tools whose sign is in this text */
export const toolsIn = (html) => SIGNS.filter((s) => s.re.test(html)).map((s) => s.tool);

async function* htmlFiles(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

/** { tools: Map(tool -> pages that hold it), pages: number } for a folder or an address */
export async function scan(target) {
  const found = new Map();
  let pages = 0;
  const add = (tools, where) => { for (const t of tools) found.set(t, [...(found.get(t) ?? []), where]); };
  if (/^https?:\/\//.test(target)) {
    const res = await fetch(target, { headers: { 'user-agent': 'check-tracking' } });
    if (!res.ok) throw new Error(`${target} answered ${res.status}`);
    pages = 1;
    add(toolsIn(await res.text()), target);
  } else {
    for await (const f of htmlFiles(path.resolve(target))) {
      pages++;
      add(toolsIn(await fs.readFile(f, 'utf8')), path.relative(target, f));
    }
  }
  return { tools: found, pages };
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith('--'));
  const expect = args[args.indexOf('--expect') + 1];
  if (!target || !['none', 'present'].includes(expect)) {
    console.error('usage: node tools/check-tracking.mjs <folder or address> --expect none|present');
    process.exit(2);
  }
  const { tools, pages } = await scan(target);
  if (!pages) { console.error(`check-tracking: no pages found in ${target}`); process.exit(1); }
  const list = [...tools].map(([t, where]) => `${t} (${where.length} of ${pages} page(s), e.g. ${where[0]})`);
  if (expect === 'none' && tools.size) {
    console.error(`check-tracking: this build has tracking, and a local build must not:\n  ${list.join('\n  ')}\nSITE_ENV must be "production" only on the real deploy (tools/tracking-switch.mjs).`);
    process.exit(1);
  }
  if (expect === 'present' && !tools.size) {
    console.error(`check-tracking: no tracking found in ${target}. On the live site this means the production switch is not set (SITE_ENV=production in the server's build environment), or no ID is set in Site settings > Tracking.`);
    process.exit(1);
  }
  console.log(`check-tracking: ${expect === 'none' ? `no tracking in ${pages} page(s)` : `tracking present: ${[...tools.keys()].join(', ')}`}`);
}
