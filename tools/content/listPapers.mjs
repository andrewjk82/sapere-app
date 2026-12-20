// npm run content:papers — the past-paper register, and exam-like id prefixes that are not in it yet. Reads only.
import fs from 'node:fs';
import { buildPapers, paperOf, IGNORE } from './papers.mjs';

const entries = fs.readdirSync('content/chapters').filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(`content/chapters/${f}`, 'utf8')).topics
  .flatMap((t) => t.questions.filter((q) => !q.inactive).map((q) => ({ q, topicId: t.topicId }))));
const { papers } = buildPapers(entries);
const verbose = process.argv.includes('--labels');
for (const p of papers) console.log(`Y${p.grade}\t${p.title}${p.course ? ` · ${p.course}` : ''}\t${p.count}\t${p.id}${verbose ? `\n\t${p.qs.map(([, l, s]) => (s ? `${s}:${l}` : l)).join(' ')}` : ''}`);
const unknown = {};
for (const { q } of entries) {
  if (paperOf(q.id) || IGNORE.some((i) => q.id.startsWith(`${i}-`))) continue;
  if (!/^[a-z]+\d*-?(20)?\d{2}/.test(q.id) || /^(y\d|ch\d|sch-|oc-|s\d)/.test(q.id)) continue;
  const k = q.id.replace(/-?q\d.*$/, '');
  unknown[k] = (unknown[k] || 0) + 1;
}
console.log(`\n${papers.length} papers, ${papers.reduce((n, p) => n + p.count, 0)} questions`);
const rest = Object.entries(unknown).filter(([, n]) => n > 4);
if (rest.length) console.log('Not in the register:', rest.map(([k, n]) => `${k} (${n})`).join(', '));
