#!/usr/bin/env node
// Picks free ports for a new site's local servers (dev and preview), once, at the very start of a conversion.
// Rules: a random ODD 5-digit number N (default 10001 to 59999), never a common port (3000, 4321, 5173, 8080 are
// below the range anyway; a few well-known 5-digit ports are skipped too), nothing listening on N or on N+2 (the
// preview port) on 127.0.0.1, 0.0.0.0 or ::1, and neither named as a port in another project's config. If a pair is
// taken it tries the next odd number. Exits 1 if it finds no free pair after --tries attempts.
//
//   node pick-port.mjs                      prints one number N: dev port N, preview port N+2   e.g. 34417
//   node pick-port.mjs --port 34417         wants this N; checks N and N+2 are still free. If not, it picks a new
//                                           pair and says so on stderr (then update the progress file)
//   node pick-port.mjs --port 34417 --write package.json
//                                           also rewrites the "dev" script to `astro dev --port N --host 127.0.0.1`
//                                           and "preview" to `astro preview --port N+2 --host 127.0.0.1`, replacing
//                                           any port or host flag already there (a starter's default port, a
//                                           placeholder like <dev-port>). Anything else in the script (a release
//                                           stamp before `astro dev`) stays. Prints the final N.
//   node pick-port.mjs --write package.json picks a pair itself, then writes it
//   node pick-port.mjs --json               {"dev":N,"preview":N+2}
//   node pick-port.mjs --count 2            two free ports that need not be N and N+2 (older form)
//   node pick-port.mjs --scan ~/Projects    also avoid ports named in configs under that folder (repeatable;
//                                           default: the folder above the current one, i.e. sibling projects)
//   node pick-port.mjs --min 20001 --max 29999 --tries 100
//
// ADAPT: nothing for a normal Astro site. Settings (range, skipped ports) are the constants near the top.
// Write N into conversion/PROGRESS.md too, so every later session reuses the same ports. Node.js only, no packages.
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt;
};
const many = (name) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] ? [args[i + 1]] : []));
const count = Number(opt('count', 1));
let min = Number(opt('min', 10001));
const max = Number(opt('max', 59999));
const tries = Number(opt('tries', 50));
const json = args.includes('--json');
const wantedAt = args.indexOf('--port');
const wanted = wantedAt >= 0 ? Number(args[wantedAt + 1]) : null;
const writeAt = args.indexOf('--write');
const pkgPath = writeAt >= 0 ? (args[writeAt + 1] && !args[writeAt + 1].startsWith('--') ? args[writeAt + 1] : 'package.json') : null;
const scanDirs = many('scan');
if (!scanDirs.length) scanDirs.push(path.dirname(process.cwd()));
if (min % 2 === 0) min += 1;
if (!(min >= 1024 && max <= 65535 && min <= max && count >= 1 && tries >= 1) || max < min + 2 || (wanted !== null && !(wanted >= 1024 && wanted + 2 <= 65535))) {
  console.error('pick-port: bad options (need 1024 <= min <= max <= 65535, count >= 1, tries >= 1, --port N with N and N+2 valid ports)');
  process.exit(2);
}

// well-known 5-digit ports some tools use by default (memcached, MongoDB, gRPC examples, Markstage's own default)
const WELL_KNOWN = new Set([11211, 18237, 27017, 27019, 35729, 50051, 54321]);

/** Ports named in other projects' config files (package.json scripts, .env, astro/vite configs, compose files). */
function reservedPorts(dirs, skipFile) {
  const found = new Set();
  const NAMES = /^(package\.json|\.env(\..*)?|(astro|vite|markstage)\.config\.(m?js|ts)|docker-compose.*\.ya?ml|compose\.ya?ml)$/;
  const RE = /(?:port|PORT)["'\s:=]*(\d{4,5})\b|--port[ =](\d{4,5})\b|(?:127\.0\.0\.1|localhost|0\.0\.0\.0):(\d{4,5})\b/g;
  let budget = 5000; // files read at most, so a huge folder cannot stall the pick
  const walk = (dir, depth) => {
    if (depth > 3 || budget <= 0) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === '.git' || e.name === 'dist') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (NAMES.test(e.name) && p !== skipFile && budget-- > 0) { // the file we are about to write does not count
        let s = '';
        try { s = fs.readFileSync(p, 'utf8').slice(0, 200_000); } catch { continue; }
        for (const m of s.matchAll(RE)) found.add(Number(m[1] ?? m[2] ?? m[3]));
      }
    }
  };
  for (const d of dirs) walk(path.resolve(d.replace(/^~(?=\/|$)/, process.env.HOME ?? '~')), 0);
  return found;
}

