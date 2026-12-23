import { collection, doc, getDoc, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { lessonChanged } from './lessonChanged';
import { db } from '../firebase/config';
import { meetLinkOf } from './meetLink';

const linkOfUser = (uid) => (uid
  ? getDoc(doc(db, 'users', uid)).then((s) => meetLinkOf(s.data()?.meetLink)).catch(() => '')
  : Promise.resolve(''));

// The link an "always online" student's lessons use: their own, otherwise the teacher's default one.
export const onlineLinkFor = async (uid, teacherUid) => (await linkOfUser(uid)) || linkOfUser(teacherUid);

// Turns one lesson online or off. The link is stamped on each session doc, so students need nothing on their
// profile: their own link (users/{uid}.meetLink) wins, otherwise the teacher's default one is used.
export const setLessonOnline = async (unit, on, teacherUid) => {
  const fallback = on ? await linkOfUser(teacherUid) : '';
  const links = await Promise.all(unit.sessions.map(async (s) => (on
    ? (await linkOfUser(s.studentId || s.groupStudents?.[0]?.studentId)) || fallback
    : '')));
  if (on && links.some((l) => !l)) throw new Error('no-link');
  const batch = writeBatch(db);
  unit.sessions.forEach((s, i) => batch.update(doc(db, 'sessions', s.id), { online: on, meetLink: links[i], classUpdatedAt: serverTimestamp(), ...lessonChanged() }));
  await batch.commit();
};

// After a link changes: give lessons that are already online (today and the next two weeks) the new one, and every
// "always online" student too.
// Without this they keep the link stamped when Online was pressed, and students wait in the old room.
export const refreshOnlineLinks = async (teacherUid) => {
  const day = (offset) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA');
  const snap = await getDocs(query(collection(db, 'sessions'), where('date', '>=', day(0)), where('date', '<=', day(14))));
  const online = snap.docs.filter((d) => d.data().online === true);
  const always = (await getDocs(query(collection(db, 'users'), where('alwaysOnline', '==', true)))).docs;
  if (!online.length && !always.length) return;
  const fallback = await linkOfUser(teacherUid);
  const own = new Map();
  const batch = writeBatch(db);
  let changed = 0;
  for (const d of always) {
    const link = meetLinkOf(d.data().meetLink) || fallback;
    if (link !== (d.data().onlineLink || '')) {
      batch.update(d.ref, { onlineLink: link });
      changed += 1;
    }
  }
  for (const d of online) {
    const s = d.data();
    const uid = s.studentId || s.groupStudents?.[0]?.studentId;
    if (!own.has(uid)) own.set(uid, await linkOfUser(uid));
    const link = own.get(uid) || fallback;
    if (link !== (s.meetLink || '')) {
      batch.update(d.ref, { meetLink: link, classUpdatedAt: serverTimestamp(), ...lessonChanged() });
      changed += 1;
    }
  }
  if (changed) await batch.commit();
};
