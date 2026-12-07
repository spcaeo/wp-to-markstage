// Stamps the release line before every build: the version from package.json (bumped on purpose), a build number
// that only goes up (kept in .release-counter on the machine that builds, never lowered), and the build time.
// Writes src/lib/release.generated.json, which the footer shows as
//   v1.2.0 · build 42 · Dec 7, 2026 11:40 AM EST
// Runs inside `npm run build`. `--peek` prints the current line without counting a build.
// ADAPT: set RELEASE_TZ to your time zone (an IANA name such as Europe/London); default: this machine's zone.
// Add .release-counter and src/lib/release.generated.json to .gitignore, or commit the counter on purpose.
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
const counterFile = path.join(ROOT, '.release-counter');
const outFile = path.join(ROOT, 'src/lib/release.generated.json');
const peek = process.argv.includes('--peek');

let n = 0;
try { n = Number((await fs.readFile(counterFile, 'utf8')).trim()) || 0; } catch {}
if (!peek) { n += 1; await fs.writeFile(counterFile, `${n}\n`); }

// MARKSTAGE_BUILD_TIME is set by the Markstage server on publish, so the line shows the publish time
const now = new Date(process.env.MARKSTAGE_BUILD_TIME ?? Date.now());
const when = new Intl.DateTimeFormat('en-US', {
  timeZone: process.env.RELEASE_TZ || undefined,
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}).format(now).replace(/,(?=\s\d{1,2}:)/, '');
const release = { version: pkg.version, build: n, builtAt: now.toISOString(), line: `v${pkg.version} · build ${n} · ${when}` };
if (!peek) {
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, JSON.stringify(release, null, 2) + '\n');
}
console.log(release.line);
