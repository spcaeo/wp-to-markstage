// Every field must be written in the content file itself. Markstage learns which fields a page has from the file's
// own data: a value the schema fills in by default (and that is missing from the file) shows on the site but is
// invisible in the editor. This check runs in every build and dev render and stops it with the exact paths.
import fs from 'node:fs';
import path from 'node:path';

function missing(parsed: unknown, raw: unknown, at: string, out: string[]) {
  if (parsed === undefined || parsed === null) return;
  if (Array.isArray(parsed)) {
    if (!Array.isArray(raw)) { out.push(at); return; }
    parsed.forEach((v, i) => missing(v, raw[i], `${at}.${i}`, out));
    return;
  }
  if (typeof parsed === 'object' && !(parsed instanceof Date)) {
    if (raw === undefined || raw === null || typeof raw !== 'object') { out.push(at); return; }
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === undefined) continue;
      // status is Markstage's own (it writes draft / publishAt when a writer changes the status)
      if (!at && (k === 'draft' || k === 'publishAt')) continue;
      const r = (raw as Record<string, unknown>)[k];
      if (r === undefined) out.push(at ? `${at}.${k}` : k);
      else missing(v, r, at ? `${at}.${k}` : k, out);
    }
    return;
  }
  if (raw === undefined) out.push(at);
}

const checked = new Set<string>();

/** Throws when the parsed entry has a value its file does not spell out. Checks each file once per process. */
export function assertExplicit(entry: { id: string; collection: string; data: unknown; filePath?: string }) {
  if (!entry.filePath || checked.has(entry.filePath)) return;
  checked.add(entry.filePath);
  const raw = JSON.parse(fs.readFileSync(path.resolve(entry.filePath), 'utf8'));
  const out: string[] = [];
  missing(entry.data, raw, '', out);
  if (out.length) {
    throw new Error(
      `${entry.filePath}: ${out.length} field(s) are filled by a schema default but not written in the file, so ` +
        `Markstage cannot show them. Write them in the file (or fix the converter):\n  ${out.slice(0, 40).join('\n  ')}`,
    );
  }
}
