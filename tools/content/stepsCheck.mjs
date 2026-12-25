#!/usr/bin/env node
/**
 * Full step-by-step gate (CLAUDE.md "Step-by-step solutions are always written in full detail").
 * Every NEW question leaf needs:
 *   - 5 or more steps (the "Why not the others" step does not count)
 *   - an `explain` of at least 6 words on every step
 *   - a step figure when the question (or its multipart parent) has a figure
 * A truly one-line question goes in tools/content/steps-exceptions.json: { "<id>": "reason" }.
 * Ids that already failed when the gate was added are listed in content/steps-baseline.json.
 * Skipped on Vercel so a teacher's edit in the Question Bank never blocks a deploy.
 *
 *   node tools/content/stepsCheck.mjs                   gate (exit 1 on new failures)
 *   node tools/content/stepsCheck.mjs --write-baseline  drop fixed ids from the baseline
 */
import fs from 'node:fs';
import path from 'node:path';

if (process.env.VERCEL) process.exit(0);
const DIR = 'content/chapters';
const BASELINE = 'content/steps-baseline.json';
const read = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const exceptions = read('tools/content/steps-exceptions.json', {});
const failures = new Map();

const problems = (q, parentFigure) => {
  const out = [];
  const core = (q.steps || []).filter((s) => !/^why (not|are)/i.test(s.explain || ''));
  if (core.length < 5 && !exceptions[q.id]) out.push(`${core.length} steps (min 5)`);
  const thin = core.filter((s) => String(s.explain || '').trim().split(/\s+/).length < 6).length;
  if (thin) out.push(`${thin} step(s) with a bare explain (min 6 words)`);
  if ((q.figure || parentFigure) && !core.some((s) => s.figure)) out.push('no step figure');
  return out;
};
const walk = (q, parentFigure) => {
  if (q.inactive) return;
  if (q.type === 'multipart') { q.parts.forEach((p) => walk(p, q.figure)); return; }
  const p = problems(q, parentFigure);
  if (p.length) failures.set(q.id, p);
};
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  for (const t of JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).topics) t.questions.forEach((q) => walk(q));
}

const existing = read(BASELINE, null);
if (process.argv.includes('--write-baseline')) {
  const ids = [...failures.keys()].filter((id) => !existing || existing.includes(id)).sort();
  fs.writeFileSync(BASELINE, JSON.stringify(ids, null, 0) + '\n');
  console.log(`wrote ${BASELINE}: ${ids.length} ids`);
  process.exit(0);
}
const baseline = new Set(existing || []);
const fresh = [...failures].filter(([id]) => !baseline.has(id));
console.log(`step detail: ${failures.size} short (baseline ${baseline.size}, new ${fresh.length})`);
fresh.slice(0, 40).forEach(([id, p]) => console.error(`ERROR steps ${id}: ${p.join('; ')}`));
if (fresh.length > 40) console.error(`… ${fresh.length - 40} more`);
process.exit(fresh.length ? 1 : 0);
