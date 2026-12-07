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
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), `pick-port-${name}-`));
const empty = tmp('empty');
const pick = (...a) => run(process.execPath, [SCRIPT, '--scan', empty, ...a]);
const pkgFile = (scripts) => {
  const file = path.join(tmp('pkg'), 'package.json');
  fs.writeFileSync(file, JSON.stringify({ name: 'x', scripts }));
  return file;
};
const holdPort = async (port) => {
  const srv = net.createServer();
  const ok = await new Promise((r) => { srv.once('error', () => r(false)); srv.listen({ port, host: '127.0.0.1' }, () => r(true)); });
  return ok ? srv : null;
};

test('prints one odd 5-digit number N in range', async () => {
  const { stdout } = await pick();
  const n = Number(stdout.trim());
  assert.equal(n % 2, 1);
  assert.ok(n >= 10001 && n <= 59997);
});

test('--json gives dev N and preview N+2', async () => {
  const { dev, preview } = JSON.parse((await pick('--json')).stdout);
  assert.equal(preview, dev + 2);
});

test('N+2 must be free too: a held N+2 makes it take the next number', async () => {
  const srv = await holdPort(40003);
  assert.ok(srv, 'could not hold a test port');
  try {
    // range 40001..40007: 40001 needs 40003 (held); 40003 itself is held; 40005 needs 40007: free
    const { stdout } = await pick('--min', '40001', '--max', '40007', '--tries', '8');
    assert.equal(Number(stdout.trim()), 40005);
  } finally { srv.close(); }
});

test('avoids ports named in another project config', async () => {
  const dir = tmp('proj');
  fs.mkdirSync(path.join(dir, 'other'));
  fs.writeFileSync(path.join(dir, 'other', 'package.json'), JSON.stringify({ scripts: { dev: 'astro dev --port 45001' } }));
  const { stdout } = await run(process.execPath, [SCRIPT, '--scan', dir, '--min', '45001', '--max', '45007', '--tries', '6']);
  assert.ok([45003, 45005].includes(Number(stdout.trim()))); // 45001 is reserved; any other free pair will do
});

test('exits 1 when no free pair exists', async () => {
  const dir = tmp('full');
  fs.writeFileSync(path.join(dir, '.env'), 'PORT=45101\n');
  await assert.rejects(run(process.execPath, [SCRIPT, '--scan', dir, '--min', '45101', '--max', '45103', '--tries', '3']), (e) => e.code === 1);
});

test('--count 2 gives two distinct odd ports', async () => {
  const [a, b] = (await pick('--count', '2')).stdout.trim().split(' ').map(Number);
  assert.notEqual(a, b);
  assert.ok(a % 2 === 1 && b % 2 === 1);
});

test('--port N --write: N is kept when N and N+2 are free; scripts get the flags, other parts stay', async () => {
  const file = pkgFile({ dev: 'node tools/check-components.mjs; astro dev --port 18237 --host localhost', preview: 'astro preview --port <preview-port>', build: 'astro build' });
  const { stdout, stderr } = await pick('--port', '34417', '--write', file);
  assert.equal(stdout.trim(), '34417');
  assert.equal(stderr, '');
  const { scripts } = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(scripts.dev, 'node tools/check-components.mjs; astro dev --port 34417 --host 127.0.0.1');
  assert.equal(scripts.preview, 'astro preview --port 34419 --host 127.0.0.1');
  assert.equal(scripts.build, 'astro build');
});

test('--write fills in missing scripts and a script that does not run astro', async () => {
  const file = pkgFile({ dev: 'node server.js' });
  const { stdout } = await pick('--port', '34421', '--write', file);
  assert.equal(stdout.trim(), '34421');
  const { scripts } = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(scripts.dev, 'astro dev --port 34421 --host 127.0.0.1');
  assert.equal(scripts.preview, 'astro preview --port 34423 --host 127.0.0.1');
});

test('--port N --write: a taken N picks a new pair, says so, and writes the new numbers', async () => {
  const srv = await holdPort(34431);
  assert.ok(srv, 'could not hold a test port');
  try {
    const file = pkgFile({});
    const { stdout, stderr } = await pick('--port', '34431', '--write', file);
    const n = Number(stdout.trim());
    assert.notEqual(n, 34431);
    assert.match(stderr, /not free.*progress file/);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).scripts.preview, `astro preview --port ${n + 2} --host 127.0.0.1`);
  } finally { srv.close(); }
});

test('the package.json being written does not reserve its own port', async () => {
  const dir = tmp('self');
  const file = path.join(dir, 'package.json');
  fs.writeFileSync(file, JSON.stringify({ scripts: { dev: 'astro dev --port 34441 --host 127.0.0.1', preview: 'astro preview --port 34443 --host 127.0.0.1' } }));
  const { stdout } = await run(process.execPath, [SCRIPT, '--scan', dir, '--port', '34441', '--write', file]);
  assert.equal(stdout.trim(), '34441');
});

test('--write without --port picks a pair itself', async () => {
  const file = pkgFile({});
  const n = Number((await pick('--write', file)).stdout.trim());
  const { scripts } = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(scripts.dev, `astro dev --port ${n} --host 127.0.0.1`);
  assert.equal(scripts.preview, `astro preview --port ${n + 2} --host 127.0.0.1`);
});

test('a missing package.json fails with a clear message', async () => {
  await assert.rejects(pick('--write', path.join(empty, 'nope.json')), (e) => e.code === 2 && /cannot read/.test(e.stderr));
});
