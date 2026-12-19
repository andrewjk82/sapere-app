import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { meetLinkOf } from './meetLink';

const linkOfUser = (uid) => (uid
  ? getDoc(doc(db, 'users', uid)).then((s) => meetLinkOf(s.data()?.meetLink)).catch(() => '')
  : Promise.resolve(''));

// Turns one lesson online or off. The link is stamped on each session doc, so students need nothing on their
// profile: their own link (users/{uid}.meetLink) wins, otherwise the teacher's default one is used.
export const setLessonOnline = async (unit, on, teacherUid) => {
  const fallback = on ? await linkOfUser(teacherUid) : '';
  const links = await Promise.all(unit.sessions.map(async (s) => (on
    ? (await linkOfUser(s.studentId || s.groupStudents?.[0]?.studentId)) || fallback
    : '')));
  if (on && links.some((l) => !l)) throw new Error('no-link');
  const batch = writeBatch(db);
  unit.sessions.forEach((s, i) => batch.update(doc(db, 'sessions', s.id), { online: on, meetLink: links[i], classUpdatedAt: serverTimestamp() }));
  await batch.commit();
};
