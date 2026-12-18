import assert from 'node:assert/strict';
import fs from 'node:fs';
import { marksProblem, unrecorded } from '../tools/content/paperMarks.mjs';
import { applyMarks, buildPapers, paperOf, splitLabel } from '../tools/content/papers.mjs';
import { gotMarks, nextGot, papersToReview, reviewItems, buildPaperResult, nextMark, paperAssignments, paperScoreProblem, papersFinishHomework, resultText, sectionName, weakTopics, lessonPapers, papersGiven, searchPapers, withPaperLines, withoutPaperLines } from '../src/utils/pastPapers.js';

// Ids → papers
assert.equal(paperOf('khs02-y8-t4-pa-q7').paper.title, undefined);
assert.equal(paperOf('khs02-y8-t4-pa-q7').paper.exam, 'Term 4');
assert.equal(paperOf('bbhs2020e1-q11a').paper.course, 'Extension 1');   // not swallowed by bbhs2020
assert.equal(paperOf('y7-1a-q1'), null);
assert.equal(paperOf('car2020s-q11'), null);
assert.deepEqual(splitLabel('s2-p4q1a'), { section: 's2-p4', label: '1a' });
assert.deepEqual(splitLabel('mc3'), { section: '', label: '3' });
assert.deepEqual(splitLabel('q8a-iii'), { section: '', label: '8aiii' });
const entry = (id, meta) => ({ q: { id, meta }, topicId: 't' });
const { papers: [bar] } = buildPapers(['bar2020-q13aii', 'bar2020-q13aiii', 'bar2020-q13aiv', 'bar2020-q13ai', 'bar2020-q12a', 'bar2020-q12av', 'bar2020-mc2', 'bar2020-q14', 'bar2020-q14a'].map((id) => entry(id)));
assert.deepEqual(bar.qs.map((x) => x[1]), ['2', '12a', '13ai', '13aii', '13aiii', '13aiv', '14a']);

// Homework text ↔ papers
const P = [{ id: 'a', title: 'Knox 2021 Trial · Advanced' }];
const text = withPaperLines('Show working', P);
assert.equal(withoutPaperLines(text, P), 'Show working');
assert.deepEqual(lessonPapers({ homework: text, homeworkPapers: P }), P);
assert.deepEqual(lessonPapers({ homework: '', homeworkPapers: P }), []);   // deleted elsewhere
assert.deepEqual(papersGiven([{ id: '1', date: '2026-12-01', homework: text, homeworkPapers: P }, { id: '2', date: '2026-12-08', homework: text, homeworkPapers: P }]), { a: '2026-12-08' });
assert.deepEqual(papersGiven([{ id: '1', date: '2026-12-01', homework: text, homeworkPapers: P }], { excludeIds: ['1'] }), {});

