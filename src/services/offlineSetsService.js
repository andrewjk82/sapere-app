// Keeps the Daily Practice sets for offline mode on this device, and tells the teacher how many are ready.
// Runs in the background after the app opens. With offline mode off and nothing stored it costs no network at all.
import { deleteField, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { idbDel, idbGet, idbSet } from '../utils/idbStore';
import { requestPersistentStorage } from '../utils/homeworkLocalStore';
import { allowOffline, offlineProgressKey, offlineSetsKey, stopOffline } from '../utils/offlineAccess';
import { deviceLabel, offlineSettings, planOfflineSets, readySets, worksOffline } from '../utils/offlineSets';
import { buildOfflineSet, getCurriculumSignature } from './dailyAssignmentService';
import { sendOfflineAnswers } from './offlineSendService';
import { releasePoolIds, reservePoolIds } from './practicePoolService';

const DEVICE_KEY = 'sapere:offlineDeviceId';

const deviceId = () => {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = `d${Math.random().toString(36).slice(2, 10)}`; localStorage.setItem(DEVICE_KEY, id); }
    return id;
  } catch { return null; }
};

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

// One write when the number changes, else at most one a day.
const report = async (uid, profile, { enabled, ready, wanted }) => {
  const id = deviceId();
  if (!id) return;
  const last = profile?.offlineDevices?.[id];
  if (!enabled) {
    if (last) await updateDoc(doc(db, 'users', uid), { [`offlineDevices.${id}`]: deleteField() });
    return;
  }
  const now = Date.now();
  if (last && last.ready === ready && last.wanted === wanted && sameDay(last.at, now)) return;
  await updateDoc(doc(db, 'users', uid), { [`offlineDevices.${id}`]: { label: deviceLabel(navigator), ready, wanted, at: now } });
};

const refresh = async (uid, profile) => {
  const settings = offlineSettings(profile);
  const key = offlineSetsKey(uid);
  if (!settings.enabled) await stopOffline();
  const [stored, progress] = await Promise.all([idbGet(key), idbGet(offlineProgressKey(uid))]);
  // The offline page keeps answers in a record of their own; a set with answers is never replaced.
  const record = stored && { ...stored, sets: stored.sets.map((s) => (progress?.[s.id] ? { ...s, startedAt: progress[s.id].startedAt } : s)) };
  if (!settings.enabled && !record) { await report(uid, profile, { enabled: false }); return; }

  const signature = getCurriculumSignature(profile);
  const size = Math.max(1, Math.min(50, Number(profile?.dailyQuestionCount) || 10));
  const { keep, drop, missing } = planOfflineSets({ record, settings, signature, size });
  let sets = keep;
  const save = () => (sets.length || settings.enabled ? idbSet(key, { signature, size, sets }) : idbDel(key));
  if (drop.length) {
    await save();
    await releasePoolIds(uid, drop.flatMap((s) => s.reserved || []));
  }
  if (missing > 0) await requestPersistentStorage();

  try {
    // Saved one at a time: closing the app half-way keeps the sets already finished.
    for (let i = 0; i < missing; i += 1) {
      const questions = await buildOfflineSet({
        uid, studentProfile: profile, questionCount: size, accept: worksOffline,
        excludeIds: sets.flatMap((s) => s.questions.map((q) => q.id)),
      });
      if (questions.length < size) break;       // not enough questions that work offline
      const reserved = await reservePoolIds(uid, questions);
      const now = Date.now();
      const before = sets;
      sets = [...sets, { id: `${now}-${i}`, preparedAt: now, questions, reserved }];
      if (!(await save())) {                    // storage full or blocked
        sets = before;
        await releasePoolIds(uid, reserved);
        break;
      }
    }
  } finally {
    // Sets are only "ready" when the page that opens them is on the device too.
    let pageReady = false;
    if (settings.enabled) {
      try { await allowOffline(uid); pageReady = true; } catch (err) { console.warn('Offline page not saved:', err?.message || err); }
    }
    await report(uid, profile, { enabled: settings.enabled, ready: pageReady ? readySets(sets) : 0, wanted: settings.sets });
  }
};

// Two open tabs must not both fill the same device, or both send the same answers.
const locked = async (uid, work, failed) => {
  if (!uid || navigator.onLine === false) return;
  try {
    if (navigator.locks?.request) await navigator.locks.request(`sapere-offline-sets:${uid}`, work);
    else await work();
  } catch (err) {
    console.warn(`${failed} (tried again next time):`, err?.code || err);
  }
};
export const refreshOfflineSets = (uid, profile) => (profile ? locked(uid, () => refresh(uid, profile), 'Offline sets were not refreshed') : undefined);
export const sendOfflineSets = (uid) => locked(uid, () => sendOfflineAnswers(uid), 'Offline answers were not sent');
