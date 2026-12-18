// Which student's sets the offline page may show on this device, and the service worker that opens that page.
// Only a device with offline mode on gets the worker with `?offline=1`; every other device keeps the plain one, which
// never touches a page request. No Firebase or React here: the offline page uses this file too.

export const OFFLINE_PAGE = '/offline.html';
export const OFFLINE_CACHE = 'sapere-offline';            // same name in public/firebase-messaging-sw.js
export const OFFLINE_PAGE_MARK = 'sapere-offline-page';   // in the page itself: proves it is the page, not the app's own HTML
const USER_KEY = 'sapere:offlineUser';

export const offlineSetsKey = (uid) => `offline-sets:v1:${uid}`;
/** { [setId]: { startedAt, date, results, attempt, orders, finishedAt? } } — written by the offline page, read by the app. */
export const offlineProgressKey = (uid) => `offline-progress:v1:${uid}`;

export const getOfflineUser = () => { try { return localStorage.getItem(USER_KEY) || null; } catch { return null; } };
export const workerUrl = () => `/firebase-messaging-sw.js${getOfflineUser() ? '?offline=1' : ''}`;

const register = async () => {
  try { await navigator.serviceWorker?.register(workerUrl(), { updateViaCache: 'none' }); } catch { /* next start tries again */ }
};

const keepPage = async () => {
  const res = await fetch(OFFLINE_PAGE, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`offline page ${res.status}`);
  const html = await res.clone().text();
  if (!html.includes(OFFLINE_PAGE_MARK)) throw new Error('offline page missing');
  await (await caches.open(OFFLINE_CACHE)).put(OFFLINE_PAGE, res);
};

/** Opens offline mode for this student on this device. Throws when the page could not be kept, so it is not called ready. */
export const allowOffline = async (uid) => {
  await keepPage();
  if (getOfflineUser() === uid) return;
  localStorage.setItem(USER_KEY, uid);
  await register();
};

/** Signed out, or the teacher turned it off: nothing is shown offline any more. Work not sent yet stays on the device. */
export const stopOffline = async () => {
  if (!getOfflineUser()) return;
  try { localStorage.removeItem(USER_KEY); } catch { /* storage blocked: there was nothing to show either */ }
  await register();
  try { await caches.delete(OFFLINE_CACHE); } catch { /* harmless without the worker */ }
};
