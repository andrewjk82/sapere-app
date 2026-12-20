import assert from 'node:assert/strict';
import { deviceLabel, offlineDeviceRows, offlineSettings, planOfflineSets, readySets, worksOffline } from '../src/utils/offlineSets.js';

assert.deepEqual(offlineSettings(null), { enabled: false, sets: 3 });
assert.deepEqual(offlineSettings({ offlineMode: { enabled: true, sets: 99 } }), { enabled: true, sets: 10 });
assert.deepEqual(offlineSettings({ offlineMode: { enabled: true, sets: 0 } }), { enabled: true, sets: 3 });

const q = { id: 'a', type: 'multiple_choice', question: 'x', options: [{ text: '1', imageUrl: '' }, { text: '2' }], graphData: null, solutionSteps: [], subQuestions: [] };
assert.equal(worksOffline(q), true);
assert.equal(worksOffline({ ...q, graphData: { svg: '<svg viewBox="0 0 1 1"></svg>' } }), true);
assert.equal(worksOffline({ ...q, graphData: { jsxGraph: {} } }), false);
assert.equal(worksOffline({ ...q, type: 'short_answer' }), false);
assert.equal(worksOffline({ ...q, subQuestions: [{}] }), false);
assert.equal(worksOffline({ ...q, questionImage: 'https://x.test/a.png' }), false);
assert.equal(worksOffline({ ...q, options: [{ text: '1', imageUrl: '/images/a.png' }, { text: '2' }] }), false);
assert.equal(worksOffline({ ...q, question: 'See <img src="/a.png">' }), false);

const now = Date.UTC(2026, 11, 17); const day = 86400000;
const set = (id, age = 0, more = {}) => ({ id, preparedAt: now - age * day, questions: [], ...more });
const on = { enabled: true, sets: 3 };
const plan = (sets, settings = on, more = {}) => {
  const p = planOfflineSets({ record: { signature: 's', size: 10, sets }, settings, signature: 's', size: 10, now, ...more });
  return [p.keep.map((s) => s.id).join(''), p.drop.map((s) => s.id).join(''), p.missing];
};
assert.deepEqual(plan([]), ['', '', 3]);
assert.deepEqual(planOfflineSets({ record: null, settings: on, signature: 's', size: 10 }).missing, 3);
assert.deepEqual(plan([set('a'), set('b')]), ['ab', '', 1]);
assert.deepEqual(plan([set('a'), set('b', 15)]), ['a', 'b', 2]);                       // too old
assert.deepEqual(plan([set('a'), set('b')], { enabled: true, sets: 1 }), ['a', 'b', 0]); // fewer wanted
assert.deepEqual(plan([set('a', 40, { startedAt: 1 }), set('b')]), ['ab', '', 2]);      // started: kept, not counted
assert.deepEqual(plan([set('a', 0, { startedAt: 1 }), set('b')], on, { signature: 'new' }), ['a', 'b', 3]);
assert.deepEqual(plan([set('a', 0, { startedAt: 1 }), set('b')], { enabled: false, sets: 3 }), ['a', 'b', 0]);
assert.equal(readySets([set('a', 0, { startedAt: 1 }), set('b')]), 1);

assert.equal(deviceLabel({ userAgent: 'Mozilla (Macintosh; Intel)', maxTouchPoints: 5 }), 'iPad');
assert.equal(deviceLabel({ userAgent: 'Mozilla (Macintosh; Intel)', maxTouchPoints: 0 }), 'Mac');
assert.deepEqual(offlineDeviceRows({ a: { label: 'Mac', ready: 1, at: now - 20 * day }, b: { label: 'iPad', ready: 3, at: now }, c: {} }, now).map((d) => [d.id, d.old]), [['b', false], ['a', true]]);
console.log('offline sets ok');

// Answering a set on the offline page
const { answerOffline, nextQuestion, startProgress } = await import('../src/utils/offlineProgress.js');
const { sessionScore } = await import('../src/utils/answerAttempts.js');
const trio = { id: 's', questions: ['a', 'b', 'c'].map((id) => ({ ...q, id, topicId: 't', chapterId: 'c' })) };
let p = startProgress(trio, (n) => [...Array(n).keys()]);
const give = (index, correct) => { p = answerOffline(p, { set: trio, index, question: trio.questions[index], text: 'x', optionIndex: 0, correct, now: 5 }); };
assert.equal(nextQuestion(trio, p), 0);
give(0, true); give(1, false);
assert.equal(nextQuestion(trio, p), 1);                                    // a second go is still open
give(1, true); give(2, false);
assert.equal(p.finishedAt, undefined);
give(2, false);
assert.equal(p.finishedAt, 5);
assert.equal(sessionScore(p.results), 1.5);
assert.deepEqual(p.results.map((r) => [r.correct, r.attempts, r.solvedOnAttempt]), [[true, 1, 1], [false, 2, 2], [false, 2, null]]);
give(2, true);
assert.equal(sessionScore(p.results), 1.5);                                // settled answers cannot be changed
console.log('offline answers ok');

// Sending finished sets
const { countsForStreak, doneOn, finishedSets, sendAs, summarise } = await import('../src/utils/offlineSend.js');
const noon = new Date(2026, 11, 17, 12).getTime();
const at = (daysAgo) => ({ finishedAt: noon - daysAgo * day });
assert.deepEqual(finishedSets({ sets: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }, { a: at(1), b: at(2), c: { startedAt: 1 }, gone: at(1) }).map((x) => x.set.id), ['b', 'a']);
assert.deepEqual(finishedSets(null, null), []);
assert.equal(doneOn(at(2), noon), '2026-12-15');
assert.equal(doneOn(at(-3), noon), '2026-12-17');                           // clock ahead: never in the future
assert.equal(countsForStreak('2026-12-10', noon), true);
assert.equal(countsForStreak('2026-12-09', noon), false);
const as = (stat, date = '2026-12-15') => sendAs({ stat, setId: 's1', date, now: noon });
assert.equal(as(null), 'daily');
assert.equal(as({ completed: true }), 'extra');
assert.equal(as({ completed: false, abandoned: true }), 'daily');           // started that day, never finished
assert.equal(as({ completed: false, abandoned: true }, '2026-12-17'), 'extra'); // today's can still be finished
assert.equal(as({ completed: true, offlineSets: ['s1'] }), 'sent');
const s = summarise(trio, p);
assert.deepEqual([s.score, s.total, s.wrong.map((x) => x.id)], [sessionScore(p.results), 3, ['b', 'c']]);
console.log('offline sending ok');

// Tablet layout
const { viewportContent } = await import('../src/utils/tabletViewport.js');
const v = (screenWidth, screenHeight, landscape, touchPoints = 5) => viewportContent({ screenWidth, screenHeight, landscape, touchPoints });
assert.equal(v(390, 844, false), null);                                   // phone
assert.equal(v(844, 390, true), null);                                    // phone on its side
assert.equal(v(1440, 900, true, 0), null);                                // computer
assert.equal(v(1180, 820, true), null);                                   // iPad Air on its side is wide enough
assert.match(v(820, 1180, false), /width=1100, initial-scale=0\.7455/);   // iPad Air upright
assert.match(v(744, 1133, false), /initial-scale=0\.6764/);               // iPad mini upright
assert.match(v(1024, 768, true), /initial-scale=0\.9309/);                // older iPad on its side
console.log('tablet layout ok');
