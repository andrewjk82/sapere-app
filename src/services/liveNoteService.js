import { useEffect } from 'react';
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { currentLiveCanvas, shrinkToJpeg } from '../utils/liveNoteRegistry';

// Teacher asks "show me your note" → the student's device uploads ONE picture of the notepad it has open →
// the teacher sees it. Nothing streams. Two tiny-by-default docs per student:
//   live_note_requests/{uid}  { requestedAt }          — the only thing a student listens to
//   live_notes/{uid}          { image, takenAt, ... }   — the picture; the teacher listens only while viewing
// Both are deleted when the teacher closes the viewer, and the hourly cron deletes any left over after 3 hours.

export const requestStudentNote = (studentId, requestedAt) => (
  setDoc(doc(db, 'live_note_requests', studentId), { requestedAt, createdAt: serverTimestamp() })
);

export const watchStudentNote = (studentId, onChange) => (
  onSnapshot(doc(db, 'live_notes', studentId), (snap) => onChange(snap.exists() ? snap.data() : null), () => onChange(null))
);

export const clearStudentNote = async (studentId) => {
  await Promise.allSettled([
    deleteDoc(doc(db, 'live_notes', studentId)),
    deleteDoc(doc(db, 'live_note_requests', studentId)),
  ]);
};

// Student side: mounted once for a signed-in student. Costs one read when the app opens and one per request.
export const useLiveNoteResponder = (uid) => {
  useEffect(() => {
    if (!uid) return undefined;
    // No clock comparisons: the teacher's and student's clocks may differ. A request that was already there
    // when the app opened is skipped; every new one (a new requestedAt) is answered.
    let handled = null;
    const unsub = onSnapshot(doc(db, 'live_note_requests', uid), async (snap) => {
      const at = snap.exists() ? Number(snap.data().requestedAt) : 0;
      if (handled === null) { handled = at; return; }
      if (!at || at === handled) return;
      handled = at;
      const send = (fields) => setDoc(doc(db, 'live_notes', uid), { ...fields, takenAt: Date.now(), createdAt: serverTimestamp() });
      // `requestedAt` / `failed` need the updated rules; until those are pasted into the console the older field set is
      // the only one accepted, so retry with it (the teacher's viewer then matches the reply by time instead).
      const reply = (fields) => send({ ...fields, requestedAt: at }).catch((e) => {
        if (e?.code !== 'permission-denied') throw e;
        const plain = { ...fields };
        delete plain.failed;
        return send(plain);
      });
      try {
        const canvas = currentLiveCanvas();
        const png = canvas ? await canvas.getApi()?.exportImage({ force: true }) : null;
        const image = png ? await shrinkToJpeg(png) : null;
        await reply({ image: image || null, empty: !image });
      } catch {
        await reply({ image: null, empty: false, failed: true }).catch(() => {});
      }
    }, () => {});
    return unsub;
  }, [uid]);
};
