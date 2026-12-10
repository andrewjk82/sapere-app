// localStorage has a hard quota shared by the whole origin. Firestore's multi-tab cache needs a little free
// room in it (it writes query targets there); when the app's own keys filled it, Firestore threw
// "INTERNAL ASSERTION FAILED ... The quota has been exceeded" and the whole app showed an error screen that a
// reload could not fix (2026-12, two students' iPads). Root fix: keep the total below a budget so there is always
// headroom, no matter which feature writes what. Everything dropped here is re-derivable from Firestore.

export const BUDGET_CHARS = 2_000_000; // trim down to this
export const TRIGGER_CHARS = 2_500_000; // start trimming above this
const STALE_DAYS = 14;

// Never touched: Firebase's own keys, the saved login hint, device id, teacher-device flag, recovery flags.
const KEEP = /^(firebase:|firestore_|sapere_remembered_|sapere:device|sapere:teacherDevice|sapere:longpoll|sapere:firestoreCacheReset|sapere:eb-)/;
// Unsent / in-progress user work: dropped only as a last resort.
const PROTECTED = /draft|pending|queue|unsent|outbox/i;

const DATE_IN_KEY = /(\d{4}-\d{2}-\d{2})(?!.*\d{4}-\d{2}-\d{2})/;

const sizeOf = (ls, k) => k.length + (ls.getItem(k)?.length || 0);

/** Pure core, easy to test: takes a Storage-like object. Returns the number of chars freed. */
export const trimStorage = (ls, { now = Date.now(), budget = BUDGET_CHARS, trigger = TRIGGER_CHARS } = {}) => {
  let keys;
  try { keys = Object.keys(ls); } catch { return 0; }
  const sizes = new Map(keys.map((k) => [k, sizeOf(ls, k)]));
  let total = [...sizes.values()].reduce((a, b) => a + b, 0);
  if (total <= trigger) return 0;
  const start = total;
  const drop = (k) => {
    try { ls.removeItem(k); } catch { /* ignore */ }
    total -= sizes.get(k) || 0;
    sizes.delete(k);
  };
  const cutoff = now - STALE_DAYS * 86_400_000;

  // 1. Our regenerable cache, then date-keyed records older than STALE_DAYS.
  for (const k of keys) if (k.startsWith('sapere-cache:')) drop(k);
  for (const k of [...sizes.keys()]) {
    if (KEEP.test(k) || PROTECTED.test(k)) continue;
    const m = k.match(DATE_IN_KEY);
    if (m && Date.parse(m[1]) < cutoff) drop(k);
  }
  // 2. Largest regenerable keys first until under budget.
  const bySize = (list) => list.sort((a, b) => sizes.get(b) - sizes.get(a));
  for (const k of bySize([...sizes.keys()].filter((x) => !KEEP.test(x) && !PROTECTED.test(x)))) {
    if (total <= budget) break;
    drop(k);
  }
  // 3. Last resort: protected work, largest first.
  for (const k of bySize([...sizes.keys()].filter((x) => !KEEP.test(x)))) {
    if (total <= budget) break;
    drop(k);
  }
  return start - total;
};

export const ensureStorageHeadroom = () => {
  try { return trimStorage(window.localStorage); } catch { return 0; }
};

let timer = null;
/** Trim now, then again every few minutes and whenever the app is hidden (writes happen all session long). */
export const startStorageBudgetGuard = () => {
  ensureStorageHeadroom();
  if (timer || typeof window === 'undefined') return;
  timer = setInterval(ensureStorageHeadroom, 5 * 60_000);
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') ensureStorageHeadroom();
    });
  } catch { /* ignore */ }
};