// Search
const L = [{ id: '1', grade: 12, title: 'Knox Grammar School 2021 Trial', course: 'Extension 2' }, { id: '2', grade: 8, title: 'North Sydney Boys High School 2019 Yearly' }, { id: '3', grade: 12, title: "The King's School 2022 Trial", course: 'Advanced' }];
const s = (q) => searchPapers(L, q).map((p) => p.id).join('');
assert.equal(s('knox ext2'), '1'); assert.equal(s('nsb 2019'), '2'); assert.equal(s('y8'), '2'); assert.equal(s('kings'), '3'); assert.equal(s('trial 12'), '13'); assert.equal(s('zzz'), ''); assert.equal(s(''), '123');
// Marking
assert.deepEqual([nextMark(), nextMark('x'), nextMark('h')], ['x', 'h', '']);
const Q = [['q1', '1', '', 't1'], ['q2', '2', '', 't1'], ['q3', '3', '', 't2'], ['q4', '4', '', 't2']];
const res = buildPaperResult(Q, { q1: 'x', q3: 'h', q4: '', gone: 'x' }, { markedAt: 'now' });
assert.deepEqual(res, { marks: { q1: 'x', q3: 'h' }, right: 2.5, count: 4, markedAt: 'now' });
assert.equal(resultText(res), '2.5/4');
assert.equal(resultText(buildPaperResult(Q, {}, { score: '0', total: '50', markedAt: 'now' })), '0/50');
assert.equal(paperScoreProblem('', ''), ''); assert.equal(paperScoreProblem('41.5', '50'), '');
assert.ok(paperScoreProblem('5', '')); assert.ok(paperScoreProblem('51', '50'));
assert.deepEqual(weakTopics({ qs: Q, topics: { t1: 'Surds' } }, { q1: 'x', q3: 'h' }).map((t) => [t.title, t.lost, t.count]), [['Surds', 1, 2], ['t2', 0.5, 2]]);
assert.equal(papersFinishHomework({ homework: text, homeworkPapers: P }, { a: res }), false);   // extra note left
assert.equal(papersFinishHomework({ homework: withPaperLines('', P), homeworkPapers: P }, { a: res }), true);
assert.equal(papersFinishHomework({ homework: withPaperLines('', P), homeworkPapers: P }, {}), false);
const lesson = (id, date, more) => ({ id, date, homework: text, homeworkPapers: P, ...more });
assert.deepEqual(paperAssignments([lesson('new', '2026-12-08', { paperMarks: { a: res } }), lesson('old', '2026-12-01'), lesson('ex', '2026-12-02', { homeworkStatus: 'excused' })]).map((x) => x.session.id), ['old', 'new']);
assert.deepEqual(['s1', 'pb', 's2-p4', 'nc', 'a', 'alg'].map(sectionName), ['Section 1', 'Part B', 'Section 2 · Part 4', 'Non-calculator', 'Section A', 'Algebra']);
// Solve together: one entry per paper, shared misses once, reviewed ones gone, paper order kept
const g = [lesson('A', '2026-12-08', { studentName: 'A', paperMarks: { a: { marks: { q3: 'x', q1: 'h', old: 'x' } } } }), lesson('B', '2026-12-08', { studentName: 'B', paperMarks: { a: { marks: { q3: 'x', q2: 'x' }, reviewed: ['q2'] } } })];
const [rev, ...none] = papersToReview(g);
assert.equal(none.length, 0); assert.equal(rev.count, 3);
assert.deepEqual(reviewItems(rev, { qs: [['q1', '1', ''], ['q2', '2', ''], ['q3', '3a', 's2']] }).map((i) => [i.id, i.title, i.who.map((w) => w.name).join('')]), [['q1', 'Q1', 'A'], ['q3', 'Q3a · Section 2', 'AB'], ['old', 'Question', 'A']]);
assert.deepEqual(papersToReview([lesson('A', '2026-12-08')]), []);
assert.deepEqual(buildPaperResult(Q, { q1: 'x' }, { markedAt: 'n', reviewed: ['q1', 'q3'] }).reviewed, ['q1']);   // re-marking keeps what was reviewed
// Printed marks
const mk = applyMarks({ id: 'p', qs: [['a', '1', '', 't1'], ['b', '11a', '', 't1'], ['c', '11b1', '', 't2']] }, { 1: 1, '11ai': 2, '11aii': 3, '11bi': 2, '11c': 4 });
assert.equal(mk.problem, undefined); assert.equal(mk.paper.total, 12);
assert.deepEqual(mk.paper.qs.map((q) => [q[0], q[4]]), [['a', 1], ['b', 5], ['c', 2], ['~11c', 4]]);
assert.ok(applyMarks({ id: 'p', qs: [['a', '24a', '', 't'], ['b', '24b', '', 't']] }, { 24: 5 }).problem);   // the split is not printed: never guessed
assert.deepEqual([nextGot(undefined, 1), nextGot(0, 1), nextGot(undefined, 3), nextGot(0, 3), nextGot(1, 3), nextGot(2, 3), nextGot('h', 3)], [0, '', 0, 1, 2, '', 2]);
assert.equal(gotMarks('x', 3), 0);
const pr = buildPaperResult(mk.paper.qs, { b: 3, '~11c': 0 }, { paperTotal: 12, markedAt: 'n', reviewed: ['b', 'c'] });
assert.deepEqual(pr, { marks: { b: 3, '~11c': 0 }, right: 2, count: 4, score: 6, total: 12, reviewed: ['b'], markedAt: 'n' });
assert.deepEqual(weakTopics(mk.paper, pr.marks).map((t) => [t.id, t.lost, t.count]), [['t1', 2, 6]]);
assert.deepEqual(papersToReview([lesson('A', '2026-12-08', { paperMarks: { a: pr } })]), []);   // b reviewed, ~11c not in the bank
// Every saved paper adds up to the total on its cover
const { totals, missing } = JSON.parse(fs.readFileSync('tools/content/paper-marks-status.json', 'utf8'));
const saved = JSON.parse(fs.readFileSync('tools/content/paper-marks.json', 'utf8'));
assert.deepEqual(Object.keys(totals).sort(), Object.keys(saved).sort());
for (const [id, t] of Object.entries(saved)) { assert.equal(Object.values(t).reduce((n, m) => n + m, 0), totals[id], id); assert.ok(!missing[id], id); }
const mp = { id: 'p', qs: [['a', '1', '', 't'], ['b', '2a', '', 't']] };
assert.equal(marksProblem(mp, { 1: 1, '2a': 2, '2b': 3 }, 6), '');
assert.match(marksProblem(mp, { 1: 1, '2a': 2 }, 6), /add up to 3/);
assert.match(marksProblem(mp, { 1: 1, 2: 5 }, 6), /no printed marks for 2a/);
const sec = { id: 'p', qs: [['a', '1', 'pa', 't'], ['b', '1', 'pb', 't'], ['c', '2', 'pb', 't']] };
assert.match(marksProblem(sec, { 1: 1, 2: 1 }, 2), /no printed marks for pa:1/);   // numbers restart: the section must be named
assert.deepEqual(applyMarks(sec, { 'pa:1': 1, 'pb:1a': 2, 'pb:1b': 1, 'pb:2': 4, 'pb:3': 2 }).paper.qs.map((q) => [q[0], q[2], q[4]]), [['a', 'pa', 1], ['b', 'pb', 3], ['c', 'pb', 4], ['~pb:3', 'pb', 2]]);
assert.deepEqual(unrecorded([{ id: 'x' }, { id: 'y' }, { id: 'z' }], { x: {} }, { missing: { y: 'r' } }), [{ id: 'z' }]);
console.log('past papers: ok');
