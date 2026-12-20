// One student's parent weekly report: who gets it and what it says. Shared by the teacher's button
// (api/send-parent-report) and the Sunday run (api/cron-unified).
import { getWeekRangeSydney, gatherStudentWeek } from './weeklyReport.js';
import { buildParentReport } from './parentWeeklyReport.js';

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Addresses saved on parent_contacts/{studentId}, at most 5; bad ones listed apart. */
export function parentRecipients(contact = {}) {
  const saved = [...new Set([contact.parentEmail, ...(Array.isArray(contact.parentExtraEmails) ? contact.parentExtraEmails : [])]
    .map((e) => String(e || '').trim().toLowerCase())
    .filter(Boolean))];
  return { recipients: saved.filter((e) => EMAIL_RE.test(e)).slice(0, 5), invalid: saved.filter((e) => !EMAIL_RE.test(e)) };
}

export const studentDisplayName = (student) => `${student.firstName || ''} ${student.lastName || ''}`.trim()
  || student.name || student.displayName || 'Student';

export async function buildStudentParentReport(db, studentId, student, lang) {
  // Sent on a Monday (the week has just started) → report the week that just ended.
  let week = getWeekRangeSydney(new Date());
  if (week.dow === 1) week = getWeekRangeSydney(new Date(Date.now() - 24 * 3600 * 1000));
  const { dailyByDate, sessions } = await gatherStudentWeek(db, studentId, week.days, student.email || '');

  // Textbook progress: every lesson the student has had, per book (one bounded query on their own sessions).
  const allSnap = await db.collection('sessions').where('studentId', '==', studentId).get();
  const allSessions = allSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const groupKeys = [...new Set(allSessions.flatMap((s) => (s.learnedTopics || []).map((t) => t.groupKey)).filter(Boolean))];
  const curricula = {};
  await Promise.all(groupKeys.map(async (k) => {
    const [year, course] = k.split('|');
    const snap = await db.collection('curriculum').doc([String(year).replace(/ /g, '_'), course].filter(Boolean).join('_')).get();
    if (snap.exists) curricula[k] = snap.data();
  }));

  return buildParentReport({
    lang,
    name: studentDisplayName(student),
    subtitle: [student.year || student.level, 'Maths'].filter(Boolean).join(' · '),
    days: week.days,
    dailyByDate,
    sessions,
    allSessions,
    curricula,
    dailyGoal: Number(student.dailyQuestionCount) || 10,
  });
}
