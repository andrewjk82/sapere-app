import { recentPracticeDay } from './recentPractice';

const todayKey = () => new Date().toLocaleDateString('en-CA');

/**
 * Today's must-do rounds the student has not finished: Daily Practice, plus Daily Calculation when the teacher
 * has it on. Read from the live profile's recentPractice summary — no Firestore read. A student with no summary
 * entry for today has not finished a round today (finishQuiz writes it in the same transaction as the result).
 * Returns [{ key: 'daily' | 'calc', label }].
 */
export const dailyTasksLeft = (profile, date = todayKey()) => {
  const left = [];
  if (recentPracticeDay(profile, 'daily', date)?.completed !== true) left.push({ key: 'daily', label: 'Daily Practice' });
  if (profile?.calculationEnabled !== false && recentPracticeDay(profile, 'calc', date)?.completed !== true) {
    left.push({ key: 'calc', label: 'Daily Calculation' });
  }
  return left;
};
