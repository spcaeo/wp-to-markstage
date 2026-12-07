#!/usr/bin/env node
// Compare a converted page with the live page.   Usage: npm run qa -- <path> [<path> ...] [flags]
// See --help. Exit code: 0 pass (or pass with warnings), 1 something is missing or different, 2 could not run.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';
import { defaults } from './config.mjs';
import { launch, openPage, sleep } from './lib/browser.mjs';
import { extractPage, measureBands } from './lib/extract.mjs';
import { hostSet, slugFor } from './lib/normalize.mjs';
import { checkContent, checkHeadings, checkLinks, checkImages, checkSeo, checkChrome, checkLayout } from './lib/checks.mjs';
import { renderPage, renderChrome, overall } from './lib/report.mjs';
import { checkA11y, checkConsole, checkBrokenLinks, checkEditor } from './lib/checks2.mjs';
import { startPreview } from './lib/preview.mjs';
import { checkHreflang, marketOf } from './lib/hreflang.mjs';

const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

const HELP = `QA: compare a page on the new site with the live page.

  npm run qa -- /                 one page (home)
  npm run qa -- /about /contact   several pages, one after another

Flags
  --live <origin>        live site            (default ${defaults.liveOrigin})
  --local <origin>       new site             (default ${defaults.localOrigin})
  --main <selector>      main content         (default ${defaults.mainSelectors.join(', ')})
  --bands <selector>     top-level bands      (default: automatic)
  --header <selector>    header               (default ${defaults.headerSelector})
  --footer <selector>    footer               (default ${defaults.footerSelector})
  --faq <selector>       one match per FAQ question
  --exclude <selector>   ignore these elements in main
  --tolerance <px>       layout flag size     (default ${defaults.layoutTolerancePx})
  --out <folder>         report folder        (default ${defaults.outDir})
  --markets <list>       markets as code:folder pairs, e.g. en-US:,en-CA:/en-ca (default: from config)
  --x-default <code>     the market x-default points at
  --config <file.json>   settings file, same names as tools/qa/config.mjs
  --no-chrome            skip header/footer/menus
  --no-layout            skip the layout check
  --no-a11y              skip the accessibility scan
  --no-links             skip the broken link and image requests
  --built                check the built site (npm run preview, started and stopped for you)
                         instead of the dev server
  --strict               warnings also fail the run
  --quiet                less output
`;

function parseArgs(argv) {
  const cfg = structuredClone(defaults);
  const paths = [];
  const flags = { chrome: true, layout: true, a11y: true, links: true, built: false, strict: false, quiet: false };
  const take = (i) => {
    if (i + 1 >= argv.length) throw new Error(`${argv[i]} needs a value`);
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(HELP); process.exit(0); }
    else if (a === '--live') cfg.liveOrigin = take(i++);
    else if (a === '--local') cfg.localOrigin = take(i++);
    else if (a === '--main') cfg.mainSelectors = [take(i++)];
    else if (a === '--bands') cfg.bandSelector = take(i++);
    else if (a === '--header') cfg.headerSelector = take(i++);
    else if (a === '--footer') cfg.footerSelector = take(i++);
    else if (a === '--faq') cfg.faqSelector = take(i++);
    else if (a === '--exclude') cfg.excludeSelector = take(i++);
    else if (a === '--tolerance') cfg.layoutTolerancePx = Number(take(i++));
    else if (a === '--out') cfg.outDir = take(i++);
    else if (a === '--markets') cfg.markets = take(i++).split(',').filter(Boolean).map((x) => { const [code, ...r] = x.split(':'); return { code, prefix: r.join(':') }; });
    else if (a === '--x-default') cfg.xDefault = take(i++);
    else if (a === '--config') Object.assign(cfg, JSON.parse(readFileSync(take(i++), 'utf8')));
    else if (a === '--no-chrome') flags.chrome = false;
    else if (a === '--no-layout') flags.layout = false;
    else if (a === '--no-a11y') flags.a11y = false;
    else if (a === '--no-links') flags.links = false;
    else if (a === '--built') flags.built = true;
    else if (a === '--strict') flags.strict = true;
    else if (a === '--quiet') flags.quiet = true;
    else if (a.startsWith('--')) throw new Error(`Unknown flag ${a} (try --help)`);
    else paths.push(a.startsWith('/') ? a : `/${a}`);
  }
  if (flags.built) cfg.localOrigin = cfg.builtOrigin;
  if (!cfg.localOrigin) throw new Error('No local address. Put the dev port in package.json (node tools/pick-port.mjs --port <N> --write package.json) or pass --local <address>.');
  cfg.liveOrigin = cfg.liveOrigin.replace(/\/+$/, '');
  cfg.localOrigin = cfg.localOrigin.replace(/\/+$/, '');
  return { cfg, paths: paths.length ? paths : ['/'], flags };
}