/** true when something answers on host:port */
const answers = (host, port) => new Promise((resolve) => {
  const s = net.connect({ host, port });
  const done = (v) => { s.destroy(); resolve(v); };
  s.setTimeout(300, () => done(false));
  s.once('connect', () => done(true));
  s.once('error', () => done(false));
});

/** true when we can listen on host:port (then we close again at once) */
const canBind = (host, port) => new Promise((resolve) => {
  const srv = net.createServer();
  srv.once('error', (e) => resolve(e.code === 'EADDRNOTAVAIL' || e.code === 'EAFNOSUPPORT')); // no such address here: not a conflict
  srv.listen({ host, port, exclusive: true }, () => srv.close(() => resolve(true)));
});

async function isFree(port) {
  for (const h of ['127.0.0.1', '::1']) if (await answers(h, port)) return false;
  for (const h of ['127.0.0.1', '0.0.0.0']) if (!(await canBind(h, port))) return false;
  return true;
}

/**
 * A script with the port set: any `--port ...` and `--host ...` already there is replaced, other parts of the script
 * (a release stamp before `astro dev`) stay. A missing script, or one that does not run astro, becomes the plain command.
 */
function withPort(script, command, port) {
  const flags = `--port ${port} --host 127.0.0.1`;
  if (typeof script === 'string' && script.includes(command)) {
    const bare = script.replace(/\s--port(?:[ =]\S+)?/g, '').replace(/\s--host(?:[ =]\S+)?/g, '');
    return bare.replace(command, `${command} ${flags}`);
  }
  return `${command} ${flags}`;
}

function readPackage(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    console.error(`pick-port: cannot read ${file} (${e.code === 'ENOENT' ? 'file not found' : e.message})`);
    process.exit(2);
  }
}

const pkg = pkgPath ? readPackage(pkgPath) : null;
const reserved = reservedPorts(scanDirs, pkgPath ? path.resolve(pkgPath) : null);
const pairMode = count === 1; // one number N means dev N and preview N+2: both must be free
const ok = async (port) => !WELL_KNOWN.has(port) && !reserved.has(port) && (await isFree(port));

const odd = Math.floor((max - min) / 2) + 1; // how many odd numbers are in the range
const picked = [];
let note = '';
if (wanted !== null) {
  if (await ok(wanted) && (!pairMode || await ok(wanted + 2))) picked.push(wanted);
  else note = `pick-port: port ${wanted} (or ${wanted + 2}, the preview port) is not free, so a new pair was picked. Update the progress file with the number printed below.`;
}
let n = Math.floor(Math.random() * odd);
for (let t = 0; t < tries && picked.length < count; t++, n++) {
  const port = min + 2 * (n % odd);
  if (pairMode && port + 2 > max) continue;
  if (picked.includes(port) || !(await ok(port))) continue;
  if (pairMode && !(await ok(port + 2))) continue;
  picked.push(port);
}
if (picked.length < count) {
  console.error(`pick-port: found ${picked.length} of ${count} free ${pairMode ? 'port pair(s) (N and N+2)' : 'odd port(s)'} after ${tries} tries in ${min}-${max}`);
  process.exit(1);
}
if (note) console.error(note);

if (pkg) {
  const dev = picked[0];
  const preview = dev + 2;
  pkg.scripts = { ...pkg.scripts, dev: withPort(pkg.scripts?.dev, 'astro dev', dev), preview: withPort(pkg.scripts?.preview, 'astro preview', preview) };
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
}
if (pairMode) console.log(json ? JSON.stringify({ dev: picked[0], preview: picked[0] + 2 }) : String(picked[0]));
else console.log(json ? JSON.stringify({ ports: picked }) : picked.join(' '));
