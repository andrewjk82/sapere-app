// Deletes students' working-out pictures (and the saved questions of days whose result is gone) once they are
// PICTURE_DAYS old. The app deletes a day's result about a week later, but Firestore keeps whatever is stored under a
// deleted document, so these had piled up to 3.5 GB by December 2026.
// Fifteen days leaves time to look back at a student's working; the student page itself shows about the last week.
// Server only: nothing on students' devices is touched.
//
// Runs nightly. The last finished date is kept in system_config/picture_cleanup, so a normal night looks at one date
// (one small query per student and type), a missed night is caught up, and further runs that night cost 1 read.
// The first run starts at that day's cutoff: anything older is left alone.
export const PICTURE_DAYS = 15;
const MAX_DATES = 7;
const TYPES = ['daily_stats', 'calc_stats'];

export const shiftDate = (dateKey, days) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const deleteRefs = async (db, refs) => {
  for (let i = 0; i < refs.length; i += 450) {
    const batch = db.batch();
    refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
  return refs.length;
};

// select() with no fields: names only, so the pictures themselves are not downloaded.
const refsIn = async (col) => (await col.select().get()).docs.map((d) => d.ref);

export async function purgeOldPictures(db, { todayStr }) {
  const markRef = db.collection('system_config').doc('picture_cleanup');
  const mark = await markRef.get();
  const cutoff = shiftDate(todayStr, -PICTURE_DAYS);   // this date and newer are kept
  const doneThrough = (mark.exists && mark.data().doneThrough) || shiftDate(cutoff, -1);
  const dates = [];
  for (let d = shiftDate(doneThrough, 1); d < cutoff && dates.length < MAX_DATES; d = shiftDate(d, 1)) dates.push(d);
  const result = { dates: dates.length, pictures: 0, details: 0 };
  if (!dates.length) {
    if (!mark.exists) await markRef.set({ doneThrough });
    return result;
  }

  const users = await db.collection('users').listDocuments();
  for (const date of dates) {
    await Promise.all(users.flatMap((user) => TYPES.map(async (type) => {
      const day = user.collection(type).doc(date);
      const [pictures, details] = await Promise.all([refsIn(day.collection('working_out')), refsIn(day.collection('detail_snapshot'))]);
      const deleted = await deleteRefs(db, pictures);
      result.pictures += deleted;   // not `+= await`: the students run side by side
      // A student who stopped practising still has the result, and their history opens its questions.
      if (!details.length || (await day.get()).exists) return;
      const deletedDetails = await deleteRefs(db, details);
      result.details += deletedDetails;
    })));
    await markRef.set({ doneThrough: date });   // only after everything for the date is gone
  }
  return result;
}
