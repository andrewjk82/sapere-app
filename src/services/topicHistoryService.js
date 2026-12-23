import { deleteField, doc, getDocFromCache, getDocFromServer, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { historyByYear } from '../utils/topicHistory';
import { localCache } from './localCacheService';

const historyRef = (uid, year) => doc(db, 'users', uid, 'topic_history', String(year));

/**
 * Keeps [{ key, topics }]. Its own write, never part of the result's batch: if it is refused, the result and XP are still
 * saved. Stored on the device at once and sent when there is a connection, so callers do not wait for it.
 */
export const saveTopicHistory = (uid, entries) => {
  if (!uid) return;
  historyByYear(entries).forEach(([year, data]) => {
    setDoc(historyRef(uid, year), data, { merge: true })
      .catch((err) => console.warn('Topic history not saved (non-critical):', err?.code || err));
  });
};

/** After a teacher reset: that day's set no longer counts. */
export const removeTopicHistoryDay = (uid, date) => setDoc(historyRef(uid, date.slice(0, 4)), { days: { [date]: deleteField() } }, { merge: true });

const seenKey = (uid) => `topic-history-seen:v1:${uid}`;
const JUST_READ_MS = 60 * 1000;

/**
 * { key: text } for this year, and last year's until July.
 * `signal` is something the screen already has that changes when the student finishes practice. While it is the same as at
 * the last server read, the copy Firestore keeps on this device is used, which costs nothing; otherwise 1–2 reads.
 * Each screen (`source`) has its own signal.
 */
export const loadTopicHistory = async (uid, source, signal, today = new Date()) => {
  const year = today.getFullYear();
  const refs = (today.getMonth() < 6 ? [year, year - 1] : [year]).map((y) => historyRef(uid, y));
  const merge = (snaps) => Object.assign({}, ...snaps.map((s) => (s.exists() ? s.data().days : null) || {}));
  const mark = `${year}|${signal}`;
  const seen = localCache.get(seenKey(uid));
  const remember = (at) => localCache.set(seenKey(uid), { at, marks: { ...seen?.marks, [source]: mark } });

  if (seen && (seen.marks?.[source] === mark || Date.now() - seen.at < JUST_READ_MS)) {
    try {
      const days = merge(await Promise.all(refs.map((ref) => getDocFromCache(ref))));
      if (seen.marks?.[source] !== mark) remember(seen.at);
      return days;
    } catch { /* no longer on this device */ }
  }
  try {
    const days = merge(await Promise.all(refs.map((ref) => getDocFromServer(ref))));
    remember(Date.now());
    return days;
  } catch (err) {
    // Offline: the last copy, without marking it as up to date.
    return Promise.all(refs.map((ref) => getDocFromCache(ref))).then(merge, () => { throw err; });
  }
};
