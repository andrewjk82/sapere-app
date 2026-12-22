// Which past lessons are listed as "nothing recorded", and what a late record saves.
import assert from 'node:assert/strict';
import { missingRecords, recordFields } from '../src/utils/lessonRecords.js';
import { getHomeworkItems } from '../src/utils/homework.js';

const now = new Date(2026, 11, 22, 17, 0);
const S = (id, x = {}) => ({ id, studentId: `u${id}`, date: '2026-12-21', startTime: '4:30 PM', endTime: '6:00 PM', ...x });
const ids = (list, at = now) => missingRecords(list, at).map((u) => u.sessions.map((s) => s.id).join('+')).join(',');

assert.equal(ids([S('a')]), 'a');
for (const x of [{ learnedTopics: [{ id: 't' }] }, { papersCovered: [{ title: 'P' }] }, { homework: 'x' }, { notes: 'x' }, { homeworkPapers: [{ id: 'p' }] }, { paperMarks: { p: {} } }]) assert.equal(ids([S('a', x)]), '', JSON.stringify(x));
assert.equal(ids([S('a', { learnedTopics: [], papersCovered: [], homework: ' ', notes: '', paperMarks: {} })]), 'a', 'empty values are no record');
for (const attendance of ['cancelled', 'absent', 'rescheduled']) assert.equal(ids([S('a', { attendance })]), '');
assert.equal(ids([S('a', { attendance: 'late' })]), 'a');
assert.equal(ids([S('a', { recordSkipped: true })]), '');
assert.equal(ids([S('a', { date: '2026-12-22' })]), '', 'still running');
assert.equal(ids([S('a', { date: '2026-12-22', startTime: '3:00 PM', endTime: '5:00 PM' })]), 'a', 'just over');
assert.equal(ids([S('a', { date: '2026-12-23' })]), '');
assert.equal(ids([S('a', { date: '2026-11-24' }), S('b', { date: '2026-11-23' })]), 'a', '28 days');
assert.equal(ids([S('a', { groupId: 'g' }), S('b', { groupId: 'g' }), S('c', { groupId: 'g', homework: 'x' })]), 'a+b', 'one entry per group lesson');
assert.equal(ids([S('a', { date: '2026-12-20' }), S('b'), S('c', { startTime: '9:00 AM', endTime: '10:00 AM' })]), 'b,c,a', 'newest first');

// A late record is kept as taught, and does not become homework for the student.
const saved = { ...S('a'), ...recordFields(S('a'), { topics: [{ id: 't', label: 'T' }], papers: ['P'] }) };
assert.equal(ids([saved]), '');
assert.deepEqual(saved.papersCovered, [{ title: 'P', detail: '' }]);
assert.equal(getHomeworkItems([saved], { today: now }).length, 0);
assert.deepEqual(recordFields({ homeworkStatus: 'checked' }, { topics: [{ id: 't' }] }), { learnedTopics: [{ id: 't' }] });
assert.deepEqual(recordFields({}, {}), {});
console.log('lesson records: all checks passed');
