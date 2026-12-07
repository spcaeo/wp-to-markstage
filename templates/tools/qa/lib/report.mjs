// Turns check results into one markdown report and one JSON file.
import { table } from './md.mjs';

const LABEL = { pass: 'PASS', warn: 'WARN', fail: 'FAIL', skip: 'SKIPPED' };
const rank = { pass: 0, skip: 0, warn: 1, fail: 2 };

export function overall(checks, strict = false) {
  let w = 'pass';
  for (const c of checks) if (rank[c.status] > rank[w]) w = c.status;
  if (strict && w === 'warn') w = 'fail';
  return w;
}

export function renderPage({ path, liveUrl, localUrl, checks, chromeNote, strict, generatedAt }) {
  const res = overall(checks, strict);
  const word = { pass: 'PASS', warn: 'PASS with warnings', fail: 'FAIL' }[res];
  const notes = {
    pass: 'Everything on the live page is also on the new page.',
    warn: 'Nothing important is missing. There are small differences to look at (layout, or extra items only on the new page).',
    fail: 'Something from the live page is missing or different on the new page. See the tables below.',
  }[res];
  let md = `# QA report for ${path}\n\n**Result: ${word}.** ${notes}\n\n`;
  md += `- Live page: ${liveUrl}\n- New page: ${localUrl}\n- Checked: ${generatedAt}\n`;
  if (strict) md += '- Strict mode: warnings count as a failure.\n';
  md += `\n## Summary\n\n`;
  const rows = checks.map((c) => [c.title, LABEL[c.status], c.headline.join(' ')]);
  if (chromeNote) rows.push(chromeNote);
  md += table(['Check', 'Result', 'What it means'], rows, 600);
  md += `\nPASS = same as live. WARN = small difference or something extra on the new page. FAIL = something from live is missing or changed.\n`;
  md += `\n## Details\n`;
  for (const c of checks) md += `\n## ${c.title}: ${LABEL[c.status]}\n\n${c.headline.join(' ')}\n\n${c.md}\n`;
  return { md, result: res };
}

export function renderChrome({ liveUrl, localUrl, check, strict, generatedAt }) {
  const res = overall([check], strict);
  const md =
    `# QA report: header, footer, menus and legal links\n\n**Result: ${LABEL[res]}.**\n\n` +
    `- Compared on: ${liveUrl} and ${localUrl}\n- Checked: ${generatedAt}\n\nThese parts are the same on every page, so they are compared once per run.\n\n` +
    `${check.headline.map((h) => `- ${h}`).join('\n')}\n\n${check.md}\n`;
  return { md, result: res };
}
