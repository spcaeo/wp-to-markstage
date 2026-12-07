// extractPage runs INSIDE the browser (page.evaluate). It must stay self-contained:
// no imports, no outside variables. It returns raw facts; all comparing happens in Node.

export function extractPage(o) {
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'LINK', 'META', 'HEAD', 'IFRAME', 'CANVAS', 'VIDEO', 'AUDIO', 'OBJECT']);
  const INLINE = new Set(['A', 'SPAN', 'STRONG', 'EM', 'B', 'I', 'U', 'S', 'SMALL', 'CODE', 'SUP', 'SUB', 'MARK', 'ABBR', 'TIME', 'LABEL', 'BR', 'DEL', 'INS', 'CITE', 'Q', 'KBD', 'VAR', 'BDI', 'BDO', 'WBR', 'FONT', 'IMG', 'PICTURE', 'SOURCE', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SLOT']);
  const TEXTY = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'TD', 'TH', 'DT', 'DD', 'SUMMARY', 'FIGCAPTION', 'BLOCKQUOTE', 'LABEL', 'SPAN', 'A', 'BUTTON', 'STRONG', 'EM', 'B', 'I', 'SMALL', 'CAPTION', 'LEGEND', 'PRE']);
  const BLOCKS = 'div,p,ul,ol,li,h1,h2,h3,h4,h5,h6,section,article,table,tr,td,th,figure,figcaption,details,summary,form,blockquote,header,footer,nav,aside,main,dl,dt,dd,hr';
  const q = (sel, root) => {
    try { return Array.from((root || document).querySelectorAll(sel)); } catch { return []; }
  };
  const first = (sel, root) => {
    try { return (root || document).querySelector(sel); } catch { return null; }
  };
  const excluded = (el) => !!o.excludeSelector && !!el.closest && !!el.closest(o.excludeSelector);

  function inlineText(node) {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1) return '';
    if (SKIP.has(node.tagName.toUpperCase()) || excluded(node)) return '';
    if (node.tagName === 'BR') return ' ';
    if (node.tagName === 'INPUT') {
      const t = (node.getAttribute('type') || '').toLowerCase();
      return t === 'submit' || t === 'button' ? node.value || '' : '';
    }
    let s = '';
    for (const c of node.childNodes) s += inlineText(c);
    return s;
  }

  // Walk an element and return the text blocks inside it, in page order.
  // Each entry: { text, el (the box the text sits in), bound (a bound field is part of this text) }.
  const fieldAttr = o.editorFieldAttr || 'data-ms-field';
  const isBound = (e) => !!(e.matches && (e.matches('[' + fieldAttr + ']') || e.querySelector('[' + fieldAttr + ']')));
  function blockEntries(root) {
    const out = [];
    function walk(el) {
      let buf = '';
      let bound = false;
      const flush = () => {
        if (buf.trim()) out.push({ text: buf, el, bound });
        buf = '';
        bound = false;
      };
      for (const c of el.childNodes) {
        if (c.nodeType === 3) {
          buf += c.nodeValue;
          continue;
        }
        if (c.nodeType !== 1) continue;
        const tag = c.tagName.toUpperCase();
        if (SKIP.has(tag) || excluded(c)) continue;
        const hasBlock = !!first(BLOCKS, c);
        const nextText = c.nextSibling && c.nextSibling.nodeType === 3 && c.nextSibling.nodeValue.trim() !== '';
        let inlineBox = false;
        if (INLINE.has(tag) && !hasBlock) {
          const d = getComputedStyle(c).display;
          inlineBox = d === 'inline' || d === 'contents';
        }
        // A link or button sitting alone in a plain box is its own block; inside a sentence it is part of it.
        const alone = (tag === 'A' || tag === 'BUTTON') && !TEXTY.has(el.tagName.toUpperCase()) && buf.trim() === '' && !nextText;
        if (inlineBox && !alone) {
          buf += inlineText(c);
          if (isBound(c)) bound = true;
        } else {
          flush();
          walk(c);
        }
      }
      flush();
    }
    walk(root);
    return out;
  }
  const blocksOf = (root) => blockEntries(root).map((e) => e.text);

  const mainEl = (o.mainSelectors || []).map((s) => first(s)).find(Boolean) || document.body;
  const headerEl = first(o.headerSelector);
  const footerEl = first(o.footerSelector);

  const label = (a) => {
    const t = blocksOf(a).join(' ').replace(/\s+/g, ' ').trim();
    if (t) return t;
    return (a.getAttribute('aria-label') || a.getAttribute('title') || (first('img[alt]', a) || { getAttribute: () => '' }).getAttribute('alt') || '').trim();
  };
  function linksOf(root) {
    return q('a[href]', root)
      .filter((a) => !excluded(a))
      .map((a) => ({
        text: label(a),
        raw: a.getAttribute('href'),
        href: a.href,
        target: a.getAttribute('target') || '',
        rel: a.getAttribute('rel') || '',
        toggle: (() => { try { return a.matches(o.toggleSelector || '[aria-controls],[aria-expanded],[role="button"],[data-toggle],[data-bs-toggle]'); } catch { return false; } })(),
      }))
      .filter((l) => l.raw);
  }
  function imagesOf(root) {
    const res = [];
    for (const im of q('img', root)) {
      if (excluded(im)) continue;
      const cands = [im.currentSrc, im.getAttribute('src'), im.getAttribute('data-src'), im.getAttribute('data-lazy-src'), (im.getAttribute('data-srcset') || im.getAttribute('srcset') || '').split(/\s+/)[0]];
      const src = cands.find((c) => c && !/^data:/i.test(c));
      if (!src) continue;
      res.push({ kind: 'img', src, alt: im.getAttribute('alt'), broken: im.complete && im.naturalWidth === 0 && !/\.svg(\?|$)/i.test(src) });
    }
    const urlsOf = (v) => {
      const found = [];
      if (!v || v === 'none') return found;
      const re = /url\((['"]?)(.*?)\1\)/g;
      let m;
      while ((m = re.exec(v))) if (m[2] && !/^data:/i.test(m[2])) found.push(new URL(m[2], location.href).href);
      return found;
    };
    const isIcon = (el) => !!(o.iconSelectors && o.iconSelectors.length && el.matches && o.iconSelectors.some((s) => { try { return el.matches(s); } catch { return false; } }));
    for (const el of q('*', root)) {
      if (el.tagName === 'IMG' || excluded(el)) continue;
      const cs = getComputedStyle(el);
      // Pictures drawn by CSS: background images, and icons drawn as masks (a coloured box cut by an SVG).
      for (const src of urlsOf(cs.backgroundImage)) res.push({ kind: isIcon(el) ? 'icon' : 'bg', src, alt: null, broken: false });
      for (const src of urlsOf(cs.webkitMaskImage || cs.maskImage)) res.push({ kind: 'mask', src, alt: null, broken: false });
      if (isIcon(el)) {
        for (const a of o.iconSrcAttrs || []) {
          const v = el.getAttribute(a);
          if (v) res.push({ kind: 'icon', src: new URL(v, location.href).href, alt: null, broken: false });
        }
      }
    }
    return res;
  }

  const meta = {};
  for (const m of q('meta[name], meta[property]')) {
    const k = (m.getAttribute('name') || m.getAttribute('property') || '').toLowerCase();
    if (/^(description|robots|googlebot|og:|twitter:|article:)/.test(k) && !(k in meta)) meta[k] = m.getAttribute('content') || '';
  }
  const canon = first('link[rel="canonical"]');

  const jsonld = [];
  for (const s of q('script[type="application/ld+json"]')) {
    try {
      jsonld.push({ ok: true, data: JSON.parse(s.textContent) });
    } catch (e) {
      jsonld.push({ ok: false, error: String(e && e.message) });
    }
  }

  const headings = q('h1,h2,h3,h4,h5,h6', mainEl)
    .filter((h) => !excluded(h))
    .map((h) => ({ level: Number(h.tagName[1]), text: inlineText(h) }));

  // Editor coverage: which visible text, images and links in main have no editable field behind them.
  const sel = '[' + fieldAttr + ']';
  const hasLetters = (t) => /[\p{L}\p{N}]/u.test(t);
  const secOf = (e) => {
    const s = e.closest && e.closest('[data-ms-section]');
    return s ? s.getAttribute('data-ms-section') : '';
  };
  const unboundText = blockEntries(mainEl)
    .filter((e) => hasLetters(e.text) && !e.bound && !(e.el.closest && e.el.closest(sel)))
    .map((e) => ({ text: e.text, section: secOf(e.el) }));
  const mainImgs = q('img', mainEl).filter((i) => !excluded(i));
  const mainLinks = q('a[href]', mainEl).filter((a) => !excluded(a));
  const editor = {
    attr: fieldAttr,
    fieldCount: q(sel).length,
    kinds: q(sel).reduce((m, e) => { const k = e.getAttribute('data-ms-kind') || '?'; m[k] = (m[k] || 0) + 1; return m; }, {}),
    textBlocks: blockEntries(mainEl).filter((e) => hasLetters(e.text)).length,
    unboundText,
    images: mainImgs.length,
    unboundImages: mainImgs.filter((i) => !i.closest(sel)).map((i) => ({ src: i.currentSrc || i.getAttribute('src') || '', section: secOf(i) })),
    links: mainLinks.length,
    unboundLinks: mainLinks.filter((a) => !a.closest(sel)).map((a) => ({ text: label(a), href: a.getAttribute('href'), section: secOf(a) })),
  };
  const all = {
    links: q('a[href]').map((a) => ({ raw: a.getAttribute('href'), href: a.href })),
    images: q('img').map((i) => ({ src: i.currentSrc || i.getAttribute('src') || '' })).filter((i) => i.src && !/^data:/i.test(i.src)),
  };

  const mainRect = mainEl.getBoundingClientRect();
  return {
    url: location.href,
    title: document.title,
    lang: document.documentElement.getAttribute('lang') || '',
    meta,
    canonical: canon ? canon.getAttribute('href') : null,
    jsonld,
    faqDomCount: q(o.faqSelector).length,
    main: {
      found: mainEl !== document.body,
      tag: mainEl.tagName.toLowerCase(),
      blocks: blocksOf(mainEl),
      headings,
        links: linksOf(mainEl),
      images: imagesOf(mainEl),
    },
    editor,
    all,
    bodyBlocks: blocksOf(document.body),
    bodyHeadings: q('h1,h2,h3,h4,h5,h6').map((h) => inlineText(h)),
    header: headerEl ? { blocks: blocksOf(headerEl), links: linksOf(headerEl) } : null,
    footer: footerEl ? { blocks: blocksOf(footerEl), links: linksOf(footerEl) } : null,
    mainTop: mainRect.top + window.scrollY,
  };
}

// Also runs inside the browser: top and height of every band, relative to the top of main.
export function measureBands(o) {
  const mainEl = (o.mainSelectors || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean) || document.body;
  const mainTop = mainEl.getBoundingClientRect().top + window.scrollY;
  const SKIPTAG = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META']);
  const inFlow = (c) => {
    const cs = getComputedStyle(c);
    return cs.position !== 'fixed' && cs.position !== 'absolute' && cs.position !== 'sticky' && cs.display !== 'none' && cs.visibility !== 'hidden';
  };
  const visibleKids = (el) =>
    Array.from(el.children).filter((c) => !SKIPTAG.has(c.tagName) && inFlow(c) && c.getBoundingClientRect().height >= o.minBandHeight);
  let bands = [];
  if (o.bandSelector) {
    try { bands = Array.from(document.querySelectorAll(o.bandSelector)); } catch { /* bad selector */ }
  }
  if (!bands.length) {
    // Auto: go down through wrappers that hold a single block, then take that level's children as the bands.
    let holder = mainEl;
    for (let i = 0; i < 6; i++) {
      const kids = visibleKids(holder);
      const total = holder.getBoundingClientRect().height;
      const big = kids.find((k) => k.getBoundingClientRect().height >= total * 0.9);
      if (big && kids.length >= 1 && big.children.length) holder = big;
      else break;
    }
    bands = visibleKids(holder);
  }
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  return {
    mainTop,
    mainHeight: mainEl.getBoundingClientRect().height,
    docHeight: document.documentElement.scrollHeight,
    bands: bands.map((b) => {
      const r = b.getBoundingClientRect();
      const h = b.querySelector('h1,h2,h3,h4');
      return {
        top: r.top + window.scrollY - mainTop,
        height: r.height,
        text: norm(b.textContent),
        heading: h ? norm(h.textContent) : '',
        cls: (b.getAttribute('class') || '').split(/\s+/).slice(0, 3).join(' '),
      };
    }),
  };
}
