/** Missed OC / Selective / Scholarship questions (teacher review and the student's own list): what is gathered, what is hidden. Run via npm run test:homework. */
import assert from 'node:assert';
import { examMistakes, markReviewed, readReviewed, reviewedWith } from '../src/utils/examMistakes.js';

let passed = 0;
const test = (name, fn) => { fn(); passed += 1; console.log(`  ✓ ${name}`); };
const week = (exams) => ({ d1: { tests: 1, marks: 1, total: 2, secs: 60, exams: Object.fromEntries(Object.entries(exams).map(([id, wrong]) => [id, { tests: 1, marks: 1, total: 2, kinds: { topic: 1 }, types: {}, wrong }])) } });
const none = () => new Set();
const memoryStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('missed questions come from the weekly summaries, oldest week first, each id once, with its exam', () => {
  const got = examMistakes([{ id: 'u1', name: 'A', specialWeekly: { w2026_10_26: week({ 'sch-oc': ['q2', 'q3'], 'sch-selective': ['s1'] }), w2026_10_19: week({ 'sch-oc': ['q1', 'q2'] }) } }], none);
  assert.deepEqual(got.map((m) => [m.id, m.weekId, m.examId]), [
    ['q1', '2026-10-19', 'sch-oc'], ['q2', '2026-10-19', 'sch-oc'], ['q3', '2026-10-26', 'sch-oc'], ['s1', '2026-10-26', 'sch-selective'],
  ]);
  assert.deepEqual(got[1].who, [{ id: 'u1', name: 'A' }]);         // missed in both weeks, listed once
});

test('a question two students missed is one entry naming both, dated by the earlier week', () => {
  const got = examMistakes([
    { id: 'u1', name: 'A', specialWeekly: { w2026_10_26: week({ 'sch-oc': ['q1'] }) } },
    { id: 'u2', name: 'B', specialWeekly: { w2026_10_19: week({ 'sch-oc': ['q1'] }) } },
  ], none);
  assert.equal(got.length, 1);
  assert.equal(got[0].weekId, '2026-10-19');
  assert.deepEqual(got[0].who.map((w) => w.id), ['u1', 'u2']);
});

test('nothing recorded yet is an empty list, not an error', () => {
  assert.deepEqual(examMistakes([], none), []);
  [null, undefined, {}, { notAWeek: week({ 'sch-oc': ['q1'] }) }].forEach((specialWeekly) => assert.deepEqual(examMistakes([{ id: 'u1', name: 'A', specialWeekly }], none), []));
});

test('reviewed questions are hidden for that student only, from this device or from the profile', () => {
  globalThis.localStorage = memoryStorage();
  const specialWeekly = { w2026_10_26: week({ 'sch-oc': ['q1', 'q2'] }) };
  const students = [{ id: 'u1', name: 'A', specialWeekly }, { id: 'u2', name: 'B', specialWeekly }];
  markReviewed('u1', 'q1');
  assert.deepEqual([...readReviewed('u1')], ['q1']);
  assert.deepEqual(examMistakes(students).map((m) => [m.id, m.who.map((w) => w.id)]), [['q2', ['u1', 'u2']], ['q1', ['u2']]]);
  assert.deepEqual([...reviewedWith('u1', { examReviewed: ['q2'] })].sort(), ['q1', 'q2']);
  assert.deepEqual(examMistakes([students[0]], (id) => reviewedWith(id, { examReviewed: ['q2'] })), []);
});

test('blocked browser storage does not break the list', () => {
  globalThis.localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  markReviewed('u1', 'q1');
  assert.equal(examMistakes([{ id: 'u1', name: 'A', specialWeekly: { w2026_10_26: week({ 'sch-oc': ['q1'] }) } }]).length, 1);
});

console.log(`\nmistake review: ${passed} passed`);
