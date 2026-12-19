// Adds paper file names to the group paper library (src/data/paperLibrary.js): npm run papers:add -- "Y9_Ch3_Hard35_New" "Y9_Ch3_Common_Mistakes_35"
// Names are the NAS file names without the extension. Duplicates (same name ignoring case/spacing/.pdf) are skipped.
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = new URL('../../src/data/paperLibrary.js', import.meta.url);
const key = (n) => String(n).toLowerCase().replace(/\.(pdf|docx?)$/, '').replace(/[^a-z0-9]+/g, '');
const names = process.argv.slice(2).map((n) => n.trim().replace(/\.(pdf|docx?)$/i, '')).filter(Boolean);
if (!names.length) { console.error('Usage: npm run papers:add -- "<file name>" ...'); process.exit(1); }

const src = readFileSync(FILE, 'utf8');
const start = src.indexOf('PAPER_LIBRARY = [');
const end = src.indexOf('];', start);
const have = new Set([...src.slice(start, end).matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => key(m[1])));
const fresh = names.filter((n, i) => !have.has(key(n)) && names.findIndex((x) => key(x) === key(n)) === i);
names.filter((n) => !fresh.includes(n)).forEach((n) => console.log(`skip (already there): ${n}`));
if (!fresh.length) process.exit(0);
const lines = fresh.map((n) => `  '${n.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}',\n`).join('');
writeFileSync(FILE, src.slice(0, end) + lines + src.slice(end));
console.log(`added ${fresh.length}: ${fresh.join(', ')}`);
