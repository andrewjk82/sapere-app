import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../utils/lessonChanged';
import { db } from '../firebase/config';
import { notifyHomework } from '../utils/notifyHomework';
import { normalizeSubjectLabel } from '../utils/subjectLabels';

// Make-up lessons the teacher still owes (admin-only by rules). An entry added from a lesson uses the session doc id,
// so pressing the button twice never lists the same lesson twice.
export const MAKEUP_COL = 'makeup_classes';
export const DEFAULT_HOURS = 2;

const minutes = (clock = '') => {
  const m = String(clock).match(/(\d+):(\d+)\s*(AM|PM)/i);
  return m ? ((Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m[2]) : null;
};
// Lesson length in hours, to the half hour; 0 when a time is missing.
export const lessonHours = ({ startTime, endTime } = {}) => {
  const a = minutes(startTime);
  const b = minutes(endTime);
  return a == null || b == null || b <= a ? 0 : Math.round((b - a) / 30) / 2;
};

const entryFromSession = (session) => ({
  studentName: session.studentName || session.groupStudentNames?.[0] || 'Student',
  studentId: session.studentId || session.groupStudents?.[0]?.studentId || '',
  missedDate: session.date || '',
  missedTime: session.startTime || '',
  subject: session.subject || '',
  ...(lessonHours(session) ? { hours: lessonHours(session) } : {}),
  createdAt: serverTimestamp(),
});

// Make-up pressed on a lesson: list the hours and remove that lesson in one write. `others` are the other
// students' docs of the same group lesson, whose name list loses this student.
const moveLessonToMakeup = (session, others = []) => {
  const batch = writeBatch(db);
  batch.set(doc(db, MAKEUP_COL, session.id), entryFromSession(session), { merge: true });
  batch.delete(doc(db, 'sessions', session.id));
  const names = others.map((o) => o.studentName).filter(Boolean);
  others.forEach((o) => batch.update(doc(db, 'sessions', o.id), { groupStudentNames: names, ...lessonChanged() }));
  return batch.commit();
};

// Make-up hours a student is owed that have no lesson booked yet. Reads only that student's entries and lessons.
const makeupHoursLeft = async (studentId) => {
  const entries = (await getDocs(query(collection(db, MAKEUP_COL), where('studentId', '==', studentId)))).docs;
  const booked = {};
  for (let i = 0; i < entries.length; i += 30) {
    const ids = entries.slice(i, i + 30).map((d) => d.id);
    const snap = await getDocs(query(collection(db, 'sessions'), where('makeupId', 'in', ids)));
    snap.docs.map((d) => d.data()).filter((s) => s.attendance !== 'cancelled')
      .forEach((s) => { booked[s.makeupId] = (booked[s.makeupId] || 0) + lessonHours(s); });
  }
  return entries.reduce((sum, d) => sum + Math.max(0, (d.data().hours || DEFAULT_HOURS) - (booked[d.id] || 0)), 0);
};

export const addMakeup = (fields) => addDoc(collection(db, MAKEUP_COL), { ...fields, createdAt: serverTimestamp() });
export const updateMakeup = (id, fields) => updateDoc(doc(db, MAKEUP_COL, id), fields);
export const removeMakeup = (id) => deleteDoc(doc(db, MAKEUP_COL, id));

// A make-up lesson is an ordinary session doc (so Schedule, the Class page and the student all show it), tagged with
// the list entry it came from. The Make-up page reads these live, so later moves or deletes show there too.
export const addMakeupLesson = async ({ entryId, student, studentId, studentName, subject, date, startTime, endTime }) => {
  const data = {
    subject, studentId, studentName, studentEmail: String(student?.email || '').toLowerCase(),
    groupStudentNames: [studentName], groupId: `series_${Date.now()}`,
    date, startTime, endTime, makeupId: entryId,
    notes: '', homework: '', recurring: false, isHomeworkCompleted: false, reminderSent: false,
    createdAt: new Date().toISOString(),
  };
  await addDoc(collection(db, 'sessions'), { ...data, ...lessonChanged() });
  fetch('/api/send-notif', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, email: student?.email || '', subject: 'Your schedule has been updated', text: `Your ${subject} session has been scheduled for ${date} at ${startTime}.` }),
  }).catch(() => {});
};

// The Make-up button (Schedule page and Class calendar): confirm, move the lesson, then tell the student by email and
// app notification. Returns false if the teacher backs out; `onRemoved` runs as soon as the write is queued.
export const makeupAndNotify = (session, { others = [], showToast, onRemoved }) => {
  const studentId = session.studentId || session.groupStudents?.[0]?.studentId || '';
  const name = session.studentName || session.groupStudentNames?.[0] || 'Student';
  if (!window.confirm(`Move ${name}'s lesson on ${session.date} to Make-up? The lesson is removed and ${name} is notified.`)) return false;
  // Not awaited before updating the screen: offline, the commit only resolves once the server has it.
  const saved = moveLessonToMakeup(session, others);
  onRemoved?.();
  showToast(`${name} added to Make-up. Lesson removed.`, 'success');
  saved.then(async () => {
    const left = studentId ? await makeupHoursLeft(studentId).catch((e) => { console.warn(e); return null; }) : null;
    const text = [
      `Your ${normalizeSubjectLabel(session.subject || 'lesson')} lesson on ${session.date}${session.startTime ? ` at ${session.startTime}` : ''} has been cancelled and added to your make-up classes.`,
      left == null ? '' : `Total make-up time remaining: ${left} ${left === 1 ? 'hour' : 'hours'}.`,
    ].filter(Boolean).join('\n\n');
    await notifyHomework([{
      name,
      payload: {
        studentId, email: session.studentEmail || session.groupStudents?.[0]?.email || '',
        subject: 'Lesson cancelled – make-up class', text,
        metadata: { type: 'schedule_update', sessionId: session.id, date: session.date },
      },
    }], showToast);
  }, (e) => {
    console.error(e);
    showToast('Could not add to Make-up. The lesson was not removed.', 'error');
  });
  return true;
};
