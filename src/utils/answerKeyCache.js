// Device cache for the teacher's textbook answer keys (Firestore answer_keys/{topicId}).
// Answers almost never change, so a key read once is kept in IndexedDB and
// reused — marking the same topic again costs no Firestore read. Entries expire
// after TTL (so a corrected key reaches the device within a month) and are
// dropped when ANSWER_KEY_CACHE_VERSION changes. "No key" results are never
// stored, so a key added later shows up on the next open.

// 2: part-level labels (1a, 1b, …) replaced the number-only labels for the Cambridge Year 11 books.
// 3: labels now come from the QUESTION pages (every part the student is set, not only the printed answers).
// 4: the same for Years 7-9 and 12.
// 5: Extension 2 answer keys replaced by the 2026 textbook's (2026-10-20).
// 6: Year 12 Extension 1 answer keys replaced by the 2026 2nd edition's (2026-11-01).
// 7: Year 12 Advanced answer keys replaced by the 2026 2nd edition's (2026-11-02).
// 8: Extension 2 Year 12 (2026) labels made part-level from the question pages (2026-11-04).
// 9: Year 12 Extension 1 and Advanced (2026) labels made part-level from the question pages (2026-11-04).
// 11: Y10 5E labels gained the missing 5b, 5c (2026-12-10).
// 12: skipped part letters filled in for Y7-Y10 keys (2026-12-10).
export const ANSWER_KEY_CACHE_VERSION = 12;
export const ANSWER_KEY_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// adapter: { get(id) → Promise<record|undefined>, set(id, record) → Promise }
export const createAnswerKeyCache = (adapter, { ttlMs = ANSWER_KEY_TTL_MS, version = ANSWER_KEY_CACHE_VERSION, now = Date.now } = {}) => ({
  async get(id) {
    try {
      const rec = await adapter.get(id);
      if (!rec || rec.version !== version || !rec.data) return null;
      if (now() - rec.cachedAt > ttlMs) return null;
      return rec.data;
    } catch {
      return null;
    }
  },
  async set(id, data) {
    if (!data) return;
    try { await adapter.set(id, { data, version, cachedAt: now() }); } catch { /* best-effort cache only */ }
  },
});

// Browser adapter. Any failure (private mode, quota, no IndexedDB) just means
// "not cached" — callers fall back to Firestore.
export const idbAnswerKeyAdapter = () => {
  let dbPromise;
  const open = () => {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') { reject(new Error('no indexedDB')); return; }
        const req = indexedDB.open('sapere-answer-keys', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('keys');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  };
  const run = async (mode, operate) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('keys', mode);
      const req = operate(tx.objectStore('keys'));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  };
  return {
    get: (id) => run('readonly', (s) => s.get(id)),
    set: (id, record) => run('readwrite', (s) => s.put(record, id)),
  };
};
