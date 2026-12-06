import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';

// Words a student searched for and did not find. Kept on the device and sent in ONE write
// per student per day (never one write per word) — Firestore use stays at ~1 write/day at most.
const QUEUE = 'sapere:searchMissQueue';
const LAST = 'sapere:searchMissSentOn';
const MAX_QUEUE = 10;

const read = () => { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]'); } catch { return []; } };
const today = () => new Date().toISOString().slice(0, 10);

export function queueMiss(word) {
  try {
    const q = read();
    if (q.includes(word) || q.length >= MAX_QUEUE) return;
    localStorage.setItem(QUEUE, JSON.stringify([...q, word.slice(0, 60)]));
  } catch { /* storage unavailable */ }
}

export function flushMisses(uid, storedCount = 0) {
  try {
    const q = read();
    if (!uid || !q.length || storedCount >= 50) return;
    if (localStorage.getItem(LAST) === today()) return; // already sent today
    localStorage.setItem(LAST, today());
    localStorage.removeItem(QUEUE);
    updateDoc(doc(db, 'users', uid), { searchMisses: arrayUnion(...q) }).catch(() => {});
  } catch { /* ignore */ }
}
