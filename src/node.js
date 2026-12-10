// Node helpers (not for browsers): read the package's data files from disk.
import { readFile } from 'node:fs/promises';
import { DATA_URL } from './data.js';

// A loader for loadPedalData that reads data/ with fs.
export function nodeLoader(base = DATA_URL) {
  return async (path) => JSON.parse(await readFile(new URL(path, base), 'utf8'));
}
