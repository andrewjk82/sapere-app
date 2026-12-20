import { doc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getDeviceId } from './studySessionSyncService';
import { collectAttempts, buildWeeks, latestByWeek, pendingWeeks, buildUploadPatch } from '../utils/specialWeekly';

const sentKey = (uid) => `sapere:schweekly:sent:${uid}`;
const readSent = (uid) => { try { return JSON.parse(localStorage.getItem(sentKey(uid))) || {}; } catch { return {}; } };

let inFlight = null;

const send = async ({ uid, existingKeys, now }) => {
  const items = collectAttempts(uid);
  const weeks = buildWeeks(items);
  const latest = latestByWeek(items);
  const pending = pendingWeeks(weeks, readSent(uid), latest);
  if (!pending.length) return { sent: 0 };
  await updateDoc(doc(db, 'users', uid), buildUploadPatch({ weeks, pending, deviceId: getDeviceId(), existingKeys, now, drop: deleteField() }));
  // Marked with the newest attempt included, so a test finished while this was sending still counts as unsent.
  const next = readSent(uid);
  pending.forEach((w) => { next[w] = new Date(latest[w]).toISOString(); });
  try { localStorage.setItem(sentKey(uid), JSON.stringify(next)); } catch { /* the week would be sent again next time */ }
  return { sent: pending.length };
};

/**
 * Send the OC / Selective / Scholarship results that have not reached the teacher yet, this week's included.
 * Called after a test, when the app is opened or comes back to the front, and after a Daily Practice.
 * Cost: no read; nothing at all unless there is an unsent result, then ONE write (all weeks and old-week cleanup).
 * `existingKeys` comes from the profile the app already holds, so it needs no read either.
 */
export const syncSpecialWeekly = ({ uid, existingKeys = [], now = new Date() }) => {
  if (!uid) return Promise.resolve({ sent: 0 });
  // One send at a time; a call that arrives meanwhile runs after it and finds only what is still unsent.
  const run = (inFlight || Promise.resolve()).catch(() => {}).then(() => send({ uid, existingKeys, now }));
  inFlight = run;
  return run;
};