async function collect(browser, origin, path, cfg, log, { extract, polite, layout, a11y, watch }) {
  const url = origin + path;
  const out = { url, layout: {}, facts: null, axe: {} };
  const selOpts = { mainSelectors: cfg.mainSelectors, bandSelector: cfg.bandSelector, minBandHeight: cfg.minBandHeight };
  for (const vp of cfg.viewports) {
    const isFirst = vp === cfg.viewports[0];
    if (!isFirst && !layout) continue;
    if (polite && !isFirst) await sleep(cfg.politeDelayMs);
    const { ctx, page } = await openPage(browser, url, vp, cfg, log, watch);
    try {
      if (isFirst && extract) {
        out.facts = await page.evaluate(extractPage, {
          mainSelectors: cfg.mainSelectors, headerSelector: cfg.headerSelector, footerSelector: cfg.footerSelector,
          faqSelector: cfg.faqSelector, excludeSelector: cfg.excludeSelector, editorFieldAttr: cfg.editorFieldAttr, iconSelectors: cfg.iconSelectors, toggleSelector: cfg.toggleSelector, iconSrcAttrs: cfg.iconSrcAttrs,
        });
      }
      if (layout) out.layout[vp.name] = await page.evaluate(measureBands, selOpts);
      if (a11y) {
        try {
          // A popup that opened while scrolling would make axe skip the page behind it: close any open dialog first.
          await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => { try { d.close(); } catch { /* ignore */ } }));
          await page.addScriptTag({ path: AXE_PATH });
          out.axe[vp.name] = await page.evaluate(async (exclude) => {
            // eslint-disable-next-line no-undef
            const r = await axe.run({ exclude: exclude.map((x) => [x]) }, { resultTypes: ['violations'] });
            return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, nodes: v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 300) })) }));
          }, cfg.axeExclude);
        } catch (e) {
          out.axeError = String(e.message).split('\n')[0];
        }
      }
    } finally {
      await ctx.close();
    }
  }
  return out;
}

