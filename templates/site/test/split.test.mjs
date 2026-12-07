// The page splitter (migration/lib/split.mjs) must never drop a block quietly: every top-level block is a section,
// known furniture with a reason, or reported as not recognised.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, splitPage, skippedSummary } from '../migration/lib/split.mjs';

const ROOT = ['my-section'];
const SKIP = [
  { classes: ['wp-block-spacer'], reason: 'empty spacer' },
  { tag: 'aside', classes: ['share'], reason: 'share buttons' },
];
const split = (html, skip = SKIP) => splitPage(parse(html, { comment: false }), { rootClasses: ROOT, skip });

test('sections are found, also inside plain wrappers, in page order', () => {
  const r = split('<div class="my-section">a</div><div class="wrap"><div class="my-section">b</div></div><div class="my-section">c</div>');
  assert.deepEqual(r.sections.map((s) => s.text), ['a', 'b', 'c']);
  assert.equal(r.unknown.length, 0);
  assert.equal(r.skipped.length, 0);
});

test('a block nobody recognises is listed with its classes and first words, not dropped', () => {
  const r = split('<div class="my-section">a</div><div class="odd-banner"><h2>Special offer</h2></div><p>Loose paragraph</p>');
  assert.equal(r.sections.length, 1);
  assert.equal(r.unknown.length, 2);
  assert.match(r.unknown[0], /class="odd-banner".*Special offer/);
  assert.match(r.unknown[1], /<p> "Loose paragraph"/);
});

test('text and pictures between sections inside a wrapper are caught too', () => {
  const r = split('<div class="wrap">stray words<div class="my-section">a</div><img src="x.jpg" alt=""></div>');
  assert.equal(r.sections.length, 1);
  assert.equal(r.unknown.length, 2);
  assert.match(r.unknown[0], /loose text "stray words"/);
  assert.match(r.unknown[1], /<img/);
});

test('known furniture is skipped on purpose, with its reason, and counted', () => {
  const r = split('<div class="my-section">a</div><div class="wp-block-spacer"> </div><aside class="share">Share this</aside><div class="wp-block-spacer"></div>');
  assert.equal(r.unknown.length, 0);
  assert.equal(r.skipped.length, 3);
  assert.equal(skippedSummary(r.skipped), '2 x empty spacer, 1 x share buttons');
});

test('a rule that needs both tag and class does not match a different tag', () => {
  const r = split('<div class="share">Share this</div>');
  assert.equal(r.unknown.length, 1);
});

test('a furniture rule never hides a section inside the matched element', () => {
  const r = split('<div class="wp-block-spacer"><div class="my-section">a</div></div>');
  assert.equal(r.sections.length, 1);
  assert.equal(r.skipped.length, 0);
});

test('empty wrappers and blank paragraphs are nothing, not a problem', () => {
  const r = split('<div class="my-section">a</div><div class="wrap"><p>&nbsp;</p></div>\n\n<p> </p>');
  assert.equal(r.unknown.length, 0);
  assert.equal(r.skipped.length, 0);
});

test('a rule without a reason or without a match is refused', () => {
  assert.throws(() => split('<p>x</p>', [{ classes: ['a'] }]), /needs a reason/);
  assert.throws(() => split('<p>x</p>', [{ reason: 'why' }]), /needs a tag or classes/);
});
