// Homework set from the student's page, not in a lesson. It is a sessions/{id} document with `homeworkOnly: true`, dated the day it
// was set and without a time, so handing in, marking and history work as for lesson homework. It is NOT a lesson: anything that
// counts, shows or continues from lessons must leave it out (lessonsOnly). Pure: scripts/testExtraHomework.mjs runs it.
export const isExtraHomework = (s) => s?.homeworkOnly === true;

export const lessonsOnly = (sessions) => (Array.isArray(sessions) ? sessions : []).filter((s) => !isExtraHomework(s));

/** Not handed in on time. Lesson homework counts from the day after the lesson; extra homework from the day after its due date. */
export const isHomeworkLate = (s, today) => (isExtraHomework(s)
  ? Boolean(s.homeworkDueDate) && s.homeworkDueDate < today
  : (s?.date || '') < today);

const CLOSED = new Set(['checked', 'excused', 'deleted', 'submitted']);

/** Extra homework with no worksheet topic (a past paper or a written task): done on paper, so there is nothing to hand in online. */
export const paperOnlyExtras = (sessions) => (Array.isArray(sessions) ? sessions : []).filter((s) => isExtraHomework(s)
  && !(s.learnedTopics || []).length && String(s.homework || '').trim()
  && !CLOSED.has(s.homeworkStatus) && s.isHomeworkCompleted !== true);
