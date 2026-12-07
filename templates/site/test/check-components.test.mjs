// The theme contract check (tools/check-components.mjs) must pass on a clean fixture and name every kind of hard-coded
// design value in a bad one. Fixtures: test/fixtures/check-good, test/fixtures/check-bad.
import test from 'node:test';
import assert from 'node:assert/strict';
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
