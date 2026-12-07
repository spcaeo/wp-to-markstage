// Tiny markdown helpers.
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function cell(v, max = 400) {
  return clip(String(v ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|'), max);
}

export function table(headers, rows, max = 400) {
  if (!rows.length) return '';
  const head = `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |`;
  return `${head}\n${rows.map((r) => `| ${r.map((c) => cell(c, max)).join(' | ')} |`).join('\n')}\n`;
}

export const code = (s) => (s === '' || s == null ? '(empty)' : `\`${String(s).replace(/`/g, "'")}\``);
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
