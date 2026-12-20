// Turning a set finished on the offline page into a result. Pure rules; services/offlineSendService.js writes them.
import { sessionScore } from './answerAttempts.js';

/** A day only counts for the streak when its answers arrive within this many days. */
export const OFFLINE_STREAK_DAYS = 7;

const dayKey = (ms) => new Date(ms).toLocaleDateString('en-CA');
const daysBetween = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);

/** Finished sets still on this device, oldest first: [{ set, progress }]. */
export const finishedSets = (record, progress) => (record?.sets || [])
  .filter((set) => progress?.[set.id]?.finishedAt)
  .map((set) => ({ set, progress: progress[set.id] }))
  .sort((a, b) => a.progress.finishedAt - b.progress.finishedAt);

/** The day the set was finished. A device clock running ahead must not create a result in the future. */
export const doneOn = (progress, now = Date.now()) => {
  const date = dayKey(progress.finishedAt);
  const today = dayKey(now);
  return date > today ? today : date;
};

export const countsForStreak = (date, now = Date.now()) => daysBetween(date, dayKey(now)) <= OFFLINE_STREAK_DAYS;

/**
 * What this set becomes, from that day's daily_stats document (null when there is none).
 * 'sent'  already recorded: nothing may be written again
 * 'daily' that day had no finished Daily Practice
 * 'extra' it had, or today's is started and can still be finished in the app
 */
export const sendAs = ({ stat, setId, date, now = Date.now() }) => {
  if (stat?.offlineSets?.includes(setId)) return 'sent';
  if (stat?.completed === true) return 'extra';
  return stat?.abandoned === true && date === dayKey(now) ? 'extra' : 'daily';
};

export const summarise = (set, progress) => {
  const results = progress.results || [];
  return {
    score: sessionScore(results),
    total: set.questions.length,
    points: results.reduce((sum, r) => sum + (Number(r?.pointsEarned) || 0), 0),
    userAnswers: results.map((r) => r?.selectedAnswer ?? null),
    // First try only, as in Daily Practice: solved on the second go is still one to go over again.
    wrong: set.questions.filter((_, i) => results[i]?.correct === false),
  };
};

/** The slim results on the day's document, read by the student's insights and the teacher's weak points. */
export const insightResults = (results) => (results || []).filter(Boolean).map((r) => ({
  correct: r.correct,
  ...(r.questionId ? { questionId: String(r.questionId) } : {}),
  topicId: r.topicId || '', topicCode: r.topicCode || '', topicTitle: r.topicTitle || '',
  type: r.type || '', difficulty: r.difficulty || '',
}));
