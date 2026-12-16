import assert from 'node:assert/strict';
import { limitPaper, paperPart, papersGiven } from '../src/utils/pastPapers.js';
import { baselineOf, examsSoon, scopeOf, homeworkLessons, markedPaperIds, studentWeakness, topicsSet, weaknessByChapter } from '../src/utils/studentWeakness.js';

const today = '2026-12-16';
const T = 'y8-1a'; const U = 'y7-8a'; const V = 'y7-7a';
const stat = (date, topicId, correct, total) => ({ id: date, topicStats: { [topicId]: { correct, total } } });
const run = (x) => studentWeakness({ today, ...x });
const only = (x) => { const v = run(x); assert.equal(v.topics.length, 1); return v.topics[0]; };
assert.ok(run({ practice: [stat('2026-12-10', T, 1, 5), stat('2026-12-10', U, 1, 5), stat('2026-12-10', V, 1, 5)] }).topics.length === 3, 'topic ids exist');

// Too little to judge
assert.equal(only({ practice: [stat('2026-12-10', T, 0, 4)] }).level, 'few');
assert.equal(run({ practice: [stat('2026-12-10', T, 0, 4)] }).fixFirst.length, 0);
// Concept gap, good, unknown topic ids ignored
assert.equal(only({ practice: [stat('2026-12-10', T, 2, 10)] }).kind, 'concept');
assert.equal(only({ practice: [stat('2026-12-10', T, 10, 10)] }).level, 'good');
assert.equal(run({ practice: [stat('2026-12-10', 'undefined', 0, 10)] }).topics.length, 0);

// A paper: printed marks; right everywhere else → weak in exams
const P = { id: 'p1', title: 'Knox 2021' };
const paper = { id: 'p1', total: 10, qs: [['a', '1', '', T, 4], ['b', '2', '', T, 4], ['c', '3', '', U, 2], ['~4', '4', '', '', 0]] };
const marked = { id: 's1', date: '2026-12-12', homework: 'Past paper: Knox 2021', homeworkPapers: [P], paperMarks: { p1: { marks: { a: 0, b: 1 } } } };
assert.deepEqual(markedPaperIds([marked, { ...marked, id: 's2', paperMarks: {} }]), ['p1']);
let v = run({ sessions: [marked], papers: { p1: paper }, practice: [stat('2026-12-10', T, 18, 20)] });
let t = v.topics.find((x) => x.topicId === T);
assert.deepEqual([t.kind, t.level, t.sources.paper.got, t.sources.paper.total, t.reason], ['exam', 'weak', 1, 8, 'Lost 7 of 8 marks in past papers, but 90% right elsewhere.']);
assert.deepEqual(t.evidence[0].wrong.map((w) => w.label), ['1', '2']);
assert.equal(v.topics.find((x) => x.topicId === U).sources.paper.pct, 100);
assert.equal(v.fixFirst[0].topicId, T);
// Paper without printed marks: wrong / half questions; paper file missing: not counted
const plain = { ...paper, total: 0, qs: paper.qs.map((q) => q.slice(0, 4)) };
t = run({ sessions: [{ ...marked, paperMarks: { p1: { marks: { a: 'x', b: 'h' } } } }], papers: { p1: plain } }).topics.find((x) => x.topicId === T);
assert.deepEqual([t.sources.paper.got, t.sources.paper.total], [0.5, 2]);
assert.equal(run({ sessions: [marked] }).topics.length, 0);

// Homework ✓ ½ ✗; lessons in the future do not count
const hw = (date, marks) => ({ id: date, date, homeworkMarks: Object.fromEntries(Object.entries(marks).map(([k, m]) => [`${T}|1A|${k}`, m])) });
t = only({ sessions: [hw('2026-12-01', { 1: 'c', 2: 'h', 3: 'x', 4: 'x', 5: 'x' })] });
assert.deepEqual([t.sources.homework.got, t.sources.homework.total, t.level, t.evidence[0].wrong.length], [1.5, 5, 'weak', 4]);
// A whole topic marked ✗ looks not done: shown, not counted. One new answer does not overturn twenty old ones.
const allWrong = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 'x']));
t = only({ sessions: [hw('2026-12-01', allWrong)] });
assert.deepEqual([t.level, t.n, t.evidence[0].skipped], ['few', 0, true]);
assert.equal(only({ sessions: [hw('2026-12-01', { ...allWrong, 1: 'h' })] }).level, 'weak');
t = only({ practice: [stat('2026-12-14', T, 0, 1), stat('2026-06-01', T, 21, 21)] });
assert.ok(t.mastery > 80, String(t.mastery));
assert.match(only({ practice: [stat('2026-06-01', T, 1, 8)] }).reason, /Last tried in June/);
assert.equal(run({ sessions: [hw('2027-01-01', { 1: 'x' })] }).topics.length, 0);

