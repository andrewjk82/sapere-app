import assert from 'node:assert/strict';
import { decodeTopics, encodeTopics, historyByYear, withHistory } from '../src/utils/topicHistory.js';
import { buildRound, fitDetail } from '../src/utils/extraRoundStore.js';
import { studentWeakness } from '../src/utils/studentWeakness.js';

const T = 'y8-1a';
const stats = { [T]: { id: T, label: 'x', correct: 2, total: 3 }, 'y7-8a': { correct: 0, total: 1 }, empty: { correct: 0, total: 0 }, 'a:b': { correct: 1, total: 1 } };
const text = encodeTopics(stats);
assert.equal(text, 'y8-1a:2/3|y7-8a:0/1');
assert.deepEqual(decodeTopics(text), { [T]: { correct: 2, total: 3 }, 'y7-8a': { correct: 0, total: 1 } });
assert.deepEqual(decodeTopics('junk|y8-1a:9/3|z:1/0'), { [T]: { correct: 3, total: 3 } });
assert.equal(encodeTopics(null), '');

// One document per year; same key twice counts once; nothing to keep → no write
assert.deepEqual(historyByYear([{ key: '2026-12-31', topics: text }, { key: '2027-01-01~x5', topics: text }, { key: '2026-12-31', topics: text }, { key: '2026-12-30', topics: '' }]),
  [['2026', { days: { '2026-12-31': text } }], ['2027', { days: { '2027-01-01~x5': text } }]]);

// Recent results win over the history, extra rounds always count, offline extras are not counted twice
const live = [{ id: '2026-12-20', date: '2026-12-20', topicStats: { [T]: { correct: 5, total: 5 } }, offlineTopicStats: { [T]: { correct: 1, total: 1 } } }];
const days = { '2026-12-20': 'y8-1a:0/5', '2026-12-20~x1': 'y8-1a:1/2', '2026-12-20~oabc': 'y8-1a:1/1', '2026-10-01': 'y8-1a:3/4', '2026-10-01~oabc': 'y8-1a:0/1' };
const all = withHistory(live, days);
assert.deepEqual(all.map((s) => s.id), ['2026-12-20', '2026-12-20~x1', '2026-10-01', '2026-10-01~oabc']);
const topic = studentWeakness({ practice: all, today: '2026-12-23' }).topics.find((t) => t.topicId === T);
assert.deepEqual([topic.sources.practice.got, topic.sources.practice.total], [5 + 1 + 1 + 3 + 0, 5 + 1 + 2 + 4 + 1]);
assert.equal(withHistory(live, null).length, 1);
assert.deepEqual(withHistory(undefined, undefined), []);

// An extra round keeps its topics when the review detail is too big to keep
const round = buildRound({ date: '2026-12-20', finishedAt: 1, xp: 1, score: 1, total: 1, questions: [], userAnswers: [], answerResults: [], topics: text });
assert.equal(round.topics, text);
assert.equal(fitDetail([round], 0, 1).records[0].topics, text);
assert.equal('topics' in buildRound({ date: '2026-12-20', finishedAt: 1 }), false);
console.log('topic history: ok');
