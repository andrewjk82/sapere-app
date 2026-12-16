// Printed marks of past papers. Reads content/chapters, writes only paper-marks.json and paper-marks-status.json.
//   npm run content:paper-marks                                   papers added without marks (exit 1 if any)
//   npm run content:paper-marks -- <paperId>                      the question labels that need a mark
//   npm run content:paper-marks -- <paperId> --total 80 --marks '{"1":1,"11ai":2}'   check, then save
//   npm run content:paper-marks -- <paperId> --skip "reason"      the marks are not on the paper / no paper to read
// --warn (used by content:validate): print the list only, never fail a build.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { applyMarks, buildPapers } from './papers.mjs';

const MARKS = 'tools/content/paper-marks.json';
const STATUS = 'tools/content/paper-marks-status.json';   // { totals: {paperId: cover total}, missing: {paperId: reason} }
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true });
const sorted = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => natural(a[0], b[0])));

/** Why these marks cannot be used, or '' when they can. */
export const marksProblem = (paper, marks, total) => {
  if (!marks || typeof marks !== 'object' || !Object.keys(marks).length) return 'no marks given';
  const bad = Object.entries(marks).find(([l, m]) => !/^([a-z0-9-]+:)?\d+[a-z0-9]*$/i.test(l) || !(m > 0 && Number.isInteger(m * 2)));
  if (bad) return `bad entry ${bad[0]}: ${bad[1]}`;
  const { problem } = applyMarks(paper, marks);
  if (problem) return `${problem} (not printed separately? then --skip, never split it yourself)`;
  const sum = Object.values(marks).reduce((n, m) => n + m, 0);
  return sum === total ? '' : `the marks add up to ${sum}, the cover says ${total}`;
};
export const unrecorded = (papers, marks, status) => papers.filter((p) => !marks[p.id] && !status.missing[p.id]);

const main = () => {
  const args = process.argv.slice(2);
  const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
  const papers = buildPapers(fs.readdirSync('content/chapters').filter((f) => f.endsWith('.json')).flatMap((f) => read(`content/chapters/${f}`).topics
    .flatMap((t) => t.questions.filter((q) => !q.inactive).map((q) => ({ q, topicId: t.topicId }))))).papers;
  const marks = read(MARKS); const status = read(STATUS);
  const id = args[0] && !args[0].startsWith('--') ? args[0] : null;
  if (!id) {
    const todo = unrecorded(papers, marks, status);
    if (todo.length) console.warn(`⚠️  ${todo.length} past paper(s) added without printed marks:\n${todo.map((p) => `   ${p.id} — ${p.title} (${p.count} questions)`).join('\n')}\n   Read the marks off the paper and save them: npm run content:paper-marks -- <paperId>`);
    const broken = papers.filter((p) => marks[p.id] && marksProblem(p, marks[p.id], status.totals[p.id]));
    for (const p of broken) console.warn(`⚠️  ${p.id}: ${marksProblem(p, marks[p.id], status.totals[p.id])}`);
    if (!todo.length && !broken.length) console.log(`past paper marks: ${Object.keys(marks).length} papers, nothing new to record`);
    process.exitCode = (todo.length || broken.length) && !args.includes('--warn') ? 1 : 0;
    return;
  }
  const paper = papers.find((p) => p.id === id);
  if (!paper) { console.error(`No paper "${id}". See npm run content:papers; a new id shape needs a line in tools/content/papers.mjs.`); process.exitCode = 1; return; }
  if (opt('--skip')) { if (marks[id]) { console.error(`${id} already has marks.`); process.exitCode = 1; return; } status.missing[id] = opt('--skip'); } else if (opt('--marks')) {
    const given = JSON.parse(opt('--marks')); const total = Number(opt('--total'));
    const problem = marksProblem(paper, given, total);
    if (problem) { console.error(`Not saved — ${problem}`); process.exitCode = 1; return; }
    marks[id] = sorted(given); status.totals[id] = total; delete status.missing[id];
    fs.writeFileSync(MARKS, `{\n${Object.entries(sorted(marks)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  } else { console.log(`${id} — ${paper.title}\n${paper.qs.map(([, l, s]) => (s ? `${s}:${l}` : l)).join(' ')}\n${marks[id] ? `marks saved, total ${status.totals[id]}` : `no marks${status.missing[id] ? ` (${status.missing[id]})` : ''}`}`); return; }
  fs.writeFileSync(STATUS, `${JSON.stringify({ totals: sorted(status.totals), missing: sorted(status.missing) }, null, 1)}\n`);
  console.log(`saved ${id}`);
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
