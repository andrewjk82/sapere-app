import { collection, getCountFromServer, getDocsFromCache, getDocsFromServer, query, Timestamp, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { localCache } from './localCacheService';
import { syncChanged } from '../utils/changedSince';

const STATE_KEY = 'recent-sessions:v1';
const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

/**
 * Every lesson dated `start` or later (teacher only). The first call of a day on a device reads them all; after that only
 * lessons changed since the last call are read, plus one read for the count (see utils/changedSince.js).
 */
export async function loadSessionsSince(start) {
  const all = () => query(collection(db, 'sessions'), where('date', '>=', start));
  const { docs, state } = await syncChanged({
    state: localCache.get(STATE_KEY),
    today: start,   // moves on by one day every day
    io: {
      readAll: () => getDocsFromServer(all()).then(rows),
      readSaved: () => getDocsFromCache(all()).then(rows),
      readChanged: (field, since) => getDocsFromServer(query(collection(db, 'sessions'), where(field, '>', Timestamp.fromMillis(since)))).then(rows),
      count: () => getCountFromServer(all()).then((s) => s.data().count),
    },
  });
  if (state) localCache.set(STATE_KEY, state);
  return docs;
}
