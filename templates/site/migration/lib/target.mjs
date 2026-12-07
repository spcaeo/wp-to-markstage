// Where the page converter writes, and what it must never overwrite. Pure helpers, with a test (test/target.test.mjs).
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/**
 * The page file and the stamp file (the copy of what the converter last wrote, for edit protection) of one page.
 * With `outDir` (the `--out <folder>` option) both go in a scratch folder and there is no stamp: a scratch run has
 * nothing to protect, and it never touches the committed pages.
 */
export function pageTargets({ root, pagesDir, stampDir, outDir, slug }) {
  if (outDir) return { out: path.join(path.resolve(outDir), `${slug}.json`), stamp: null };
  return { out: path.join(root, pagesDir, `${slug}.json`), stamp: path.join(root, stampDir, `${slug}.json`) };
}

/**
 * Which of these files have changes git has not committed (edited, staged, or new)? `--force` must not replace
 * those: they may be another builder's work in progress. Returns [] when this is not a git folder.
 */
export function uncommitted(files, cwd) {
  if (!files.length) return [];
  try {
    const out = execFileSync('git', ['status', '--porcelain', '--', ...files], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.split('\n').filter(Boolean).map((l) => l.slice(3));
  } catch {
    return [];
  }
}
