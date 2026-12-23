// Extra homework (sessions with homeworkOnly) must work as homework and never count as a lesson.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lessonsOnly, isHomeworkLate, paperOnlyExtras } from '../src/utils/extraHomework.js';
import { getHomeworkItems, getHomeworkHistory } from '../src/utils/homework.js';
import { findPreviousCoveredSession } from '../src/utils/lessonTopics.js';
import { deriveTopicStates, courseTopics } from '../src/utils/topicProgress.js';
import { missingRecords } from '../src/utils/lessonRecords.js';
import { homeworkLessons } from '../src/utils/studentWeakness.js';
import { mistakesForLesson } from '../src/utils/lessonMistakes.js';
import { topicHomeworkStates, toHistoryRow } from '../src/utils/homeworkTopicHistory.js';
import { buildParentReport } from '../api/_lib/parentWeeklyReport.js';
import { renderWeeklyReportBody } from '../api/_lib/weeklyReport.js';

const topic = (id, code) => ({ id, code, title: `T${code}`, label: `${code} · T${code}`, groupKey: 'Year 8' });
const lesson = { id: 'L', studentId: 's', date: '2026-12-21', startTime: '4:00 PM', endTime: '5:00 PM', subject: 'Maths', learnedTopics: [topic('y8-1a', '1A')], homework: '1A · T1A', homeworkStatus: 'checked' };
const next = { id: 'N', studentId: 's', date: '2026-12-28', startTime: '4:00 PM', endTime: '5:00 PM', subject: 'Maths' };
const extra = { id: 'X', studentId: 's', date: '2026-12-23', startTime: '', endTime: '', subject: 'Homework', homeworkOnly: true, learnedTopics: [topic('y8-5c', '5C')], homework: '5C · T5C', homeworkDueDate: '2026-12-26' };
const all = [lesson, extra, next];
const now = new Date('2026-12-24T10:00:00');

// As homework
assert.deepEqual(getHomeworkItems(all, { today: now }).map((i) => [i.sessionId, i.date, i.status]), [['X', '2026-12-23', 'todo'], ['L', '2026-12-21', 'checked']]);
assert.equal(getHomeworkHistory(all, { today: now }).length, 2);
assert.equal(topicHomeworkStates(all.map(toHistoryRow))['y8-5c'].state, 'open');
assert.equal(mistakesForLesson([{ ...extra, homeworkMarks: { 'y8-5c|A|1': 'c', 'y8-5c|A|2': 'x' } }], { studentId: 's', lessonDate: '2026-12-28' }).length, 1);
assert.equal(isHomeworkLate(extra, '2026-12-26'), false);
assert.equal(isHomeworkLate(extra, '2026-12-27'), true);
assert.equal(isHomeworkLate({ ...extra, homeworkDueDate: '' }, '2027-02-01'), false);
assert.equal(isHomeworkLate(lesson, '2026-12-22'), true);
const written = { ...extra, id: 'W', learnedTopics: [], homework: 'Finish the worksheet' };
assert.deepEqual(paperOnlyExtras([lesson, extra, written, { ...written, isHomeworkCompleted: true }, { ...written, homeworkStatus: 'deleted' }]).map((s) => s.id), ['W']);

// Never as a lesson
assert.deepEqual(lessonsOnly(all).map((s) => s.id), ['L', 'N']);
assert.equal(findPreviousCoveredSession(all, next).id, 'L');
assert.ok(!deriveTopicStates(all, '2026-12-24').has('y8-5c'));
assert.equal(courseTopics({ year: 'Year 8' }, [{ ...extra, learnedTopics: [{ id: 'y9-1a' }] }], '2026-12-24').year, 'Year 8');
assert.ok(homeworkLessons(all, '2026-12-24').every((r) => (r.session || r).id !== 'X'));
assert.deepEqual(missingRecords([{ ...extra, homework: '', learnedTopics: [], homeworkStatus: 'deleted' }], now), []);

// Reports: listed under homework, not as a lesson, a covered topic or the next lesson
const days = ['21', '22', '23', '24', '25', '26', '27'].map((d) => `2026-12-${d}`);
const curricula = { 'Year 8': { year: 'Year 8', chapters: [{ id: 'y8-1', title: 'Chapter 1: A', topics: [{ id: 'y8-1a' }] }, { id: 'y8-5', title: 'Chapter 5: E', topics: [{ id: 'y8-5c' }] }] } };
const rep = (list) => buildParentReport({ name: 'Test', days, sessions: list.filter((s) => days.includes(s.date)), allSessions: list, curricula, today: '2026-12-24' }).html;
const withExtra = rep(all); const without = rep([lesson, next]);
assert.ok(withExtra.includes('5C') && !without.includes('5C'));
assert.ok(/50%/.test(withExtra) && !/100%<\/b>/.test(withExtra));
const weekly = renderWeeklyReportBody({ name: 'T', label: 'w', days, dailyByDate: {}, calcByDate: {}, sessions: [lesson, extra], student: {} });
const html = typeof weekly === 'string' ? weekly : JSON.stringify(weekly);
assert.equal(html.split('5C · T5C').length - 1, 1);   // under Homework only
assert.match(readFileSync('src/services/teacherSessions.js', 'utf8'), /docs: lessonsOnly\(r\.docs\)/);
assert.match(readFileSync('src/utils/sessionsCache.js', 'utf8'), /lessonsOnly\(sessions\)/);
console.log('extra homework: ok');
