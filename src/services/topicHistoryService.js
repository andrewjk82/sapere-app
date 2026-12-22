import { deleteField, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { historyByYear } from '../utils/topicHistory';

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

/** { key: text } for this year, and last year's until July. 1–2 reads. */
export const loadTopicHistory = async (uid, today = new Date()) => {
  const year = today.getFullYear();
  const years = today.getMonth() < 6 ? [year, year - 1] : [year];
  const snaps = await Promise.all(years.map((y) => getDoc(historyRef(uid, y))));
  return Object.assign({}, ...snaps.map((s) => (s.exists() ? s.data().days : null) || {}));
};
