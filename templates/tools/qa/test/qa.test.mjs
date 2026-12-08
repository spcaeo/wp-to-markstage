// Unit tests for the QA comparing logic (no browser). Run: node --test tools/qa/test/qa.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normText, normUrl, imageStem, hostSet, slugFor } from '../lib/normalize.mjs';
import { compareBlocks, compareLinks, prepLinks } from '../lib/checks.mjs';
import { checkConsole, checkEditor, checkA11y } from '../lib/checks2.mjs';
import { defaults } from '../config.mjs';

const hosts = hostSet({ ...defaults, localOrigin: 'http://127.0.0.1:34417' });

test('text is cleaned: quotes, dashes, nbsp, spaces', () => {
  assert.equal(normText('  It’s “good” – really  \n fine '), 'It\'s "good" - really fine');
});

test('site links become relative; trailing slash and host do not matter', () => {
  const base = 'https://www.example.com/';
  assert.equal(normUrl('https://wp.example.com/contact-us/', base, hosts), '/contact-us');
  assert.equal(normUrl('/contact-us', 'http://127.0.0.1:34417/', hosts), '/contact-us');
  assert.equal(normUrl('#faq', base, hosts), '/#faq');
  assert.equal(normUrl('https://other.org/a/', base, hosts), 'https://other.org/a/'.replace(/\/$/, ''));
  assert.equal(normUrl('mailto:a@example.org', base, hosts), 'mailto:a@example.org');
});

test('image names ignore size suffix, folder, extension and wrappers', () => {
  const b = 'https://www.example.com/';
  assert.equal(imageStem('https://wp.example.com/wp-content/uploads/2025/09/Logo-300x200.png', b), 'logo');
  assert.equal(imageStem('/_next/image?url=%2Fuploads%2FLogo.png&w=640', b), 'logo');
  assert.equal(imageStem('/_image?href=%2Fsrc%2Fassets%2Flogo.png&w=100', b), 'logo');
});

test('changed words show up and pair with the live text', () => {
  const r = compareBlocks(['We build fast software for every clinic.'], ['We build secure software for every clinic.'], 0.5);
  assert.equal(r.changed.length, 1);
  assert.match(r.changed[0].diff, /\[-fast-\] \{\+secure\+\}/);
  assert.equal(r.missing.length, 0);
});

test('missing text, extra text and symbol-only text', () => {
  const r = compareBlocks(['Alpha beta gamma delta', 'Only on live page here', '✕'], ['Alpha beta gamma delta', 'Completely different words appear'], 0.5);
  assert.deepEqual(r.missing, ['Only on live page here']);
  assert.deepEqual(r.extra, ['Completely different words appear']);
});

test('text split differently is information, not a failure', () => {
  const r = compareBlocks(['Our services span consulting and custom development work'], ['Our', 'services span consulting and custom development work'], 0.5);
  assert.equal(r.missing.length, 0);
});

test('links: changed target and missing link', () => {
  const page = { url: 'https://www.example.com/' };
  const mk = (arr) => prepLinks(page, arr.map(([text, raw]) => ({ text, raw, target: '', rel: '' })), defaults, hosts);
  const r = compareLinks(mk([['Contact', '/contact-us/'], ['About', '/about/']]), mk([['Contact', '/contact']]));
  assert.equal(r.changed.length, 1);
  assert.equal(r.changed[0].live, '/contact-us');
  assert.deepEqual(r.missing.map((l) => l.text), ['About']);
});

test('report file names', () => {
  assert.equal(slugFor('/'), 'home');
  assert.equal(slugFor('/services/ai/'), 'services-ai');
});

test('console: dev-only routes are ignored, real errors fail', () => {
  const ok = checkConsole([{ kind: 'HTTP 404', text: 'GET fetch', url: 'http://x/__markstage/ping', viewport: '1440' }], defaults);
  assert.equal(ok.status, 'pass');
  const bad = checkConsole([{ kind: 'HTTP 404', text: 'GET image', url: 'http://x/missing.png', viewport: '1440' }], defaults);
  assert.equal(bad.status, 'fail');
});

test('editor: text with no field fails, no bindings skips', () => {
  assert.equal(checkEditor({ editor: { fieldCount: 0 } }, defaults).status, 'skip');
  const e = { attr: 'data-ms-field', fieldCount: 5, kinds: { text: 5 }, textBlocks: 3, unboundText: [{ text: 'Hard coded', section: '2' }], images: 1, unboundImages: [], links: 0, unboundLinks: [] };
  const r = checkEditor({ editor: e }, defaults);
  assert.equal(r.status, 'fail');
  assert.equal(r.stats.unboundText, 1);
});

test('a11y: only new serious problems fail', () => {
  const v = (id, impact, n) => ({ id, impact, help: id, helpUrl: '', nodes: Array.from({ length: n }, () => ({ target: 'x', html: '<x>' })) });
  const cfg = { ...defaults, viewports: [defaults.viewports[0]] };
  const same = checkA11y({ 1440: [v('a', 'serious', 2)] }, { 1440: [v('a', 'serious', 2)] }, cfg);
  assert.equal(same.status, 'warn');
  const worse = checkA11y({ 1440: [v('a', 'serious', 2)] }, { 1440: [v('a', 'serious', 3)] }, cfg);
  assert.equal(worse.status, 'fail');
  const minor = checkA11y({ 1440: [] }, { 1440: [v('b', 'minor', 1)] }, cfg);
  assert.equal(minor.status, 'warn');
});

test('menu toggles are not links', () => {
  const page = { url: 'https://www.example.com/' };
  const l = (raw, toggle = false) => ({ text: 'x', raw, target: '', rel: '', toggle });
  const out = prepLinks(page, [l('#'), l('javascript:void(0)'), l('#menu', true), l('#projects'), l('/a')], defaults, hosts);
  assert.deepEqual(out.map((x) => x.href), ['/#projects', '/a']);
});

test('same page with and without a trailing slash is a URL difference (rule keep) or a note (rule ignore), never missing', () => {
  const page = { url: 'https://www.example.com/' };
  const mk = (arr) => prepLinks(page, arr.map(([text, raw]) => ({ text, raw, target: '', rel: '' })), defaults, hosts);
  const live = mk([['About', '/about/'], ['Home', '/']]);
  const local = mk([['About', '/about'], ['Home', '/']]);
  const keep = compareLinks(live, local, { trailingSlash: 'keep' });
  assert.equal(keep.missing.length, 0);
  assert.deepEqual(keep.changed.map((c) => [c.kind, c.live, c.local]), [['slash', '/about/', '/about']]);
  const ignore = compareLinks(live, local, { trailingSlash: 'ignore' });
  assert.equal(ignore.changed.length, 0);
  assert.equal(ignore.slashNotes.length, 1);
  assert.equal(compareLinks(live, live).changed.length, 0);
});

test('href="#" and javascript: links are menu toggles, not links', () => {
  const page = { url: 'https://www.example.com/' };
  const links = prepLinks(page, [{ text: 'Menu', raw: '#', target: '', rel: '' }, { text: 'x', raw: 'javascript:void(0)', target: '', rel: '' }, { text: 'About', raw: '/about/', target: '', rel: '' }], defaults, hosts);
  assert.deepEqual(links.map((l) => l.text), ['About']);
});
