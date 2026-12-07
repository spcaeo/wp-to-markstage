#!/usr/bin/env node
// Picks free ports for a new site's local servers (dev and preview), once, at the very start of a conversion.
// Rules: a random ODD 5-digit number (default 10001 to 59999), never a common port (3000, 4321, 5173, 8080 are
// below the range anyway; a few well-known 5-digit ports are skipped too), nothing listening on it on 127.0.0.1,
// 0.0.0.0 or ::1, and not named as a port in another project's config. If a number is taken, it tries the next odd
// number. Prints the chosen ports; exits 1 if it cannot find enough after --tries attempts.
//
//   node pick-port.mjs                      one port, e.g. 34417
//   node pick-port.mjs --count 2            dev and preview, e.g. 34417 34419
//   node pick-port.mjs --count 2 --json     {"ports":[34417,34419]}
//   node pick-port.mjs --scan ~/Projects    also avoid ports named in configs under that folder (repeatable;
//                                           default: the folder above the current one, i.e. sibling projects)
//   node pick-port.mjs --min 20001 --max 29999 --tries 100
//
//   node pick-port.mjs --write [package.json]
//                                           picks a dev port N and a preview port N+2 (both free), writes them into
//                                           the "dev" and "preview" scripts (`astro dev --port N --host 127.0.0.1`,
//                                           `astro preview --port N+2 --host 127.0.0.1`), prints "N N+2". Other
//                                           parts of an existing script (a release stamp before `astro dev`) stay;
//                                           a placeholder such as --port <dev-port> is replaced. If the
//                                           scripts already carry a port from an earlier run it keeps them (so every
//                                           session reuses the same ports); add --force to pick new ones.
//
// ADAPT: nothing for a normal Astro site. Settings (range, skipped ports) are the constants near the top.
// Also write the ports into conversion/PROGRESS.md. Node.js only, no packages.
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
const force = args.includes('--force');
const writeAt = args.indexOf('--write');
const pkgPath = writeAt >= 0 ? (args[writeAt + 1] && !args[writeAt + 1].startsWith('--') ? args[writeAt + 1] : 'package.json') : null;
const scanDirs = many('scan');
if (!scanDirs.length) scanDirs.push(path.dirname(process.cwd()));
if (min % 2 === 0) min += 1;
if (!(min >= 1024 && max <= 65535 && min <= max && count >= 1 && tries >= 1) || (pkgPath && max < min + 2)) {
  console.error('pick-port: bad options (need 1024 <= min <= max <= 65535, count >= 1, tries >= 1)');
  process.exit(2);
}

// well-known 5-digit ports some tools use by default (memcached, MongoDB, gRPC examples, Markstage's own default)
const WELL_KNOWN = new Set([11211, 18237, 27017, 27019, 35729, 50051, 54321]);

/** Ports named in other projects' config files (package.json scripts, .env, astro/vite configs, compose files). */
function reservedPorts(dirs) {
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
      else if (NAMES.test(e.name) && budget-- > 0) {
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

/** the port in an existing script such as `astro dev --port 31337 --host 127.0.0.1`, or null */
const portIn = (script) => Number(/--port[ =](\d{4,5})\b/.exec(script ?? '')?.[1]) || null;

/**
 * A script with the port set: an existing `--port <anything>` (also a placeholder like <dev-port>) gets the number;
 * an `astro dev` / `astro preview` without a port gets the flags appended; no script (or one that does not run
 * astro) becomes the plain command. Other parts of the script (a release stamp before it, say) stay.
 */
function withPort(script, command, port) {
  const host = '--host 127.0.0.1';
  if (typeof script === 'string' && script.includes(command)) {
    let out = /--port[ =]\S+/.test(script) ? script.replace(/--port[ =]\S+/, `--port ${port}`) : `${script} --port ${port}`;
    if (!/--host\b/.test(out)) out += ` ${host}`;
    return out;
  }
  return `${command} --port ${port} ${host}`;
}

function readPackage(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    console.error(`pick-port: cannot read ${file} (${e.code === 'ENOENT' ? 'file not found' : e.message})`);
    process.exit(2);
  }
}

// --write: reuse the ports already written by an earlier run, unless --force
let pkg = null;
if (pkgPath) {
  pkg = readPackage(pkgPath);
  const dev = portIn(pkg.scripts?.dev);
  const prev = portIn(pkg.scripts?.preview);
  if (dev && prev && !force) {
    console.log(json ? JSON.stringify({ ports: [dev, prev], kept: true }) : `${dev} ${prev}`);
    process.exit(0);
  }
}

const reserved = reservedPorts(scanDirs);
const odd = Math.floor((max - min) / 2) + 1; // how many odd numbers are in the range
let n = Math.floor(Math.random() * odd);
const picked = [];
for (let t = 0; t < tries && picked.length < count; t++, n++) {
  const port = min + 2 * (n % odd);
  if (pkgPath && port + 2 > max) continue; // the preview port (+2) must fit in the range too
  if (picked.includes(port) || WELL_KNOWN.has(port) || reserved.has(port)) continue;
  if (!(await isFree(port))) continue;
  if (pkgPath && (WELL_KNOWN.has(port + 2) || reserved.has(port + 2) || !(await isFree(port + 2)))) continue;
  picked.push(port);
}
if (picked.length < count) {
  console.error(`pick-port: found ${picked.length} of ${count} free odd port(s) after ${tries} tries in ${min}-${max}`);
  process.exit(1);
}

if (pkgPath) {
  const dev = picked[0];
  const preview = dev + 2;
  pkg.scripts = { ...pkg.scripts, dev: withPort(pkg.scripts?.dev, 'astro dev', dev), preview: withPort(pkg.scripts?.preview, 'astro preview', preview) };
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
  console.log(json ? JSON.stringify({ ports: [dev, preview], written: pkgPath }) : `${dev} ${preview}`);
} else {
  console.log(json ? JSON.stringify({ ports: picked }) : picked.join(' '));
}
