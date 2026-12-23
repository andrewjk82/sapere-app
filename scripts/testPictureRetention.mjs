import assert from 'node:assert/strict';
import { purgeOldPictures, shiftDate } from '../api/_lib/pictureRetention.js';

// Minimal in-memory Firestore: like the real one, deleting a document leaves what is stored under it.
const makeDb = (paths, { failOn } = {}) => {
  const store = new Map(paths.map((p) => [p, {}]));
  const docRef = (path) => ({
    path,
    collection: (c) => colRef(`${path}/${c}`),
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (v) => { store.set(path, v); },
  });
  const under = (path) => [...store.keys()].filter((k) => k.startsWith(`${path}/`));
  const colRef = (path) => ({
    doc: (id) => docRef(`${path}/${id}`),
    listDocuments: async () => [...new Set(under(path).map((k) => k.slice(path.length + 1).split('/')[0]))].map((id) => docRef(`${path}/${id}`)),
    select: () => ({ get: async () => {
      if (failOn && path.includes(failOn)) throw new Error('unavailable');
      return { docs: under(path).filter((k) => !k.slice(path.length + 1).includes('/')).map((k) => ({ ref: docRef(k) })) };
    } }),
  });
  return { store, collection: colRef, batch: () => { const l = []; return { delete: (r) => l.push(r.path), commit: async () => l.forEach((p) => store.delete(p)) }; } };
};
const pic = (u, date, i = 0, type = 'daily_stats') => `users/${u}/${type}/${date}/working_out/${i}`;
const detail = (u, date) => `users/${u}/daily_stats/${date}/detail_snapshot/main`;
const MARK = 'system_config/picture_cleanup';

assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');

// First run: nothing is deleted, however old; it only remembers where to start.
const db = makeDb(['users/a', 'users/b', 'users/b/daily_stats/2026-11-23', pic('a', '2026-06-01'), pic('a', '2026-11-22'), detail('a', '2026-11-23'), detail('b', '2026-11-23'),
  pic('a', '2026-11-23', 0), pic('a', '2026-11-23', 1), pic('b', '2026-11-23'), pic('b', '2026-11-23', 0, 'calc_stats'), pic('a', '2026-11-24'), pic('a', '2026-12-22')]);
assert.deepEqual(await purgeOldPictures(db, { todayStr: '2026-12-08' }), { dates: 0, pictures: 0, details: 0 });
assert.equal(db.store.get(MARK).doneThrough, '2026-11-22');

// Next night: exactly the day that just passed the limit. The questions of a day that still has its result stay.
assert.deepEqual(await purgeOldPictures(db, { todayStr: '2026-12-09' }), { dates: 1, pictures: 4, details: 1 });
assert.ok(db.store.has(detail('b', '2026-11-23')) && db.store.has('users/b/daily_stats/2026-11-23'));
for (const p of [pic('a', '2026-06-01'), pic('a', '2026-11-22'), pic('a', '2026-11-24'), pic('a', '2026-12-22'), 'users/a']) assert.ok(db.store.has(p), p);
// Same night again: nothing to do.
assert.equal((await purgeOldPictures(db, { todayStr: '2026-12-09' })).dates, 0);
// Missed nights are caught up, a week at a time.
assert.equal((await purgeOldPictures(db, { todayStr: '2026-12-21' })).dates, 7);
assert.ok(!db.store.has(pic('a', '2026-11-24')) && db.store.has(pic('a', '2026-12-22')));

// A failure does not mark the day as done.
const broken = makeDb(['users/a', pic('a', '2026-11-23')], { failOn: 'working_out' });
broken.store.set(MARK, { doneThrough: '2026-11-22' });
await assert.rejects(purgeOldPictures(broken, { todayStr: '2026-12-09' }));
assert.equal(broken.store.get(MARK).doneThrough, '2026-11-22');
console.log('picture retention: ok');
