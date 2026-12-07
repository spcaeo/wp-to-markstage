// The theme contract check (tools/check-components.mjs) must pass on a clean fixture and name every kind of hard-coded
// design value in a bad one. Fixtures: test/fixtures/check-good, test/fixtures/check-bad.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const TOOL = path.resolve(new URL('../tools/check-components.mjs', import.meta.url).pathname);
const FIX = path.resolve(new URL('./fixtures', import.meta.url).pathname);
const run = (name) => spawnSync(process.execPath, [TOOL], { env: { ...process.env, CHECK_ROOT: path.join(FIX, name) }, encoding: 'utf8' });

test('a component that reads tokens only passes', () => {
  const r = run('check-good');
  assert.equal(r.status, 0, r.stderr);
});

test('every hard-coded design value in a component is reported', () => {
  const r = run('check-bad');
  assert.equal(r.status, 1);
  for (const what of [
    'font-size: 14px', 'line-height: 1.6', 'font-family: Georgia', 'font-weight: 600', 'letter-spacing: 0.1em',
    'border-radius: 12px', 'box-shadow: 0 4px 8px', 'transition: transform 0.3s ease', 'animation: spin 2s linear infinite',
    'padding: 12px 0', 'margin: 0 -8px 1.5rem', 'gap: 6px', 'hex colour "#ff0000"', 'var(--color-missing) is not defined',
  ]) {
    assert.ok(r.stderr.includes(what), `not reported: ${what}\n${r.stderr}`);
  }
  assert.ok(!/base\.css: line-height/.test(r.stderr), 'line-height: 1 is structure and must be allowed');
  assert.match(r.stderr, /theme does not set .*--color-missing/);
});

test('rule 6: a raw colour in a component token (not --p-*, --color-*, --shadow-*) is reported', () => {
  const r = run('check-bad');
  for (const what of [
    't.css: --card-border: #e5e7eb (hex colour in a component token',
    '--btn-edge: rgb(0 0 0 / 0.5) (rgb() colour in a component token',
    '--panel-line: hsl(210 20% 90%) (hsl() colour in a component token',
    '--chip-wash: color-mix(in srgb, #fff 20%, transparent) (hex colour in a component token',
  ]) {
    assert.ok(r.stderr.includes(what), `not reported: ${what}\n${r.stderr}`);
  }
  assert.ok(!r.stderr.includes('--color-ink: hex'), 'a raw colour in a --color-* token is the semantic layer and is allowed');
  assert.ok(!r.stderr.includes('--ok-literal'), 'a component token that reads a semantic token is fine');
});

test('rule 6: primitives, semantic colours, shadows, color-mix of semantic tokens and url() pass', () => {
  const r = run('check-good');
  assert.equal(r.status, 0, r.stderr);
});

test('rule 6: the exemption list (empty by default) can name a token, and each one passes', () => {
  // the tool reads its settings from its own file, so a copy with one entry in the list stands in for a site's edit
  const src = fs.readFileSync(TOOL, 'utf8');
  assert.ok(src.includes('allowThemeColours: [],'), 'the exemption list must be empty by default');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-components-'));
  try {
    const copy = path.join(dir, 'check.mjs');
    fs.writeFileSync(copy, src.replace('allowThemeColours: [],', "allowThemeColours: [{ token: /^--(card-border|btn-edge|panel-line|chip-wash)$/, reason: 'test' }],"));
    const r = spawnSync(process.execPath, [copy], { env: { ...process.env, CHECK_ROOT: path.join(FIX, 'check-bad') }, encoding: 'utf8' });
    assert.ok(!/in a component token/.test(r.stderr), r.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
