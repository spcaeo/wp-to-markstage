// The converter's safety helpers (migration/lib/target.mjs): a scratch run (--out) never points at committed pages,
// and --force can see uncommitted changes (lesson 24).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pageTargets, uncommitted } from '../migration/lib/target.mjs';

test('without --out the page and its stamp are in the site folders', () => {
  const t = pageTargets({ root: '/site', pagesDir: 'src/content/pages', stampDir: 'migration/.converted', slug: 'home' });
  assert.equal(t.out, '/site/src/content/pages/home.json');
  assert.equal(t.stamp, '/site/migration/.converted/home.json');
});

test('with --out both go to the scratch folder, there is no stamp, and no committed page is a target', () => {
  const t = pageTargets({ root: '/site', pagesDir: 'src/content/pages', stampDir: 'migration/.converted', outDir: '/scratch/run1', slug: 'home' });
  assert.equal(t.out, '/scratch/run1/home.json');
  assert.equal(t.stamp, null);
});

test('uncommitted() names edited, staged and new files, and not clean ones', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'target-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=noreply@anthropic.com', ...a], { cwd: dir, stdio: 'ignore' });
  try {
    git('init', '-q');
    for (const f of ['clean.json', 'edited.json', 'staged.json']) fs.writeFileSync(path.join(dir, f), '{}\n');
    git('add', '.'); git('commit', '-q', '-m', 'x');
    fs.writeFileSync(path.join(dir, 'edited.json'), '{"a":1}\n');
    fs.writeFileSync(path.join(dir, 'staged.json'), '{"a":1}\n'); git('add', 'staged.json');
    fs.writeFileSync(path.join(dir, 'new.json'), '{}\n');
    const out = uncommitted(['clean.json', 'edited.json', 'staged.json', 'new.json'].map((f) => path.join(dir, f)), dir);
    assert.deepEqual(out.sort(), ['edited.json', 'new.json', 'staged.json']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('uncommitted() says nothing outside a git folder', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'target-nogit-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.json'), '{}\n');
    assert.deepEqual(uncommitted([path.join(dir, 'a.json')], dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
