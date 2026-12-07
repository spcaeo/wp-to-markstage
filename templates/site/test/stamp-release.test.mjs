// The release stamp (tools/stamp-release.mjs) must count git commits, not keep a counter file on one machine,
// so the footer number is the same on every machine and never goes down. Each test runs the tool inside a
// throw-away copy of a site, with its own git history.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';

const TOOL = path.resolve(new URL('../tools/stamp-release.mjs', import.meta.url).pathname);

function site({ commits }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-'));
  fs.mkdirSync(path.join(dir, 'tools'));
  fs.copyFileSync(TOOL, path.join(dir, 'tools/stamp-release.mjs'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '1.2.0', type: 'module' }));
  if (commits !== null) {
    const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
    git('init', '-q');
    for (let i = 0; i < commits; i++) {
      git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '--allow-empty', '-m', `c${i}`);
    }
  }
  return dir;
}
const run = (dir, env = {}, args = []) => spawnSync(process.execPath, ['tools/stamp-release.mjs', ...args], {
  cwd: dir, encoding: 'utf8', env: { ...process.env, MARKSTAGE_BUILD: '', MARKSTAGE_BUILD_TIME: '', RELEASE_TZ: 'UTC', ...env },
});

test('the build number is the number of git commits', () => {
  const dir = site({ commits: 3 });
  try {
    const r = run(dir);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(fs.readFileSync(path.join(dir, 'src/lib/release.generated.json'), 'utf8'));
    assert.equal(out.build, 3);
    assert.match(out.line, /^v1\.2\.0 · build 3 · /);
    assert.equal(fs.existsSync(path.join(dir, '.release-counter')), false, 'no counter file on one machine');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('running the build again does not raise the number; a new commit does', () => {
  const dir = site({ commits: 2 });
  try {
    run(dir);
    const again = run(dir);
    assert.match(again.stdout, /build 2 /);
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'more'], { cwd: dir });
    assert.match(run(dir).stdout, /build 3 /);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('MARKSTAGE_BUILD wins (a Docker build has no .git folder)', () => {
  const dir = site({ commits: null });
  try {
    const r = run(dir, { MARKSTAGE_BUILD: '257' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /build 257 /);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('no git history and no MARKSTAGE_BUILD: the build stops with a clear message', () => {
  const dir = site({ commits: null });
  try {
    const r = run(dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no build number/);
    assert.equal(fs.existsSync(path.join(dir, 'src/lib/release.generated.json')), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('--peek prints the line and writes nothing', () => {
  const dir = site({ commits: 1 });
  try {
    const r = run(dir, {}, ['--peek']);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /build 1 /);
    assert.equal(fs.existsSync(path.join(dir, 'src/lib/release.generated.json')), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