async function main() {
  const { cfg, paths, flags } = parseArgs(process.argv.slice(2));
  const log = flags.quiet ? () => {} : (m) => console.log(m);
  const hosts = hostSet(cfg);
  const outDir = resolve(cfg.outDir);
  mkdirSync(outDir, { recursive: true });
  let worst = 'pass';
  const summary = [];
  let preview = null;
  let browser = null;
  const reqCtx = [];
  try {
    if (flags.built) preview = await startPreview(cfg, log);
    browser = await launch();
    const newReqCtx = async () => {
      const c = await browser.newContext({ userAgent: cfg.userAgent, locale: 'en-US' });
      reqCtx.push(c);
      return c;
    };
    let chromeDone = !flags.chrome;
    let chromeNote = null;
    // plain HTML of a page on the new site, for the hreflang check (no browser needed for head tags)
    const fetchHtml = async (p) => {
      try {
        const r = await fetch(cfg.localOrigin + p, { redirect: 'manual', headers: { 'user-agent': cfg.userAgent }, signal: AbortSignal.timeout(cfg.navTimeoutMs) });
        return { status: r.status, html: r.status === 200 ? await r.text() : '' };
      } catch (e) { return { status: 0, html: '', error: String(e.message) }; }
    };
    const marketsOn = (cfg.markets || []).length > 1;
    for (const path of paths) {
      log(`\nChecking ${path}`);
      if (marketsOn && marketOf(cfg.markets, path).prefix) {
        // a copy for another market: the live site has no such page, so only markets and hreflang are checked
        const c = await checkHreflang({ path, cfg, fetchHtml });
        const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
        const slug = slugFor(path);
        const rp = renderPage({ path, liveUrl: '(none: this is a copy for another market; only markets and hreflang are checked)', localUrl: cfg.localOrigin + path, checks: [c], chromeNote: null, strict: flags.strict, generatedAt });
        writeFileSync(join(outDir, `${slug}.md`), rp.md);
        writeFileSync(join(outDir, `${slug}.json`), JSON.stringify({ path, localUrl: cfg.localOrigin + path, generatedAt, result: rp.result, checks: [c] }, null, 2));
        if (rp.result === 'fail') worst = 'fail'; else if (rp.result === 'warn' && worst === 'pass') worst = 'warn';
        summary.push(`  ${rp.result.toUpperCase().padEnd(5)} ${path} -> ${join(cfg.outDir, `${slug}.md`)}`, `        ${c.status.toUpperCase().padEnd(5)} ${c.title}: ${c.headline.join(' ').slice(0, 220)}`);
        continue;
      }
      const live = await collect(browser, cfg.liveOrigin, path, cfg, log, { extract: true, polite: true, layout: flags.layout, a11y: flags.a11y });
      await sleep(cfg.politeDelayMs);
      const watch = [];
      const local = await collect(browser, cfg.localOrigin, path, cfg, log, { extract: true, polite: false, layout: flags.layout, a11y: flags.a11y, watch });
      const L = live.facts;
      const R = local.facts;
      const checks = [checkContent(L, R, cfg), checkHeadings(L, R, cfg), checkLinks(L, R, cfg, hosts), checkImages(L, R), checkSeo(L, R, cfg, hosts)];
      if (flags.layout) checks.push(checkLayout({ live: live.layout, local: local.layout }, cfg));
      if (flags.a11y) {
        if (local.axeError) log(`  accessibility scan failed on local: ${local.axeError}`);
        if (live.axeError) log(`  accessibility scan failed on live (all problems will count as new): ${live.axeError}`);
        checks.push(checkA11y(live.axe, local.axe, cfg));
      }
      checks.push(checkConsole(watch, cfg));
      if (flags.links) checks.push(await checkBrokenLinks(R, cfg, hosts, await newReqCtx(), await newReqCtx(), log));
      checks.push(checkEditor(R, cfg));
      if (marketsOn) checks.push(await checkHreflang({ path, cfg, fetchHtml }));
      const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
      const slug = slugFor(path);

      if (!chromeDone) {
        const chrome = checkChrome(L, R, cfg, hosts);
        const rc = renderChrome({ liveUrl: live.url, localUrl: local.url, check: chrome, strict: flags.strict, generatedAt });
        writeFileSync(join(outDir, '_chrome.md'), rc.md);
        writeFileSync(join(outDir, '_chrome.json'), JSON.stringify({ liveUrl: live.url, localUrl: local.url, generatedAt, result: rc.result, ...chrome }, null, 2));
        chromeNote = [chrome.title, { pass: 'PASS', warn: 'WARN', fail: 'FAIL' }[chrome.status], `${chrome.headline.join(' ')} Full details: _chrome.md.`];
        if (chrome.status === 'fail') worst = 'fail';
        else if (chrome.status === 'warn' && worst === 'pass') worst = 'warn';
        summary.push(`  ${rc.result.toUpperCase().padEnd(5)} header/footer/menus -> ${join(cfg.outDir, '_chrome.md')}`);
        chromeDone = true;
      }
      const rp = renderPage({ path, liveUrl: live.url, localUrl: local.url + (flags.built ? ' (built site, npm run preview)' : ''), checks, chromeNote, strict: flags.strict, generatedAt });
      writeFileSync(join(outDir, `${slug}.md`), rp.md);
      writeFileSync(join(outDir, `${slug}.json`), JSON.stringify({ path, liveUrl: live.url, localUrl: local.url, generatedAt, result: rp.result, checks }, null, 2));
      if (overall([{ status: rp.result }]) === 'fail') worst = 'fail';
      else if (rp.result === 'warn' && worst === 'pass') worst = 'warn';
      summary.push(`  ${rp.result.toUpperCase().padEnd(5)} ${path} -> ${join(cfg.outDir, `${slug}.md`)}`);
      for (const c of checks) summary.push(`        ${c.status.toUpperCase().padEnd(5)} ${c.title}: ${c.headline.join(" ").slice(0, 220)}`);
    }
  } finally {
    for (const c of reqCtx) await c.close().catch(() => {});
    if (browser) await browser.close();
    if (preview) await preview.stop();
  }
  console.log(`\n${summary.join('\n')}`);
  const fail = worst === 'fail' || (flags.strict && worst === 'warn');
  console.log(`\nResult: ${fail ? 'FAIL' : worst === 'warn' ? 'PASS with warnings' : 'PASS'}`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error(`QA could not run: ${e.message}`);
  process.exit(2);
});
