/**
 * Printed practice papers (tools/test-paper) given to a student as homework, and the teacher's hand-marked result.
 *
 * The paper is registered once on the student's profile as `homeworkPapers.<key> = { title, section, assignedAt, qs }`
 * (qs = [[questionId, questionType], …] in printed order). The teacher then ticks the questions the student got
 * wrong; that is saved as `homeworkPapers.<key>.wrong` AND folded into `specialWeekly` (week of first marking, device
 * key `dhw<key>`), so the existing score trend, question-type breakdown and "Review the mistakes" pick it up with no
 * other code. Marking again overwrites the same entry — nothing is counted twice. Papers are kept for ever
 * (specialWeekly itself keeps only KEEP_WEEKS weeks).
 */
import { getSprintWeekId } from './sprintWeek.js';
import { weekKey, deviceKey } from './specialWeekly.js';

export const HOMEWORK_EXAM_ID = 'sch-selective';

/** Papers newest first: [{ key, title, section, assignedAt, qs, wrong | null, markedAt, weekId }] */
export const paperList = (student) => Object.entries(student?.homeworkPapers || {})
  .filter(([, p]) => p && Array.isArray(p.qs) && p.qs.length)
  .map(([key, p]) => ({ key, ...p, wrong: Array.isArray(p.wrong) ? p.wrong : null }))
  .sort((a, b) => String(b.assignedAt || '').localeCompare(String(a.assignedAt || '')));

/** { [type]: [marks, total] } for the paper given the ids marked wrong. */
export const typeScores = (qs, wrong) => {
  const out = {};
  qs.forEach(([id, type]) => {
    const e = out[type] || (out[type] = [0, 0]);
    e[1] += 1; if (!wrong.includes(id)) e[0] += 1;
  });
  return out;
};

/** The single Firestore update (dot paths) that records a marking. */
export const buildMarkPatch = ({ paper, wrong, now = new Date() }) => {
  const total = paper.qs.length;
  const wrongIds = paper.qs.map(([id]) => id).filter((id) => wrong.includes(id));
  const marks = total - wrongIds.length;
  const weekId = paper.weekId || getSprintWeekId(now);
  const entry = {
    tests: 1, marks, total, secs: 0, at: now.toISOString(),
    exams: { [HOMEWORK_EXAM_ID]: { tests: 1, marks, total, kinds: { homework: 1 }, types: typeScores(paper.qs, wrongIds), wrong: wrongIds } },
  };
  return {
    patch: {
      [`homeworkPapers.${paper.key}.wrong`]: wrongIds,
      [`homeworkPapers.${paper.key}.markedAt`]: now.toISOString(),
      [`homeworkPapers.${paper.key}.weekId`]: weekId,
      [`specialWeekly.${weekKey(weekId)}.${deviceKey(`hw${paper.key}`)}`]: entry,
    },
    marks, total, wrongIds,
  };
};
