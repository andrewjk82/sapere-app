import assert from 'node:assert/strict';
import { buildPapers, paperOf, splitLabel } from '../tools/content/papers.mjs';
import { lessonPapers, papersGiven, searchPapers, withPaperLines, withoutPaperLines } from '../src/utils/pastPapers.js';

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
console.log('past papers: ok');
