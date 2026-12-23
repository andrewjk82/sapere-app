import assert from 'node:assert/strict';
import { examGap, lessonBrief, monthlyResults } from '../src/utils/lessonBrief.js';
import { studentWeakness } from '../src/utils/studentWeakness.js';

const today = '2026-12-23'; const T = 'y8-1a'; const U = 'y7-8a';
const stat = (date, id, correct, total) => ({ id: date, date, topicStats: { [id]: { correct, total } } });
const view = (x) => studentWeakness({ today, ...x });
const brief = (practice, more = {}) => lessonBrief(view({ practice, ...more }), today);

assert.deepEqual(brief([]), { good: null, bad: null, enough: false, focus: null });
// A real change against the 90 days before
let b = brief([stat('2026-11-20', T, 4, 10), stat('2026-12-20', T, 9, 10), stat('2026-11-20', U, 9, 10), stat('2026-12-20', U, 3, 10)]);
assert.deepEqual([b.good.before, b.good.now, b.good.change], [40, 90, 50]);
assert.deepEqual([b.bad.before, b.bad.now], [90, 30]);
// Nothing to compare with: the level of the two weeks; 4 questions are too few
b = brief([stat('2026-12-20', T, 9, 10), stat('2026-12-20', U, 1, 4)]);
assert.deepEqual([b.good.now, b.good.change, b.bad, b.enough], [90, null, null, true]);
assert.equal(brief([stat('2026-12-20', U, 2, 10)]).bad.now, 20);
// 90% → 70% is worse, never "going well"; older than the window or after the lesson does not count
b = brief([stat('2026-11-20', T, 10, 10), stat('2026-12-20', T, 8, 10)]);
assert.equal(b.good, null);
assert.equal(brief([stat('2026-08-01', T, 0, 10), stat('2026-12-20', T, 9, 10)]).good.change, null);
// Homework all ✗ was not done
const hw = (marks) => ({ id: 'h', date: '2026-12-20', homeworkMarks: Object.fromEntries(marks.map((m, i) => [`${T}|1A|${i}`, m])) });
assert.equal(brief([], { sessions: [hw(['x', 'x', 'x', 'x', 'x'])] }).bad, null);
assert.equal(brief([], { sessions: [hw(['c', 'x', 'x', 'x', 'x'])] }).bad.now, 20);
// Today: weak first, then one to watch, else nothing
assert.equal(brief([stat('2026-12-01', T, 2, 10), stat('2026-12-01', U, 7, 10)]).focus.topicId, T);
assert.equal(brief([stat('2026-12-01', U, 7, 10)]).focus.topicId, U);
assert.equal(brief([stat('2026-12-01', U, 10, 10)]).focus, null);

const topic = view({ practice: [stat('2026-10-02', T, 1, 4), stat('2026-10-09', T, 3, 4), stat('2026-12-01', T, 4, 4)] }).topics[0];
assert.deepEqual(monthlyResults(topic), [{ month: '2026-10', n: 8, pct: 50 }, { month: '2026-12', n: 4, pct: 100 }]);
assert.equal(examGap(topic), null);
assert.deepEqual(examGap({ sources: { paper: { n: 2, pct: 50 }, homework: { got: 9, total: 10 } } }), { practice: 90, paper: 50 });
assert.equal(examGap({ sources: { paper: { n: 2, pct: 80 }, homework: { got: 9, total: 10 } } }), null);
console.log('lesson brief: ok');
