// node --test templates/tools/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const run = promisify(execFile);
const SCRIPT = new URL('./pick-port.mjs', import.meta.url).pathname;
const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-'));
const pick = (...a) => run(process.execPath, [SCRIPT, '--scan', empty, ...a]);

test('picks distinct odd 5-digit ports in range', async () => {
  const { stdout } = await pick('--count', '3', '--json');
  const { ports } = JSON.parse(stdout);
  assert.equal(ports.length, 3);
  assert.equal(new Set(ports).size, 3);
  for (const p of ports) {
    assert.equal(p % 2, 1);
    assert.ok(p >= 10001 && p <= 59999);
  }
});

test('skips a port that is in use and takes the next odd one', async () => {
  // find an odd port we can hold, then ask for a range of exactly that port and the next odd one
  let srv, held;
  for (let p = 40001; p < 40201; p += 2) {
    srv = net.createServer();
    const ok = await new Promise((r) => { srv.once('error', () => r(false)); srv.listen({ port: p, host: '127.0.0.1' }, () => r(true)); });
    if (ok) { held = p; break; }
  }
  assert.ok(held, 'could not hold a test port');
  try {
    const { stdout } = await pick('--min', String(held), '--max', String(held + 2), '--tries', '4');
    assert.equal(Number(stdout.trim()), held + 2);
  } finally { srv.close(); }
});

test('avoids ports named in another project config', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-proj-'));
  fs.mkdirSync(path.join(dir, 'other'));
  fs.writeFileSync(path.join(dir, 'other', 'package.json'), JSON.stringify({ scripts: { dev: 'astro dev --port 45001' } }));
  const { stdout } = await run(process.execPath, [SCRIPT, '--scan', dir, '--min', '45001', '--max', '45003', '--tries', '4']);
  assert.equal(Number(stdout.trim()), 45003);
});

test('exits 1 when nothing is free', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-full-'));
  fs.writeFileSync(path.join(dir, '.env'), 'PORT=45101\n');
  await assert.rejects(run(process.execPath, [SCRIPT, '--scan', dir, '--min', '45101', '--max', '45101', '--tries', '3']), (e) => e.code === 1);
});

test('--write puts dev N and preview N+2 into package.json and keeps other scripts', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-write-'));
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, JSON.stringify({ name: 'x', scripts: { dev: 'astro dev', build: 'astro build' } }));
  const { stdout } = await pick('--write', file);
  const [dev, preview] = stdout.trim().split(' ').map(Number);
  assert.equal(dev % 2, 1);
  assert.equal(preview, dev + 2);
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(pkg.scripts.dev, `astro dev --port ${dev} --host 127.0.0.1`);
  assert.equal(pkg.scripts.preview, `astro preview --port ${preview} --host 127.0.0.1`);
  assert.equal(pkg.scripts.build, 'astro build');
});

test('--write keeps the ports of an earlier run, --force picks new ones', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-keep-'));
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, JSON.stringify({ scripts: { dev: 'astro dev --port 33333 --host 127.0.0.1', preview: 'astro preview --port 33335 --host 127.0.0.1' } }));
  const { stdout } = await pick('--write', file);
  assert.equal(stdout.trim(), '33333 33335');
  const forced = await pick('--write', file, '--force', '--min', '44001', '--max', '44999');
  const [dev] = forced.stdout.trim().split(' ').map(Number);
  assert.ok(dev >= 44001 && dev <= 44997);
});

test('--write needs both dev and preview free', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-pair-'));
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, '{}');
  fs.writeFileSync(path.join(dir, '.env'), 'PORT=46003\n');
  // range 46001..46005: 46001 needs 46003 (reserved) for its preview; 46003 is reserved; 46005 has no room for +2
  await assert.rejects(run(process.execPath, [SCRIPT, '--scan', dir, '--write', file, '--min', '46001', '--max', '46005', '--tries', '6']), (e) => e.code === 1);
});

test('fails with a clear message when package.json is missing', async () => {
  await assert.rejects(pick('--write', path.join(empty, 'nope.json')), (e) => e.code === 2 && /cannot read/.test(e.stderr));
});

test('--write keeps the rest of an existing script and replaces a placeholder port', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pick-port-keepscript-'));
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, JSON.stringify({ scripts: { dev: 'node tools/stamp-release.mjs; astro dev --port <dev-port> --host 127.0.0.1', preview: 'astro preview' } }));
  const { stdout } = await pick('--write', file);
  const [dev, preview] = stdout.trim().split(' ').map(Number);
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(pkg.scripts.dev, `node tools/stamp-release.mjs; astro dev --port ${dev} --host 127.0.0.1`);
  assert.equal(pkg.scripts.preview, `astro preview --port ${preview} --host 127.0.0.1`);
});
