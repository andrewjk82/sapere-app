import {
  doc, deleteDoc, getDoc, updateDoc, runTransaction,
  increment, serverTimestamp, arrayUnion, collection, addDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { loadMedia, deleteMedia } from '../utils/submissionMedia';

// On an iPad (or any flaky connection) a Firestore call can wait forever for the server's answer, which left the
// teacher's Reject / Approve stuck on "Grading…". Writes are kept on the device by Firestore and sent when the
// connection allows, so we stop waiting for the acknowledgement after a few seconds and carry on; a real error
// (e.g. permission) still comes back at once. A read that does not answer in time is skipped (it keeps running).
const ACK_MS = 5000;
const settleWithin = (promise, ms = ACK_MS) => {
  const p = Promise.resolve(promise);
  p.catch(() => {});                                   // a late failure after we stopped waiting is not fatal
  return Promise.race([p, new Promise((resolve) => { setTimeout(resolve, ms); })]);
};

/**
 * Persist every manually-graded submission as a card in the student's Feedback
 * page store (users/{uid}/saved_feedback) and bump the unread badge counter.
 * Manual submissions live only in grading_queue (not in the student's stat
 * answerResults), so without this card the student never sees the result.
 * @param {import('firebase/firestore').DocumentReference} userRef users/{uid}
 */
const writeFeedbackCard = async (userRef, item, correct, feedback, annotation) => {
  try {
    const cardWrite = addDoc(collection(userRef, 'saved_feedback'), {
      questionId: item.questionId || '',
      questionText: item.questionText || '',
      // Persist the full question so the student can re-read what was asked —
      // not just the teacher's comment (image-only questions have no text).
      questionImage: item.questionImage || null,
      questionType: item.questionType || '',
      options: Array.isArray(item.options) ? item.options : [],
      graphData: item.graphData || null,
      // The student's own submission and the model answer, so the card is
      // self-contained: question → their answer → correct answer → comment.
      answerText: item.answerText || null,
      // One copy of the photo: the Feedback page shows answerImages first, so
      // answerImage is kept only when there are no answerImages.
      answerImage: Array.isArray(item.answerImages) && item.answerImages.length ? null : (item.answerImage || null),
      answerImages: Array.isArray(item.answerImages) ? item.answerImages : [],
      correctAnswer: item.correctAnswer || '',
      solution: item.solution || '',
      teacherFeedback: feedback || '',
      teacherAnnotation: annotation || null,
      correct: !!correct,
      challengeType: item.challengeType || 'daily',
      topicTitle: item.topicTitle || '',
      chapterTitle: item.chapterTitle || '',
      gradedAt: new Date().toISOString(),
      savedAt: serverTimestamp(),
      source: 'teacher',
      read: false,
    });
    const badgeWrite = updateDoc(userRef, { unreadFeedbackCount: increment(1) });
    await settleWithin(Promise.all([cardWrite, badgeWrite]));
  } catch (err) {
    console.warn('[grading] feedback card write failed (non-fatal):', err?.message || err);
  }
};

/**
 * Resolve the stats-document date key from a grading queue item.
 * Priority: item.date → submittedAt timestamp → id prefix.
 */
const resolveStatId = (item) => {
  if (item.date) return item.date;
  if (item.submittedAt) {
    const sAt = item.submittedAt;
    const d = typeof sAt.toDate === 'function' ? sAt.toDate() : new Date(sAt);
    if (!isNaN(d.getTime())) return d.toLocaleDateString('en-CA');
  }
  return item.id.split('_')[0];
};

/**
 * Mark the pending answer in the student's stat doc as definitively graded
 * (correct=false on rejection) so it stops showing as "Teacher marking".
 * Score / XP are untouched.
 */
const finalizeStatAnswer = async (item, correct, feedback = null, annotation = null) => {
  const colName = (item.challengeType === 'calc') ? 'calc_stats' : 'daily_stats';
  const safeStatId = String(resolveStatId(item)).replace(/\//g, '-');

  let statRef = doc(db, 'users', item.userId, colName, safeStatId);
  let statSnap = await getDoc(statRef);
  if (!statSnap.exists()) {
    statRef = doc(db, 'students', item.userId, colName, safeStatId);
    statSnap = await getDoc(statRef);
  }
  if (!statSnap.exists()) return;

  const statsData = statSnap.data();
  const updatedResults = [...(statsData.answerResults || [])];
  const qIndex = updatedResults.findIndex((r) => r.questionId === item.questionId);
  if (qIndex === -1) return;

  updatedResults[qIndex] = {
    ...updatedResults[qIndex],
    correct,
    isPending: false,
    gradedAt: new Date().toISOString(),
  };
  await updateDoc(statRef, { answerResults: updatedResults });
};

// The Feedback page reads only users/{uid}/saved_feedback, so cards always go there —
// never next to wherever the stat doc happened to be found (students/{uid} as a fallback
// sent 26 cards where no student could ever see them, 2026-10).
const feedbackOwnerRef = (userId) => doc(db, 'users', userId);

/**
 * Grade a teacher-review submission.
 *
 * - If approved:
 *   1. Atomically updates user `totalXP`, `points`, and the `leaderboard` doc.
 *   2. Increments `score` / `xpEarned` in the daily_stats or calc_stats sub-doc
 *      and marks the specific answer result as correct.
 * - Removes the item from `grading_queue` LAST, so a failure part-way through
 *   (e.g. quota exhausted) leaves the submission in the queue for a retry
 *   instead of silently losing the student's work.
 *
 * @param {object} item   - Grading queue document data (must include `.id`).
 * @param {boolean} approved
 * @returns {{ xpAwarded: number }}
 */
export const gradeSubmission = async (itemIn, approved, feedback = null, annotation = null) => {
  // The student's photos go onto their feedback card; an item from the live list may not have them loaded yet.
  const item = await loadMedia('grading_queue', itemIn);
  if (!item || !item.id) {
    throw new Error("Invalid grading item: missing document ID");
  }
  const userId = item.userId;
  if (!userId) {
    throw new Error("Invalid grading item: missing userId");
  }

  const type = item.challengeType || 'daily';

  if (!approved) {
    // Rejection finalises the answer as incorrect so it never lingers as
    // "Teacher marking" on the student's side. No score/XP changes — pending
    // answers were never counted as correct.
    // Everything is started together and waited for at most ACK_MS in total (see settleWithin).
    let finalize = Promise.resolve();
    if (type === 'curriculum') {
      // Topic practice keeps no server-side score — the feedback card below is the whole record.
    } else if (type === 'exam_prep') {
      finalize = updateDoc(doc(db, 'users', userId), {
        examPrepRejections: arrayUnion({
          questionId: item.questionId || '',
          topicId: item.topicId || '',
          topicTitle: item.topicTitle || '',
          rejectedAt: new Date().toISOString(),
          ...(feedback ? { teacherFeedback: feedback } : {}),
        }),
      }).catch(() => {});
    } else {
      finalize = finalizeStatAnswer(item, false, feedback, annotation).catch(() => {});
    }
    // Always record the graded result as a Feedback card so the student can see it.
    const card = writeFeedbackCard(feedbackOwnerRef(userId), item, false, feedback, annotation);
    const removal = (deleteMedia('grading_queue', item), deleteDoc(doc(db, 'grading_queue', item.id)));
    await settleWithin(Promise.all([finalize, card, removal]));
    return { xpAwarded: 0 };
  }

  // Exam prep is unscored practice: approval marks the answer correct for the
  // student's accuracy stats but awards NO XP / points / leaderboard change.
  // The approval is queued on the student's user doc; their app applies it to
  // the local exam-prep stats on next load (see examPrepService.applyTeacherApprovals).
  if (type === 'exam_prep') {
    await settleWithin(updateDoc(doc(db, 'users', userId), {
      examPrepApprovals: arrayUnion({
        questionId: item.questionId || '',
        topicId: item.topicId || '',
        topicTitle: item.topicTitle || '',
        approvedAt: new Date().toISOString(),
        ...(feedback ? { teacherFeedback: feedback } : {}),
      }),
    }));
    await writeFeedbackCard(feedbackOwnerRef(userId), item, true, feedback, annotation);
    await settleWithin((deleteMedia('grading_queue', item), deleteDoc(doc(db, 'grading_queue', item.id))));
    return { xpAwarded: 0 };
  }
  // Topic practice is unscored too: no XP, no stat doc — just the student's feedback card.
  if (type === 'curriculum') {
    await writeFeedbackCard(feedbackOwnerRef(userId), item, true, feedback, annotation);
    await settleWithin((deleteMedia('grading_queue', item), deleteDoc(doc(db, 'grading_queue', item.id))));
    return { xpAwarded: 0 };
  }
  const colName = type === 'calc' ? 'calc_stats' : 'daily_stats';

  const totalQ = item.totalQuestions || 10;
  const maxXP = type === 'calc' ? 50 : 100;
  const xpPerQuestion = Math.round(maxXP / totalQ);

  // 1. Atomic XP + leaderboard update
  await runTransaction(db, async (transaction) => {
    let userRef = doc(db, 'users', userId);
    let userSnap = await transaction.get(userRef);
    let source = 'registered';

    if (!userSnap.exists()) {
      userRef = doc(db, 'students', userId);
      userSnap = await transaction.get(userRef);
      source = 'manual';
    }

    if (!userSnap.exists()) return;

    const userData = userSnap.data();
    const newXP = (Number(userData.totalXP) || 0) + xpPerQuestion;

    transaction.update(userRef, {
      totalXP: newXP,
      points: increment(10),
      updatedAt: new Date().toISOString(),
    });

    const leaderboardId = source === 'manual' ? `manual-${userId}` : userId;
    const leaderboardRef = doc(db, 'leaderboard', leaderboardId);
    const displayName =
      userData.name ||
      userData.displayName ||
      (userData.firstName ? `${userData.firstName} ${userData.lastName || ''}`.trim() : '') ||
      'Student';
    const avatarUrl =
      userData.dreamImageUrl ||
      userData.avatarUrl ||
      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userId)}`;

    transaction.set(leaderboardRef, {
      name: displayName,
      avatarUrl,
      totalXP: newXP,
      lastUpdated: serverTimestamp(),
      role: userData.role || 'student',
      year: userData.year || userData.assignedYear || '',
    }, { merge: true });
  });

  // 2. Update the stats sub-document (daily/calc only — exam_prep returned above).
  const statId = resolveStatId(item);
  const safeStatId = String(statId).replace(/\//g, '-');

  let statRef = doc(db, 'users', userId, colName, safeStatId);
  let statSnap = await getDoc(statRef);
  if (!statSnap.exists()) {
    statRef = doc(db, 'students', userId, colName, safeStatId);
    statSnap = await getDoc(statRef);
  }

  if (statSnap.exists()) {
    const statsData = statSnap.data();
    const updatedResults = [...(statsData.answerResults || [])];
    const qIndex = updatedResults.findIndex((r) => r.questionId === item.questionId);
    if (qIndex !== -1) {
      updatedResults[qIndex].correct = true;
      updatedResults[qIndex].isPending = false;
      updatedResults[qIndex].selectedAnswer = 'Approved';
    }
    await updateDoc(statRef, {
      score: increment(1),
      xpEarned: increment(xpPerQuestion),
      ...(qIndex !== -1 ? { answerResults: updatedResults } : {}),
    });
  }

  // Always record the graded result as a Feedback card so the student can see it.
  await writeFeedbackCard(feedbackOwnerRef(userId), item, true, feedback, annotation);

  // Credit fully applied — now it is safe to remove the queue item.
  await settleWithin((deleteMedia('grading_queue', item), deleteDoc(doc(db, 'grading_queue', item.id))));

  return { xpAwarded: xpPerQuestion };
};
