import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';

// Words a student searched for and did not find. Kept on the device and sent in ONE write
// per student per day (never one write per word) — Firestore use stays at ~1 write/day at most.
// Keys carry the uid so a shared device never sends one student's words to another's profile.
const QUEUE = (uid) => `sapere:searchMissQueue:${uid}`;
const LAST = (uid) => `sapere:searchMissSentOn:${uid}`;
const MAX_QUEUE = 10;

const read = (uid) => { try { return JSON.parse(localStorage.getItem(QUEUE(uid)) || '[]'); } catch { return []; } };
const today = () => new Date().toISOString().slice(0, 10);

export function queueMiss(uid, word) {
  if (!uid) return;
  try {
    const q = read(uid);
    if (q.includes(word) || q.length >= MAX_QUEUE) return;
    localStorage.setItem(QUEUE(uid), JSON.stringify([...q, word.slice(0, 60)]));
  } catch { /* storage unavailable */ }
}

export function flushMisses(uid, storedCount = 0) {
  try {
    const q = read(uid);
    if (!uid || !q.length || storedCount >= 50) return;
    if (localStorage.getItem(LAST(uid)) === today()) return; // already sent today
    localStorage.setItem(LAST(uid), today());
    localStorage.removeItem(QUEUE(uid));
    updateDoc(doc(db, 'users', uid), { searchMisses: arrayUnion(...q) }).catch(() => {});
  } catch { /* ignore */ }
}