// Used to be good, now wrong → forgotten; used to be wrong, now right → no longer weak
assert.equal(only({ practice: [stat('2026-09-01', T, 10, 10), stat('2026-12-10', T, 3, 8)] }).kind, 'forgotten');
t = only({ practice: [stat('2026-07-01', T, 1, 10), stat('2026-12-10', T, 10, 10)] });
assert.ok(t.level === 'good' && t.change === 90, `${t.level} ${t.change}`);

// Exam Prep totals count, but never as a trend; weak Daily Calculation explains a topic to watch
t = only({ examPrep: { stats: { byTopic: { [T]: { attempted: 10, correct: 3 } } }, progress: { byId: { q: { topicId: T, lastAt: Date.parse('2026-12-01') } } } } });
assert.deepEqual([t.kind, t.change, t.evidence[0].date], ['concept', null, '2026-12-01']);
v = run({ practice: [stat('2026-12-10', T, 7, 10)], calculation: [{ score: 12, total: 20 }] });
assert.deepEqual([v.topics[0].kind, v.calculation.pct], ['calculation', 60]);
assert.equal(only({ practice: [stat('2026-12-10', T, 7, 10)] }).kind, 'shaky');
assert.equal(weaknessByChapter(run({ practice: [stat('2026-12-10', U, 1, 5), stat('2026-12-10', V, 1, 5)] }).topics).length, 2);
assert.equal(run({ sessions: null }).topics.length, 0);
console.log('student weakness ok');

// Setting homework: which lesson, and what is already set
const L = (id, date, x = {}) => ({ id, date, ...x });
const lessons = [L('a', '2026-12-01'), L('b', '2026-12-15'), L('c', '2026-12-22'), L('d', '2026-12-29', { attendance: 'cancelled' }), L('e', '2027-01-05')];
assert.deepEqual(homeworkLessons(lessons, today).map((l) => [l.session.id, l.due]), [['b', '2026-12-22'], ['c', '2027-01-05'], ['e', '']]);
assert.deepEqual(homeworkLessons([L('b', '2026-12-15', { homeworkStatus: 'checked' }), L('c', '2026-12-22')], today).map((l) => l.session.id), ['c']);
assert.deepEqual(homeworkLessons([L('a', '2026-10-01')], today), []);
const part = paperPart(P, [paper.qs[0]], T);
assert.deepEqual(part, { id: 'p1', title: 'Knox 2021 · Q1 only', only: ['a'], topicId: T });
const partLesson = { id: 's3', date: '2026-12-14', homework: `Past paper: ${part.title}`, homeworkPapers: [part] };
assert.deepEqual([...topicsSet([partLesson, L('b', '2026-12-15', { homework: 'x', learnedTopics: [{ id: U }] }), L('c', '2026-12-13', { homework: 'x', homeworkStatus: 'checked', learnedTopics: [{ id: V }] })], today)], [[T, '2026-12-14'], [U, '2026-12-15']]);
// Only the set questions are marked and counted; the paper still counts as not set whole
assert.deepEqual([limitPaper(paper, part).total, limitPaper(paper, part).qs.length, limitPaper(paper, P)], [4, 1, paper]);
t = only({ sessions: [{ ...partLesson, paperMarks: { p1: { marks: { a: 3 } } } }], papers: { p1: paper } });
assert.deepEqual([t.topicId, t.sources.paper.got, t.sources.paper.total], [T, 3, 4]);
assert.deepEqual(papersGiven([partLesson]), {});
console.log('weak point homework ok');

