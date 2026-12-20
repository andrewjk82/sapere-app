// The lesson screen that was open, remembered on this device. iPadOS can reload the home-screen app without
// warning (memory pressure); with this the teacher lands back in the same lesson instead of the Class page.
// Closing the lesson forgets it.
const KEY = 'sapere:lesson-resume';
export const RESUME_MS = 3 * 60 * 60 * 1000;

const pick = (s) => ({
  id: s?.id, studentId: s?.studentId, studentName: s?.studentName, studentEmail: s?.studentEmail,
  date: s?.date, startTime: s?.startTime, groupId: s?.groupId,
});

export const saveLessonResume = (session, activeId, notesOpen, now = Date.now()) => {
  try {
    const slim = pick(session);
    if (session?.isGroupedClass) { slim.isGroupedClass = true; slim.groupStudents = (session.groupStudents || []).map(pick); }
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ session: slim, activeId, notesOpen: Boolean(notesOpen), at: now }));
  } catch { /* private mode / storage full */ }
};

export const readLessonResume = (now = Date.now()) => {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null');
    return saved?.session && now - saved.at < RESUME_MS ? saved : null;
  } catch {
    return null;
  }
};

export const clearLessonResume = () => { try { globalThis.localStorage?.removeItem(KEY); } catch { /* ignore */ } };
