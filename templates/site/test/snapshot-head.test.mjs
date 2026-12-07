// tools/snapshot-head.mjs must show a missing, doubled or changed tag as its own line, and must not call a change of
// order a difference (lesson 23).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { headLines, slugOf } from '../tools/snapshot-head.mjs';

const TOOL = path.resolve(new URL('../tools/snapshot-head.mjs', import.meta.url).pathname);
const ld = (...nodes) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes })}</script>`;
const page = (head) => `<!doctype html><html><head>${head}</head><body><h1>x</h1></body></html>`;

test('one sorted line per tag, so a change of order is not a difference', () => {
  const a = headLines(page('<title>Hi</title><meta name="description" content="d"><link rel="canonical" href="https://www.example.com/">'));
  const b = headLines(page('<link rel="canonical" href="https://www.example.com/"><title>Hi</title><meta name="description" content="d">'));
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
});

test('structured data is one line per graph node, so a doubled FAQPage shows up as a second line', () => {
  const once = headLines(page(ld({ '@type': 'FAQPage', mainEntity: [] }, { '@type': 'WebPage' })));
  const twice = headLines(page(ld({ '@type': 'FAQPage', mainEntity: [] }, { '@type': 'WebPage' }) + ld({ '@type': 'FAQPage', mainEntity: [] })));
  assert.equal(once.filter((l) => l.startsWith('jsonld FAQPage')).length, 1);
  assert.equal(twice.filter((l) => l.startsWith('jsonld FAQPage')).length, 2);
});

test('a JSON-LD block that does not parse is named, not dropped', () => {
  const lines = headLines(page('<script type="application/ld+json">{ nope</script>'));
  assert.match(lines[0], /^jsonld \(does not parse\)/);
});

test('page names: the home page is "home", a folder page keeps its path with --', () => {
  assert.equal(slugOf('index.html'), 'home');
  assert.equal(slugOf('services/example/index.html'), 'services--example');
  assert.equal(slugOf('404.html'), '404');
});

test('the command saves heads and the redirect file, and a diff of two runs shows the one change', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-head-'));
  try {
    const dist = path.join(dir, 'dist');
    fs.mkdirSync(path.join(dist, 'services/example'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'index.html'), page('<title>Home</title>' + ld({ '@type': 'WebPage' })));
    fs.writeFileSync(path.join(dist, 'services/example/index.html'), page('<title>Example</title>'));
    fs.writeFileSync(path.join(dist, '_redirects'), '/old/ /new/ 301\n/a/ /b/ 301\n');
    const run = (out) => spawnSync(process.execPath, [TOOL, dist, path.join(dir, out)], { encoding: 'utf8' });
    assert.equal(run('before').status, 0);
    fs.writeFileSync(path.join(dist, 'services/example/index.html'), page('<title>Example</title><meta name="robots" content="noindex">'));
    fs.writeFileSync(path.join(dist, '_redirects'), '/a/ /b/ 301\n');
    const r = run('after');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /2 page head\(s\), _redirects/);
    const d = spawnSync('diff', ['-r', path.join(dir, 'before'), path.join(dir, 'after')], { encoding: 'utf8' }).stdout;
    assert.match(d, /noindex/);
    assert.match(d, /\/old\/ \/new\/ 301/);
    assert.ok(!/Home/.test(d), 'the page that did not change is not in the diff');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('an out folder inside the built folder is refused', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snapshot-head-'));
  try {
    fs.writeFileSync(path.join(dir, 'index.html'), page('<title>x</title>'));
    const r = spawnSync(process.execPath, [TOOL, dir, path.join(dir, 'snap')], { encoding: 'utf8' });
    assert.equal(r.status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
