// Long-term record of Daily Practice results per topic: users/{uid}/topic_history/{year} = { days: { key: text } }.
// The full results (daily_stats) are deleted after a week; this keeps only which topics were answered and how many were
// right, about 160 bytes a day, so weak points and forgetting can be judged over months.
//   key   'YYYY-MM-DD' for the day's set, 'YYYY-MM-DD~x<ms>' for an extra round, 'YYYY-MM-DD~o<setId>' for an offline extra set.
//         Writing the same result twice lands on the same key, so nothing is counted twice.
//   text  'topicId:correct/total|topicId:correct/total'
// Only the teacher's Weak points tab reads it. Never put it on users/{uid}: that document has a live listener.

/** summarizeByKey(results, 'topicId') → text; '' when there is nothing to keep. */
export const encodeTopics = (topicStats) => Object.entries(topicStats || {})
  .filter(([id, t]) => id && !/[:|]/.test(id) && Number(t?.total) > 0)
  .map(([id, t]) => `${id}:${Number(t.correct) || 0}/${Number(t.total)}`)
  .join('|');

export const decodeTopics = (text) => Object.fromEntries(String(text || '').split('|').flatMap((part) => {
  const m = /^([^:|]+):(\d+(?:\.\d+)?)\/(\d+)$/.exec(part);
  return m && Number(m[3]) > 0 ? [[m[1], { correct: Math.min(Number(m[2]), Number(m[3])), total: Number(m[3]) }]] : [];
}));

/** [{ key, topics }] → [[year, { days }]], one document per year; entries with no topics are left out. */
export const historyByYear = (entries) => {
  const years = {};
  (entries || []).forEach(({ key, topics }) => {
    if (!topics || !/^\d{4}-\d\d-\d\d/.test(key || '')) return;
    (years[key.slice(0, 4)] ||= {})[key] = topics;
  });
  return Object.entries(years).map(([year, days]) => [year, { days }]);
};

/**
 * Recent results (daily_stats documents) plus the older ones from the history, in the same shape. A result still in
 * daily_stats is taken from there, since the teacher may have corrected it.
 */
export const withHistory = (stats, days) => {
  const list = stats || [];
  const has = (field) => new Set(list.filter((s) => Object.keys(s?.[field] || {}).length).map((s) => String(s.date || s.id || '').slice(0, 10)));
  const main = has('topicStats'); const offline = has('offlineTopicStats');
  return [...list, ...Object.entries(days || {}).flatMap(([key, text]) => {
    const date = key.slice(0, 10); const kind = key.slice(10, 12);
    if ((kind === '' && main.has(date)) || (kind === '~o' && offline.has(date))) return [];
    const topicStats = decodeTopics(text);
    return Object.keys(topicStats).length ? [{ id: key, date, topicStats }] : [];
  })];
};