// Did the homework work? Only answers after it was set count
const set = (marks, x = {}) => ({ id: 'f', date: '2026-12-08', homework: 'x', learnedTopics: [{ id: T }], homeworkFocus: [{ topicId: T, kind: 'concept', before: 35, setOn: '2026-12-09' }], homeworkMarks: Object.fromEntries(Object.entries(marks).map(([k, m]) => [`${T}|A|${k}`, m])), ...x });
const follow = (x) => { const r = run(x); return [r.followUps[0]?.status, r.followUps[0]?.after, r.fixFirst.length]; };
const old = stat('2026-12-01', T, 2, 20);
const ok9 = { 1: 'c', 2: 'c', 3: 'c', 4: 'c', 5: 'c', 6: 'c', 7: 'c', 8: 'c', 9: 'c', 10: 'x' };
assert.deepEqual(follow({ sessions: [set(ok9)], practice: [old] }), ['fixed', 90, 0]);            // no longer in "Fix first"
assert.deepEqual(follow({ sessions: [set({ 1: 'c', 2: 'c', 3: 'x', 4: 'x', 5: 'x' })], practice: [old] }), ['weak', 40, 1]);
assert.deepEqual(follow({ sessions: [set({ 1: 'c', 2: 'c', 3: 'c', 4: 'x', 5: 'x' })], practice: [old] }).slice(0, 2), ['better', 60]);
const note = (x) => run(x).followUps[0]?.note;
assert.equal(note({ sessions: [set({})], practice: [old] }), 'Homework not handed in yet.');
assert.equal(note({ sessions: [set({}, { homeworkStatus: 'submitted' })] }), 'Handed in, not marked yet.');
assert.equal(note({ sessions: [set({})], practice: [stat('2026-12-09', T, 9, 9), stat('2026-12-10', T, 1, 2)] }), '2 of 5 questions so far.');
assert.equal(note({ sessions: [set(allWrong)] }), 'The homework looks not done.');
// Replaced (topic no longer in the homework) or excused: nothing to follow. Set on a coming lesson: followed straight away
assert.equal(run({ sessions: [set(ok9, { learnedTopics: [] })] }).followUps.length, 0);
assert.equal(run({ sessions: [set(ok9, { homeworkStatus: 'excused' })] }).followUps.length, 0);
assert.equal(run({ sessions: [set({}, { date: '2026-12-22' })], practice: [old] }).followUps.length, 1);
// Weak in exams: good homework is not enough, exam questions decide
const exam = [{ topicId: T, kind: 'exam', before: 12, setOn: '2026-12-09' }];
assert.equal(note({ sessions: [set(ok9, { homeworkFocus: exam })] }), 'Homework not handed in yet.');
v = run({ sessions: [marked], papers: { p1: paper }, practice: [stat('2026-12-10', T, 18, 20)] });
assert.equal(baselineOf(v.topics.find((x) => x.topicId === T)), 13);
console.log('weak point follow-up ok');

// Exam scope: weak topics in a near exam's chapters come first
const chapterOf = (id) => run({ practice: [stat('2026-12-10', id, 0, 5)] }).topics[0].chapterId;
const pupil = { term4ExamDate: '2026-12-28', term1ExamDate: '2027-03-01', term3ExamDate: '2026-12-01', examScope: { term4: { date: '2026-12-26', chapters: [chapterOf(U)] } } };
const exams = examsSoon(pupil, today);
assert.deepEqual(exams, [{ key: 'term4', label: 'Term 4 exam', days: 12, chapters: [chapterOf(U)] }]);
const weakTwo = { practice: [stat('2026-12-10', T, 0, 20), stat('2026-12-10', U, 4, 8)] };
assert.equal(run(weakTwo).fixFirst[0].topicId, T);
assert.deepEqual(run({ ...weakTwo, exams }).fixFirst.map((x) => [x.topicId, x.exam?.days]), [[U, 12], [T, undefined]]);
assert.deepEqual(scopeOf({ ...pupil, term4ExamDate: '2027-11-20' }, 'term4'), []);               // next year's exam starts empty
assert.deepEqual(examsSoon({ ext1term2ExamDate: today }, today), [{ key: 'ext1term2', label: 'Ext 1 Term 2 exam', days: 0, chapters: [] }]);
assert.deepEqual(examsSoon(null, today), []);
console.log('weak point exam scope ok');
