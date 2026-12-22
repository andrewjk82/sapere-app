// The automatic parent weekly report: Monday 8 AM Sydney, with the 9 and 10 AM runs as retries.
// Progress is kept in two places: weekly_report/{weekId} (which students are finished) and
// parent_contacts/{id}.weeklySent { week, to } (which addresses already have it), so a retry never sends a second copy.
import { buildStudentParentReport, parentRecipients, reportWeek, studentDisplayName } from './parentReportData.js';

const BATCH = 15;           // students per hourly run
const LAST_RUN_MIN = 585;   // 9:45 AM: the 10 AM run is the last one

/** Monday 7:45–10:45 AM Sydney. */
export const isParentReportWindow = (dow, totalMin) => dow === 1 && totalMin >= 465 && totalMin <= 645;

export async function sendWeeklyParentReports({ db, now, sydTotalMin, logs, sendMail, alertTeacher, isStudentProfile, build = buildStudentParentReport }) {
  const { weekId, label } = reportWeek(now);
  const reportRef = db.collection('weekly_report').doc(weekId);
  const state = (await reportRef.get()).data() || {};
  if (state.parentStatus === 'complete') {
    logs.push(`[Parent weekly] Already complete for week ${weekId}.`);
    return;
  }
  const done = new Set(state.parentSentIds || []);
  const skipped = new Set(state.parentSkippedIds || []);
  const contacts = (await db.collection('parent_contacts').get()).docs
    .map((d) => ({ id: d.id, ref: d.ref, contact: d.data() || {} }))
    .map((c) => ({ ...c, ...parentRecipients(c.contact) }))
    .filter((c) => c.recipients.length || c.invalid.length);
  const pending = contacts.filter((c) => !done.has(c.id) && !skipped.has(c.id));

  const problems = new Map();   // student name → what went wrong
  for (const c of pending.slice(BATCH)) problems.set(c.id, ['Not reached yet', '']);

  await Promise.all(pending.slice(0, BATCH).map(async ({ id, ref, contact, recipients, invalid }) => {
    let name = id;
    try {
      const student = (await db.collection('users').doc(id).get()).data();
      if (!student || !isStudentProfile(student)) { skipped.add(id); return; }
      name = studentDisplayName(student);
      if (recipients.length) {
        const { subject, html, hasContent } = await build(db, id, student, contact.parentLang === 'ko' ? 'ko' : 'en', now);
        // A week with no lesson, homework, practice or test (holidays): no email.
        if (!hasContent) { skipped.add(id); return; }
        const got = new Set(contact.weeklySent?.week === weekId ? contact.weeklySent.to : []);
        const failed = [];
        // One message per address, so recipients never see each other's email.
        for (const to of recipients) {
          if (got.has(to)) continue;
          try {
            await sendMail({ to, subject, html });
          } catch (e) {
            failed.push(`${to}: ${e.message}`);
            continue;
          }
          got.add(to);
          await ref.set({ weeklySent: { week: weekId, to: [...got] } }, { merge: true });
        }
        if (failed.length) { problems.set(id, [name, failed.join('; ')]); return; }
      }
      if (invalid.length) problems.set(id, [name, `Check this address: ${invalid.join(', ')}`]);
      else done.add(id);
    } catch (e) {
      problems.set(id, [name, e.message]);
    }
  }));

  const complete = problems.size === 0;
  const lastRun = sydTotalMin >= LAST_RUN_MIN;
  await reportRef.set({
    weekId,
    parentStatus: complete ? 'complete' : 'partial',
    parentSentIds: [...done],
    parentSkippedIds: [...skipped],
  }, { merge: true });
  logs.push(`[Parent weekly] ${done.size} students sent, ${skipped.size} skipped, ${problems.size} not sent (week ${weekId}).`);

  if (!complete && lastRun && !state.parentAlerted) {
    await alertTeacher({
      title: `Parent reports not sent: ${problems.size}`,
      rows: [...problems.values()],
      note: `Week ${label}. Open the student's page and use "Parent report" to send it again.`,
    });
    await reportRef.set({ parentAlerted: true }, { merge: true });
  }
}
