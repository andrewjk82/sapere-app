import { serverTimestamp } from 'firebase/firestore';

/**
 * Spread into EVERY write to a `sessions` document: updateDoc(ref, { ...fields, ...lessonChanged() }).
 * The teacher's Dashboard reads only lessons changed since its last look (services/recentSessions.js) and finds them by
 * this field; a write without it stays invisible there until the next day. `npm run test:lesson-sync` checks the code.
 * (A student handing in homework may only set homeworkStatus / homeworkSubmittedAt, so that time is looked at too.)
 */
export const lessonChanged = () => ({ changedAt: serverTimestamp() });
