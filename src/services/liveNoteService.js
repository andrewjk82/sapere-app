import { useEffect } from 'react';
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { currentLiveCanvas, shrinkToJpeg } from '../utils/liveNoteRegistry';

// Teacher asks "show me your note" → the student's device uploads ONE picture of the notepad it has open →
// the teacher sees it. Nothing streams. Two tiny-by-default docs per student:
//   live_note_requests/{uid}  { requestedAt }          — the only thing a student listens to
//   live_notes/{uid}          { image, takenAt, ... }   — the picture; the teacher listens only while viewing
// Both are deleted when the teacher closes the viewer, and the hourly cron deletes any left over after 3 hours.

export const requestStudentNote = (studentId) => (
  setDoc(doc(db, 'live_note_requests', studentId), { requestedAt: Date.now(), createdAt: serverTimestamp() })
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
    let handled = Date.now(); // ignore a request that was already waiting before this session opened
    let first = true;
    const unsub = onSnapshot(doc(db, 'live_note_requests', uid), async (snap) => {
      const at = snap.exists() ? Number(snap.data().requestedAt) : 0;
      if (first) { first = false; if (at && Date.now() - at > 2 * 60 * 1000) return; }
      if (!at || at <= handled) return;
      handled = at;
      try {
        const canvas = currentLiveCanvas();
        const png = canvas ? await canvas.getApi()?.exportImage({ force: true }) : null;
        const image = png ? await shrinkToJpeg(png) : null;
        await setDoc(doc(db, 'live_notes', uid), { image: image || null, empty: !image, takenAt: Date.now(), createdAt: serverTimestamp() });
      } catch { /* the teacher can press the button again */ }
    }, () => {});
    return unsub;
  }, [uid]);
};
