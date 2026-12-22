// Sends the sets finished on the offline page, once each.
//
// Each set is one transaction that writes the result, the XP and the set's id on that day's document together. If the
// app closes or the connection drops at any point, either all of it is there or none of it, and the id stops a set that
// is still on the device from being counted a second time. Only after that is the set removed from the device.
import { arrayUnion, deleteField, doc, increment, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { extraRoundXp } from '../utils/answerAttempts';
import {
  getEarnedXp, mergeChallengeBootCache, notifyTeacherChallengeCompleted, queueAdminDailySummary, queueChallengeStatusMeta,
  getChallengeMaxXp, summarizeByKey,
} from '../utils/challengeUtils';
import { addRoundsToTotals, buildRound, fitDetail, loadRunningTotals, newestTotals, saveRunningTotals } from '../utils/extraRoundStore';
import { idbGet, idbUpdate } from '../utils/idbStore';
import { offlineProgressKey, offlineSetsKey } from '../utils/offlineAccess';
import { countsForStreak, doneOn, finishedSets, insightResults, sendAs, summarise } from '../utils/offlineSend';
import { buildRecentPracticePatch } from '../utils/recentPractice';
import { addMistakes, getSyncSnapshot } from '../utils/secretNote';
import { encodeTopics } from '../utils/topicHistory';
import { queueDailyAssignmentCompleted } from './dailyAssignmentService';
import { extraRoundsDocRef, writeBytes } from './extraRoundService';
import { localCache } from './localCacheService';
import { queueExtraRoundDone } from './practicePoolService';
import { markLocalChallengeCompleted } from './secretNoteBonusService';
import { saveTopicHistory } from './topicHistoryService';

const list = (v) => (Array.isArray(v) ? v : []);
const nameOf = (p) => p?.name || p?.displayName || [p?.firstName, p?.lastName].filter(Boolean).join(' ') || 'Student';

const forget = async (uid, setId) => {
  // The set first: answers left behind without it are never sent or shown.
  await idbUpdate(offlineSetsKey(uid), (r) => (r ? { ...r, sets: list(r.sets).filter((s) => s.id !== setId) } : r));
  await idbUpdate(offlineProgressKey(uid), (p) => {
    const rest = { ...(p || {}) };
    delete rest[setId];
    return rest;
  });
};

const sendOne = async (uid, set, progress) => {
  const now = Date.now();
  const date = doneOn(progress, now);
  const isToday = date === new Date(now).toLocaleDateString('en-CA');
  const { score, total, points, userAnswers, wrong } = summarise(set, progress);
  const results = progress.results;
  const statRef = doc(db, 'users', uid, 'daily_stats', date);
  const userRef = doc(db, 'users', uid);
  const finished = new Date(progress.finishedAt);
  const topicStats = summarizeByKey(results, 'topicId', 'topicTitle', 'topicCode');

  // The Secret Note is on this device and skips questions it already has, so repeating this after a failed send is safe.
  let note = {};
  try { addMistakes('daily', uid, wrong); note = getSyncSnapshot(uid) || {}; } catch { /* the answers still go */ }

  const sent = await runTransaction(db, async (tx) => {
    const [statSnap, userSnap] = await Promise.all([tx.get(statRef), tx.get(userRef)]);
    const stat = statSnap.exists() ? statSnap.data() : null;
    const profile = userSnap.data() || {};
    const as = sendAs({ stat, setId: set.id, date, now });
    if (as === 'sent') return { as, xp: 0, profile };

    const hasCalculation = profile.calculationEnabled !== false;
    const fullXp = getEarnedXp(score, total, 'daily', hasCalculation);
    const year = Array.isArray(profile.assignedYear) ? profile.assignedYear[0] : profile.assignedYear;
    const xp = as === 'daily' ? fullXp : extraRoundXp(fullXp, profile.year || year);
    const round = { ...buildRound({ date, finishedAt: progress.finishedAt, xp, score, total, questions: set.questions, userAnswers, answerResults: results }), offline: true };
    const user = { totalXP: increment(xp), lastActive: new Date(now).toISOString(), ...note };
    let after = () => {};

    if (as === 'daily') {
      const streak = countsForStreak(date, now);
      const chapters = [...new Set(set.questions.map((q) => q.chapterId).filter(Boolean))];
      const record = {
        completed: true, abandoned: false, id: date, date,
        score, total, pointsScore: points, pointsTotal: total,
        challengeType: 'daily', challengeMode: 'normal', modeBonusPercent: 0, modeBonusXp: 0,
        maxXp: getChallengeMaxXp('daily', hasCalculation), xpEarned: xp,
        year: year || profile.year || '',
        chapterId: chapters.length === 1 ? chapters[0] : 'mixed',
        chapterTitle: chapters.length === 1 ? (set.questions[0].chapterTitle || '') : 'Mixed assigned topics',
        timestamp: finished.toISOString(),
        dateLabel: new Date(`${date}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }),
        topicStats,
        chapterStats: summarizeByKey(results, 'chapterId', 'chapterTitle'),
        answerResults: insightResults(results),
        questionCount: total, resultCount: results.length,
        hasDetailSnapshot: true, detailAvailable: true, hasWorkingOut: false,
        offline: true, offlineSentAt: new Date(now).toISOString(), noStreak: !streak,
        offlineSets: arrayUnion(set.id),
      };
      // Whole fields are replaced: an unfinished start on that day must not mix with these results.
      tx.set(statRef, record, { mergeFields: Object.keys(record) });
      tx.set(doc(statRef, 'detail_snapshot', 'main'), { savedAt: finished.toISOString(), ...round.detail, questionComments: [] });
      queueAdminDailySummary(tx, { userId: uid, date, challengeType: 'daily', score, total, xpEarned: xp, studentProfile: profile });
      user.challengesCompleted = increment(1);
      if (streak) {
        user.recentPractice = buildRecentPracticePatch(profile.recentPractice, {
          type: 'daily', date, score, total, completed: true, topicStats, deleteMarker: deleteField(),
        });
      }
      if (isToday) {
        queueChallengeStatusMeta(tx, uid, date, 'daily', 'completed');
        queueDailyAssignmentCompleted(tx, uid, date);
      }
      after = () => {
        if (streak) markLocalChallengeCompleted(uid, date, 'daily');
        if (isToday) mergeChallengeBootCache(uid, { date, dailyStatus: 'completed', todayCompleted: true, abandonedToday: false });
        window.dispatchEvent(new CustomEvent('sapere:daily-practice-completed', { detail: { uid, date, score, total, completed: true, challengeType: 'daily' } }));
        notifyTeacherChallengeCompleted({
          studentId: uid, studentName: nameOf(profile), challengeType: 'daily', score, total, xpEarned: xp, completedAt: finished.toISOString(),
        }).catch(() => {});
      };
    } else {
      const extraRef = extraRoundsDocRef(uid, date);
      const extra = stat?.hasExtraRounds ? await tx.get(extraRef) : null;
      const { records, bytes } = fitDetail([round], extra?.exists() ? JSON.stringify(extra.data()).length : 0);
      tx.set(extraRef, { date, rounds: arrayUnion(...records), updatedAt: serverTimestamp() }, { merge: true });
      tx.set(statRef, {
        hasExtraRounds: true,
        extraSummary: addRoundsToTotals(stat?.extraSummary ? { ...stat.extraSummary, date } : null, date, [round]),
        // Extra rounds have no results per topic on this document; weak points needs these.
        offlineTopicStats: Object.fromEntries(Object.entries(topicStats).map(([id, t]) => [id, { id, label: t.label, correct: increment(t.correct), total: increment(t.total) }])),
        offlineSets: arrayUnion(set.id),
      }, { merge: true });
      if (isToday) {
        const totals = addRoundsToTotals(newestTotals(profile.extraPractice, loadRunningTotals(uid), date), date, [round]);
        user.extraPractice = totals;
        after = () => { saveRunningTotals(uid, totals); writeBytes(uid, date, bytes); };
      }
    }

    tx.set(userRef, user, { merge: true });
    tx.set(doc(db, 'leaderboard', uid), { totalXP: increment(xp), lastUpdated: serverTimestamp() }, { merge: true });
    return { as, xp, profile, after };
  });

  // Before the set leaves the device. Skipped for a set that had already been sent.
  if (sent.as !== 'sent') saveTopicHistory(uid, [{ key: sent.as === 'daily' ? date : `${date}~o${set.id}`, topics: encodeTopics(topicStats) }]);
  await forget(uid, set.id);
  if (sent.as === 'sent') return null;

  try {
    sent.after();
    ['dashboard-insights-', 'dashboard-week-practice-v1-', 'flame-buddy-tasks-', 'flame-buddy-perf-v1-'].forEach((k) => localCache.remove(`${k}${uid}`));
    // Which questions were right, for choosing the next ones. Not worth losing a result over.
    const batch = writeBatch(db);
    queueExtraRoundDone(batch, uid, set.questions.map((q, i) => ({ id: q.id, chapterId: q.chapterId, correct: results[i]?.correct === true })));
    batch.commit().catch((err) => console.warn('Offline answers: pool not updated (non-critical):', err?.code || err));
  } catch (err) {
    console.warn('Offline answers were saved, but this screen was not refreshed:', err?.message || err);
  }
  return { score, total, xp: sent.xp };
};

/** Call under the offline-sets lock. Stops at the first failure; what is left is sent the next time the app opens. */
export const sendOfflineAnswers = async (uid) => {
  const [record, progress] = await Promise.all([idbGet(offlineSetsKey(uid)), idbGet(offlineProgressKey(uid))]);
  const done = [];
  try {
    for (const { set, progress: p } of finishedSets(record, progress)) {
      const one = await sendOne(uid, set, p);
      if (one) done.push(one);
    }
  } finally {
    const unfinished = list(record?.sets).filter((s) => progress?.[s.id] && !progress[s.id].finishedAt).map((s) => s.id);
    if (done.length || unfinished.length) {
      const sum = (key) => Math.round(done.reduce((a, d) => a + d[key], 0) * 100) / 100;
      window.dispatchEvent(new CustomEvent('sapere:offline-sent', { detail: { sets: done.length, score: sum('score'), total: sum('total'), xp: sum('xp'), unfinished } }));
    }
  }
};
