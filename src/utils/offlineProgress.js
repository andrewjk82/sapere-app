// A set answered on the offline page. Pure. Results have the shape of Daily Practice's answerResults.
import { FIRST_TRY, HINT_TRY, pointsForAttempt } from './answerAttempts.js';

export const startProgress = (set, shuffle, now = new Date()) => ({
  startedAt: now.getTime(),
  date: now.toLocaleDateString('en-CA'),             // the day it was done, for the streak
  orders: set.questions.map((q) => shuffle(q.options.length)),
  results: [],
});

const isSettled = (r) => Boolean(r) && (r.solvedOnAttempt !== null || r.attempts >= HINT_TRY);

/** The question to show next; the set's length when all are settled. */
export const nextQuestion = (set, progress) => {
  const i = set.questions.findIndex((_, idx) => !isSettled(progress?.results?.[idx]));
  return i < 0 ? set.questions.length : i;
};

export const answerOffline = (progress, { set, index, question: q, text, optionIndex, correct, now = Date.now() }) => {
  const before = progress.results[index];
  if (isSettled(before)) return progress;
  const attempt = before ? HINT_TRY : FIRST_TRY;
  const results = [...progress.results];
  results[index] = before
    ? { ...before, attempts: HINT_TRY, retryAnswer: text, pointsEarned: correct ? pointsForAttempt(attempt) : 0, solvedOnAttempt: correct ? attempt : null }
    : {
      questionId: q.id, type: q.type, year: q.year, chapterId: q.chapterId, chapterTitle: q.chapterTitle,
      topicId: q.topicId, topicCode: q.topicCode, topicTitle: q.topicTitle, topicGroup: q.topicGroup,
      difficulty: q.difficulty, generatorType: q.type, isManual: Boolean(q.isManual), isPending: false,
      selectedAnswer: text, selectedOptionIdx: optionIndex,
      correct, pointsEarned: correct ? pointsForAttempt(attempt) : 0, totalPoints: 1,
      attempts: FIRST_TRY, solvedOnAttempt: correct ? FIRST_TRY : null,
    };
  const next = { ...progress, results };
  return nextQuestion(set, next) >= set.questions.length ? { ...next, finishedAt: now } : next;
};
