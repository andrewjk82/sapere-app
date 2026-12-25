import { collection, getCountFromServer, getDocsFromCache, limit, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { localCache } from './localCacheService';
import { createSavedLists } from '../utils/savedLists';
import { serverRead } from '../utils/serverRead';
import { withTimeout } from '../utils/withTimeout';
import { lessonsOnly } from '../utils/extraHomework';

// The teacher's shared lesson lists (Class, Schedule, student pages). They are read in full once a day per device; after
// that only lessons that changed are read (utils/savedLists.js). Every write to a lesson must carry lessonChanged().
const PAST_DAYS = 14;
const AHEAD_DAYS = 21;
const dayKey = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA'); };

const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const lessons = () => collection(db, 'sessions');
const changedAfter = (field, ms) => query(lessons(), where(field, '>', Timestamp.fromMillis(ms)));
const newestTime = async (field) => rows(await serverRead(query(lessons(), orderBy(field, 'desc'), limit(1))))[0]?.[field]?.toMillis?.() || 0;
// The date window moves on every day, but its saved state is only good for the same day: one place for all of them.
const stateKey = (key) => `lesson-list:v1:${key.startsWith('window:') ? 'window' : key}`;

const lists = createSavedLists({
  ioFor: (_key, makeQuery) => ({
    readAll: () => serverRead(makeQuery()).then(rows),
    readSaved: () => getDocsFromCache(makeQuery()).then(rows),
    readChanged: (field, since) => serverRead(changedAfter(field, since)).then(rows),
    count: () => withTimeout(getCountFromServer(makeQuery()), 10_000).then((s) => s.data().count),
    baseline: async () => {
      const [changed, submitted] = await Promise.all([newestTime('changedAt'), newestTime('homeworkSubmittedAt')]);
      return { changed, submitted };
    },
  }),
  watchSaved: (makeQuery, onDocs) => onSnapshot(makeQuery(), { source: 'cache' }, (snap) => onDocs(rows(snap)),
    (err) => console.warn('[lessons] saved list:', err?.code || err)),
  watchChanges: (since, onSeen, onError) => {
    const stops = [['changedAt', 'changed'], ['homeworkSubmittedAt', 'submitted']].map(([field, name]) => onSnapshot(
      changedAfter(field, since[name]),
      (snap) => { if (!snap.metadata.fromCache) onSeen({ [name]: Math.max(0, ...snap.docs.map((d) => d.data()[field]?.toMillis?.() || 0)) }); },
      (err) => { console.warn('[lessons] change listener:', err?.code || err); onError(err); },
    ));
    return () => stops.forEach((stop) => stop());
  },
  getState: (key) => localCache.get(stateKey(key)),
  setState: (key, state) => localCache.set(stateKey(key), state),
  today: () => dayKey(0),
  isHidden: () => document.visibilityState === 'hidden',
});
document.addEventListener('visibilitychange', () => lists.visibilityChanged());

/** Every lesson from 14 days ago to 21 days ahead (extra homework left out). */
export const subscribeScheduleSessions = (onData, onError) => {
  const start = dayKey(-PAST_DAYS);
  const end = dayKey(AHEAD_DAYS);
  return lists.subscribe(`window:${start}`, () => query(lessons(), where('date', '>=', start), where('date', '<=', end)),
    (r) => onData({ ...r, docs: lessonsOnly(r.docs) }), onError);
};

const historyKey = (field, id) => `${field}:${id}`;

/** All lessons (and extra homework, see utils/extraHomework.js) of one student (field 'studentId') or one group (field 'groupId'). */
export const subscribeSessionHistory = (field, id, onData, onError) => lists.subscribe(
  historyKey(field, id), () => query(lessons(), where(field, '==', id)), onData, onError,
);

export const resetSessionHistory = (field, id) => lists.reset(historyKey(field, id));
