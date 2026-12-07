// Tracking is off unless the build says it is the real live site (tools/tracking-switch.mjs), and the check that
// proves it on a built folder or a live page (tools/check-tracking.mjs) tells the two cases apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync, execFile } from 'node:child_process';
import { applyTrackingSwitch } from '../tools/tracking-switch.mjs';

const CHECK = path.resolve(new URL('../tools/check-tracking.mjs', import.meta.url).pathname);
const GTM = '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM' + '-TEST123"></script>'; // a made-up id
const run = (args) => spawnSync(process.execPath, [CHECK, ...args], { encoding: 'utf8' });

test('a plain build (no SITE_ENV) switches tracking off', () => {
  const env = {};
  assert.equal(applyTrackingSwitch(env), false);
  assert.equal(env.MARKSTAGE_NO_TRACKING, '1');
});

test('any other SITE_ENV (staging, preview, empty) is also off', () => {
  for (const SITE_ENV of ['staging', 'preview', '', 'Production', 'prod']) {
    const env = { SITE_ENV };
    assert.equal(applyTrackingSwitch(env), false, SITE_ENV);
    assert.equal(env.MARKSTAGE_NO_TRACKING, '1', SITE_ENV);
  }
});

test('SITE_ENV=production leaves tracking to the head kit', () => {
  const env = { SITE_ENV: 'production' };
  assert.equal(applyTrackingSwitch(env), true);
  assert.equal(env.MARKSTAGE_NO_TRACKING, undefined);
});

test('a production preview build keeps the Markstage server\'s own no-tracking flag', () => {
  const env = { SITE_ENV: 'production', MARKSTAGE_NO_TRACKING: '1' };
  assert.equal(applyTrackingSwitch(env), false);
  assert.equal(env.MARKSTAGE_NO_TRACKING, '1');
});

test('importing the file in a build with no SITE_ENV sets the flag in the real environment', () => {
  const r = spawnSync(process.execPath, ['-e', "await import(process.argv[1]); console.log(process.env.MARKSTAGE_NO_TRACKING)", path.resolve(new URL('../tools/tracking-switch.mjs', import.meta.url).pathname)], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(r.stdout.trim(), '1', r.stderr);
});

test('the check passes a built folder with no tracking and fails one with it, naming the tool and the page', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-tracking-'));
  try {
    fs.mkdirSync(path.join(dir, 'about'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<html><head><title>x</title></head><body>hi</body></html>');
    fs.writeFileSync(path.join(dir, 'about', 'index.html'), '<html><head></head><body>about</body></html>');
    assert.equal(run([dir, '--expect', 'none']).status, 0);
    assert.equal(run([dir, '--expect', 'present']).status, 1);
    fs.writeFileSync(path.join(dir, 'about', 'index.html'), `<html><head>${GTM}</head><body>about</body></html>`);
    const bad = run([dir, '--expect', 'none']);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Tag Manager \(1 of 2 page\(s\), e\.g\. about/);
    assert.equal(run([dir, '--expect', 'present']).status, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('an empty folder is a failure, not a pass', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-tracking-'));
  try {
    assert.equal(run([dir, '--expect', 'none']).status, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the check reads one live page by address', async () => {
  let body = '<html><head></head><body>x</body></html>';
  const server = http.createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(body); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  // async, because a blocking spawnSync would also block the little server in this same process
  const runAsync = (args) => new Promise((resolve) => {
    execFile(process.execPath, [CHECK, ...args], (e, stdout, stderr) => resolve({ status: e ? e.code : 0, stdout, stderr }));
  });
  try {
    assert.equal((await runAsync([url, '--expect', 'present'])).status, 1);
    body = `<html><head>${GTM}</head><body>x</body></html>`;
    assert.equal((await runAsync([url, '--expect', 'present'])).status, 0);
    assert.equal((await runAsync([url, '--expect', 'none'])).status, 1);
  } finally {
    server.close();
  }
});

test('a wrong command is refused', () => {
  assert.equal(run([]).status, 2);
  assert.equal(run(['dist']).status, 2);
});
