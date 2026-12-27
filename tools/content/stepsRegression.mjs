#!/usr/bin/env node
/**
 * Editing gate (CLAUDE.md "Writing and editing steps: one checklist").
 * Compares every changed question with its earlier version and fails when an edit
 * loses something: a calculation, a step figure, or most of the working.
 * It also requires a changed "Hence" sub-part to say which earlier part it uses, and, when the
 * question has a figure, a fresh step figure on every new or edited step that names a side, angle,
 * area, region, point or line.
 *
 *   node tools/content/stepsRegression.mjs                    working tree vs origin/main
 *   node tools/content/stepsRegression.mjs --from A --to B    two git revisions
 *
 * A deliberate removal (a wrong line) goes in tools/content/steps-exceptions.json.
 * Skipped on Vercel so a teacher's edit in the Question Bank never blocks a deploy.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

if (process.env.VERCEL) process.exit(0);
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] });
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
let from = arg('--from');
const to = arg('--to');
try { from = from || git('merge-base', 'HEAD', 'origin/main').trim(); } catch {
  console.log('steps regression: skipped (no git history)'); process.exit(0);
}
const exceptions = fs.existsSync('tools/content/steps-exceptions.json')
  ? JSON.parse(fs.readFileSync('tools/content/steps-exceptions.json', 'utf8')) : {};

const parents = new Map();
const leaves = (text, out) => {
  const walk = (q, parentFigure) => (q.type === 'multipart'
    ? q.parts.forEach((p) => walk(p, q.figure?.svg))
    : (parentFigure && parents.set(q.id, parentFigure), out.set(q.id, q)));
  for (const t of JSON.parse(text).topics) t.questions.forEach((q) => walk(q));
};
const changed = git('diff', '--name-only', from, ...(to ? [to] : []), '--', 'content/chapters')
  .split('\n').filter((f) => f.endsWith('.json'));
const before = new Map();
const after = new Map();
for (const f of changed) {
  try { leaves(git('show', `${from}:${f}`), before); } catch { /* new file */ }
  try { leaves(to ? git('show', `${to}:${f}`) : fs.readFileSync(f, 'utf8'), after); } catch { /* deleted */ }
}

const core = (q) => (q.steps || []).filter((s) => !/^why (not|are)/i.test(s.explain || ''));
const stats = (q) => {
  const work = core(q).map((s) => s.work || '').join(' ');
  return {
    relations: (work.match(/=|<|>|\\le\b|\\ge\b|\\approx|\\Rightarrow/g) || []).length,
    length: work.replace(/\\[()]|\\d?frac|\\left|\\right|\\[,;q ]|\\quad|[{}\s]/g, '').length,
    figures: core(q).filter((s) => s.figure).length,
  };
};
const GEOMETRY = /\b(sides?|angles?|areas?|lengths?|radius|radii|diameter|triangles?|hypotenuse|altitude|arcs?|sector|region|shaded?|chord|midpoint|points?|lines?|rays?|circle|perpendicular|parallel)\b|\\angle|\\triangle/i;
const needsFigures = (q, parentFigure, old) => {
  const stem = q.figure?.svg || parentFigure;
  if (!stem) return null;
  const kept = new Set((old?.steps || []).map((s) => `${s.explain}|${s.work}`));
  const missing = [];
  const repeated = [];
  let previous = stem;
  core(q).forEach((s, i) => {
    const svg = s.figure?.svg;
    const edited = !kept.has(`${s.explain}|${s.work}`);
    if (edited && !svg && GEOMETRY.test(`${s.explain} ${s.work}`)) missing.push(i + 1);
    if (svg && svg === previous && edited) repeated.push(i + 1);
    if (svg) previous = svg;
  });
  const out = [];
  if (missing.length) out.push(`step ${missing.join(', ')} uses a side/angle/area/point but has no figure`);
  if (repeated.length) out.push(`step ${repeated.join(', ')} repeats the earlier figure unchanged`);
  return out.length ? out.join('; ') : null;
};
const failures = [];
let checked = 0;
for (const [id, q] of after) {
  const old = before.get(id);
  if (q.inactive || exceptions[id] || (old && JSON.stringify(old.steps) === JSON.stringify(q.steps))) continue;
  checked += 1;
  const out = [];
  if (old?.steps?.length) {
    const a = stats(old); const b = stats(q);
    if (b.relations < a.relations) out.push(`calculation lost: ${a.relations} → ${b.relations} equals/inequality signs`);
    if (b.length < a.length * 0.9) out.push(`working shorter: ${a.length} → ${b.length} characters`);
    if (b.figures < a.figures) out.push(`step figure lost: ${a.figures} → ${b.figures}`);
  }
  if (/\bHence\b/.test(q.stem || '') && !core(q).some((s) => /\bpart\b|\([ivx]+\)/i.test(s.explain || ''))) {
    out.push('"Hence" question: no step says which earlier part is used');
  }
  const fig = needsFigures(q, parents.get(id), old);
  if (fig) out.push(fig);
  if (out.length) failures.push(`ERROR steps ${id}: ${out.join('; ')}`);
}
console.log(`steps regression: ${checked} changed, ${failures.length} failing`);
failures.slice(0, 60).forEach((l) => console.error(l));
process.exit(failures.length ? 1 : 0);
