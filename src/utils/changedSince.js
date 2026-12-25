// The rules of "read only what changed", without Firestore, so they can be tested.
// The saved copy of the documents is Firestore's own on-device cache; `state` is only { day, changed, submitted }:
// the day of the last complete read, and the newest time seen for each of the two change fields.

const OVERLAP_MS = 5000;   // a server time is set a moment before the write becomes visible
const newest = (docs, field, from) => docs.reduce((max, d) => Math.max(max, d[field]?.toMillis?.() || 0), from);

/**
 * io: { readAll, readSaved, readChanged(field, sinceMs), count } → documents ({ id, ...data }) or a number.
 * Optional io.baseline() → { changed, submitted }: the newest times among ALL lessons. Needed for a list that holds only
 * some of them (one student): its own newest time can be weeks old, and every later change would be read each time.
 * Resolves to { docs, state }; state is null when nothing should be saved (offline: the saved copy was used).
 */
export async function syncChanged({ state, today, io }) {
  if (state?.day === today) {
    try {
      const [changed, submitted, total] = await Promise.all([
        io.readChanged('changedAt', Math.max(0, state.changed - OVERLAP_MS)),
        io.readChanged('homeworkSubmittedAt', Math.max(0, state.submitted - OVERLAP_MS)),
        io.count(),
      ]);
      const docs = await io.readSaved();   // the changes just read are in it
      // Deleted lessons leave no change behind, but the numbers no longer agree. Then everything is read again.
      if (docs.length === total) {
        // From these answers only, never from `docs`: another screen may have saved a newer change while an older one is still unread.
        return { docs, state: { day: today, changed: newest(changed, 'changedAt', state.changed), submitted: newest(submitted, 'homeworkSubmittedAt', state.submitted) } };
      }
    } catch { /* read everything, or fall back to the saved copy, below */ }
  }
  try {
    const from = (await io.baseline?.()) || { changed: 0, submitted: 0 };   // before the read, so nothing falls in between
    const docs = await io.readAll();
    return { docs, state: { day: today, changed: newest(docs, 'changedAt', from.changed), submitted: newest(docs, 'homeworkSubmittedAt', from.submitted) } };
  } catch (err) {
    const docs = await io.readSaved().catch(() => []);
    if (!docs.length) throw err;
    return { docs, state: null };
  }
}
