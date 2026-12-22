// Parent weekly report: what goes in it, and the Monday send (no real email, no Firestore).
import assert from 'node:assert/strict';
import { buildParentReport } from '../api/_lib/parentWeeklyReport.js';
import { sendWeeklyParentReports, isParentReportWindow } from '../api/_lib/parentWeeklySend.js';
import { reportWeek } from '../api/_lib/parentReportData.js';

const days = ['14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-12-${d}`);
const topic = (code) => ({ id: code, code, title: `Topic ${code}`, groupKey: 'Year 9' });
const lesson = (id, date, code, extra = {}) => ({ id, date, startTime: '4:30 PM', subject: 'Maths', learnedTopics: code ? [topic(code)] : [], homework: code ? `${code} · Topic ${code}` : '', ...extra });
const report = (sessions, extra = {}) => buildParentReport({ name: 'Leo Hart', days, sessions: sessions.filter((s) => days.includes(s.date)), allSessions: sessions, today: '2026-12-21', ...extra });
const nextPart = (html) => html.split('Next week</td>')[1] || '';

// Sunday-evening lesson is in; Monday's lesson is "next", not "covered".
let r = report([lesson('sun', '2026-12-20', '3C', { homeworkDueDate: '2026-12-24' }), lesson('mon', '2026-12-21', '')]);
assert.match(r.html, /3C Topic 3C/);
assert.match(nextPart(r.html), /Next lesson: <b>Mon, 21 Dec<\/b>, 4:30 PM/);
assert.match(nextPart(r.html), /Hand in homework <b>3C<\/b> by Thu, 24 Dec/);

// Overdue work is never "hand in by <past date>".
r = report([lesson('a', '2026-12-14', '3A', { homeworkDueDate: '2026-12-17' })]);
assert.match(r.html, /Not handed in online · was due Thu, 17 Dec/);
assert.doesNotMatch(r.html, /by Thu, 17 Dec/);
assert.match(nextPart(r.html), /Still to hand in: <b>3A<\/b>/);

// Set last week, marked this week → its mark shows; marked last week → not repeated; withdrawn → never.
const marked = (id, code, at) => lesson(id, '2026-12-10', code, { homeworkStatus: 'checked', homeworkScore: 18, homeworkTotal: 20, homeworkCompletedAt: at, homeworkDueDate: '2026-12-15' });
r = report([marked('b', '2A', '2026-12-16T05:00:00.000Z'), marked('c', '2B', '2026-12-11T05:00:00.000Z'), lesson('d', '2026-12-16', '2D', { homeworkStatus: 'deleted' })]);
assert.match(r.html, /<b[^>]*>2A<\/b>/); assert.match(r.html, /18\/20/);
assert.doesNotMatch(r.html, /<b[^>]*>2B<\/b>/); assert.doesNotMatch(r.html, /<b[^>]*>2D<\/b>/);

// Tests: typed this week though sat earlier → shown; typed in another week → not.
const key = (iso) => `t${Date.parse(iso)}`;
r = report([], { testScores: { [key('2026-12-16T05:00:00Z')]: { title: 'Term test', score: 36, total: 40, date: '2026-12-09' }, [key('2026-12-02T05:00:00Z')]: { title: 'Old test', score: 1, total: 2, date: '2026-12-01' } } });
assert.match(r.html, /Term test/); assert.match(r.html, /90%/); assert.doesNotMatch(r.html, /Old test/);
assert.equal(r.hasContent, true);
assert.equal(report([lesson('later', '2026-12-28', '')]).hasContent, false);
assert.match(report([lesson('mon', '2026-12-21', '')], { lang: 'ko' }).html, /다음 수업: <b>12월 21일 \(월\)<\/b> 오후 4:30/);

// Monday 8 AM Sydney covers the week before; the window is Monday morning only.
const monday = new Date('2026-12-20T21:00:00Z');
assert.equal(reportWeek(monday).weekId, '2026-12-14');
assert.ok(isParentReportWindow(1, 480)); assert.ok(isParentReportWindow(1, 600)); assert.ok(!isParentReportWindow(0, 480)); assert.ok(!isParentReportWindow(1, 700));

// ── sending ──
const makeDb = (store) => {
  const ref = (path) => ({ id: path.split('/').pop(), path, get: async () => ({ id: path.split('/').pop(), ref: ref(path), exists: path in store, data: () => store[path] }), set: async (v) => { store[path] = { ...(store[path] || {}), ...v }; } });
  return { collection: (c) => ({ doc: (id) => ref(`${c}/${id}`), get: async () => ({ docs: await Promise.all(Object.keys(store).filter((k) => k.startsWith(`${c}/`)).map((k) => ref(k).get())) }) }) };
};
const store = {
  'parent_contacts/ok': { parentEmail: 'ok@example.test', parentExtraEmails: ['ok2@example.test'], parentLang: 'ko' },
  'parent_contacts/flaky': { parentEmail: 'good@example.test', parentExtraEmails: ['bad@example.test'] },
  'parent_contacts/quiet': { parentEmail: 'quiet@example.test' }, 'parent_contacts/none': { parentEmail: '' },
  'parent_contacts/typo': { parentEmail: 'not-an-address' },
  'users/ok': { firstName: 'Ok' }, 'users/flaky': { firstName: 'Flaky' }, 'users/quiet': { firstName: 'Quiet' }, 'users/none': {}, 'users/typo': { firstName: 'Typo' },
};
const sent = []; const alerts = []; let broken = true; const langs = {};
const run = (sydTotalMin) => sendWeeklyParentReports({
  db: makeDb(store), now: monday, sydTotalMin, logs: [], isStudentProfile: () => true,
  build: async (_db, id, _s, lang) => { langs[id] = lang; return { subject: id, html: 'x', hasContent: id !== 'quiet' }; },
  sendMail: async ({ to }) => { if (broken && to.startsWith('bad')) throw new Error('mailbox full'); sent.push(to); },
  alertTeacher: async (a) => { alerts.push(a); },
});
await run(480);
assert.deepEqual([...sent].sort(), ['good@example.test', 'ok2@example.test', 'ok@example.test']);
assert.equal(langs.ok, 'ko'); assert.equal(alerts.length, 0);
await run(540);
assert.equal(sent.length, 3, 'a retry sends no second copy');
await run(600);
assert.equal(alerts.length, 1); assert.deepEqual(alerts[0].rows.map((x) => x[0]).sort(), ['Flaky', 'Typo']);
await run(600);
assert.equal(alerts.length, 1, 'one alert only');
broken = false; delete store['parent_contacts/typo'];
await run(600);
assert.equal(sent.length, 4); assert.equal(store['weekly_report/2026-12-14'].parentStatus, 'complete');
await run(600);
assert.equal(sent.length, 4);
console.log('parent report: all checks passed');
