// Stamps the release line before every build: the version from package.json (bumped on purpose), a build number
// that only goes up (the number of git commits, `git rev-list --count HEAD`, the same way Markstage counts its own
// builds), and the build time. Writes src/lib/release.generated.json, which the footer shows as
//   v1.2.0 · build 42 · Dec 7, 2026 11:40 AM EST
// Runs inside `npm run build`. `--peek` prints the current line without writing the file.
//
// Why the commit count and not a counter file: a counter file lives on one machine. When the Markstage server
// builds the site, the count would start again at 1 and the footer number would go DOWN. The commit count is the
// same on every machine that has the same history.
// Where the number comes from, in order:
//   1. MARKSTAGE_BUILD (set by Markstage's Docker build, where there is no .git folder);
//   2. `git rev-list --count HEAD`.
// With neither, a real build stops with a clear message. (`--peek` prints "build ?".)
// ADAPT: set RELEASE_TZ to your time zone (an IANA name such as Europe/London); default: this machine's zone.
// Add src/lib/release.generated.json to .gitignore (it is made by the build).
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
const outFile = path.join(ROOT, 'src/lib/release.generated.json');
const peek = process.argv.includes('--peek');

function buildNumber() {
  const fromEnv = Number(process.env.MARKSTAGE_BUILD);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  try {
    const out = execFileSync('git', ['rev-list', '--count', 'HEAD'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const n = Number(out.trim());
    if (Number.isInteger(n) && n > 0) return n;
  } catch {}
  return null;
}

const n = buildNumber();
if (n === null && !peek) {
  console.error('stamp-release: no build number. This folder has no git history and MARKSTAGE_BUILD is not set. ' +
    'Build from a git checkout, or set MARKSTAGE_BUILD to the number of commits.');
  process.exit(1);
}

// MARKSTAGE_BUILD_TIME is set by the Markstage server on publish, so the line shows the publish time
const now = new Date(process.env.MARKSTAGE_BUILD_TIME || Date.now());
const when = new Intl.DateTimeFormat('en-US', {
  timeZone: process.env.RELEASE_TZ || undefined,
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}).format(now).replace(/,(?=\s\d{1,2}:)/, '');
const release = { version: pkg.version, build: n, builtAt: now.toISOString(), line: `v${pkg.version} · build ${n ?? '?'} · ${when}` };
if (!peek) {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, JSON.stringify(release, null, 2) + '\n');
}
console.log(release.line);
