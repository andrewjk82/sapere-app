import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';

// "Reviewed together" marks live on the student's profile (users/{id}.examReviewed: question ids) so the student's own
// "Exam mistakes" list hides them too. Marks are queued per student and written together after a quiet moment (or when
// the review screen closes): clicking through a whole list is ONE write, never a burst on one document.
const DELAY_MS = 4000;
const queue = new Map();   // studentId -> Set(questionId)
const synced = new Set();  // students whose older, device-only marks were already copied this session
let timer = null;

export const flushExamReviewed = async () => {
  clearTimeout(timer); timer = null;
  const jobs = [...queue.entries()]; queue.clear();
  await Promise.all(jobs.map(([studentId, ids]) => updateDoc(doc(db, 'users', studentId), { examReviewed: arrayUnion(...ids) }).catch(() => { /* still hidden on this device */ })));
};

export const pushExamReviewed = (studentId, questionIds) => {
  if (!studentId) return;
  const set = queue.get(studentId) || new Set();
  (questionIds || []).forEach((q) => set.add(String(q)));
  if (!set.size) return;
  queue.set(studentId, set);
  clearTimeout(timer);
  timer = setTimeout(flushExamReviewed, DELAY_MS);
};

/** Copies a student's device-only marks once per session (several buttons for the same student share it). */
export const syncOldExamReviewed = (studentId, localIds, remoteIds) => {
  if (!studentId || synced.has(studentId)) return;
  synced.add(studentId);
  const have = new Set((remoteIds || []).map(String));
  pushExamReviewed(studentId, [...localIds].filter((q) => !have.has(q)));
};

if (typeof window !== 'undefined') window.addEventListener('pagehide', () => { flushExamReviewed(); });
