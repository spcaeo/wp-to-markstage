// Browser helpers: one headless Chromium, calm page loading, and the "make it still" preparation
// (no fade-ins, eager images, scrolled, decoded) that makes measuring fair.
import { chromium } from 'playwright';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
  return chromium.launch({ headless: true });
}

const CHALLENGE = /just a moment|attention required|verify you are human|access denied/i;

export async function openPage(browser, url, vp, cfg, log, watch = null) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    userAgent: cfg.userAgent,
    locale: 'en-US',
    timezoneId: cfg.timezoneId,
    deviceScaleFactor: 1,
  });
  await ctx.addInitScript((entries) => {
    for (const [k, v] of entries) {
      try { localStorage.setItem(k, v); } catch { /* opaque origin */ }
    }
  }, Object.entries(cfg.storage || {}).map(([k, v]) => [k, String(v).replace('{now}', String(Date.now()))]));
  const page = await ctx.newPage();
  if (watch) {
    page.on('console', (m) => {
      if (m.type() === 'error') watch.push({ kind: 'console error', text: m.text(), url: m.location().url || '', viewport: vp.name });
    });
    page.on('pageerror', (e) => watch.push({ kind: 'page error', text: String(e && e.message), url: '', viewport: vp.name }));
    page.on('response', (r) => {
      if (r.status() >= 400) watch.push({ kind: `HTTP ${r.status()}`, text: `${r.request().method()} ${r.request().resourceType()}`, url: r.url(), viewport: vp.name });
    });
    page.on('requestfailed', (r) => {
      const why = (r.failure() && r.failure().errorText) || 'failed';
      if (!/ERR_ABORTED/.test(why)) watch.push({ kind: 'request failed', text: `${r.method()} ${r.resourceType()}: ${why}`, url: r.url(), viewport: vp.name });
    });
  }
  let res = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    log(`  open ${url} at ${vp.width}px${attempt > 1 ? ` (try ${attempt})` : ''}`);
    try {
      res = await page.goto(url, { waitUntil: 'load', timeout: cfg.navTimeoutMs });
    } catch (e) {
      if (attempt === 3) throw new Error(`Could not open ${url}: ${e.message}`);
      await sleep(4000);
      continue;
    }
    const title = await page.title().catch(() => '');
    if (res && res.status() < 400 && !CHALLENGE.test(title)) break;
    if (attempt === 3) throw new Error(`${url} answered ${res ? res.status() : '?'} "${title}" (blocked or missing page)`);
    await sleep(5000);
  }
  await page.waitForLoadState('networkidle', { timeout: cfg.idleWaitMs }).catch(() => {});
  await settle(page, cfg);
  return { ctx, page, status: res.status() };
}

/** Freeze motion, show everything, load every image, scroll once top to bottom and back. */
export async function settle(page, cfg) {
  const reveal = (cfg.revealSelectors || []).join(',');
  const css =
    '*,*::before,*::after{animation:none!important;animation-delay:0s!important;transition:none!important;scroll-behavior:auto!important}' +
    (reveal ? `${reveal}{opacity:1!important;transform:none!important;visibility:visible!important;filter:none!important}` : '');
  await page.addStyleTag({ content: css });
  await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const eager = () => {
      for (const im of document.querySelectorAll('img')) {
        im.loading = 'eager';
        im.decoding = 'sync';
        const ds = im.getAttribute('data-src') || im.getAttribute('data-lazy-src');
        if (ds && (!im.getAttribute('src') || /^data:/i.test(im.getAttribute('src')))) im.setAttribute('src', ds);
        const dss = im.getAttribute('data-srcset');
        if (dss && !im.getAttribute('srcset')) im.setAttribute('srcset', dss);
      }
      for (const s of document.querySelectorAll('source[data-srcset]')) s.setAttribute('srcset', s.getAttribute('data-srcset'));
    };
    eager();
    const step = Math.max(300, Math.round(window.innerHeight * 0.7));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await wait(120);
      eager();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await wait(400);
    eager();
    const imgs = Array.from(document.images);
    await Promise.all(
      imgs.map((im) =>
        im.complete
          ? im.decode().catch(() => {})
          : new Promise((r) => {
              im.addEventListener('load', r, { once: true });
              im.addEventListener('error', r, { once: true });
              setTimeout(r, 8000);
            }).then(() => im.decode().catch(() => {})),
      ),
    );
    if (document.fonts && document.fonts.ready) await document.fonts.ready.catch(() => {});
    window.scrollTo(0, 0);
    await wait(500);
  });
}
