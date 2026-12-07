// Start the built site (npm run preview) for --built, and stop it again by its own process group.
import { spawn, execFileSync } from 'node:child_process';
import { sleep } from './browser.mjs';

// Process ids listening on a TCP port (Astro's preview starts a background server of its own,
// so the pid of the command we ran is not the server's pid).
function listeners(port) {
  try {
    return execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' }).split(/\s+/).filter(Boolean).map(Number);
  } catch {
    return [];
  }
}

async function answers(origin) {
  try {
    const r = await fetch(origin + '/', { method: 'HEAD', signal: AbortSignal.timeout(3000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

export async function startPreview(cfg, log) {
  const origin = cfg.builtOrigin;
  if (await answers(origin)) {
    log(`Preview already answers on ${origin}; using it and leaving it running.`);
    return { stop: async () => {}, started: false };
  }
  const port = new URL(origin).port;
  const [cmd, ...args] = cfg.previewCommand;
  log(`Starting preview: ${cfg.previewCommand.join(' ')}`);
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  let failedCode = null;
  child.on('exit', (code) => { if (code) failedCode = code; }); // code 0 is fine: the server may run in the background
  let stopped = false;
  let serverPids = [];
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    for (const pid of serverPids) { try { process.kill(pid, 'SIGTERM'); } catch { /* already gone */ } }
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
    await sleep(500);
    for (const pid of listeners(port)) { try { process.kill(pid, 'SIGKILL'); } catch { /* already gone */ } }
    try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ }
  };
  const t0 = Date.now();
  while (Date.now() - t0 < cfg.previewStartTimeoutMs) {
    if (failedCode) break;
    if (await answers(origin)) { serverPids = listeners(port); return { stop, started: true }; }
    await sleep(500);
  }
  await stop();
  throw new Error(`The preview server did not start on ${origin} (is the site built? run: npm run build)`);
}
