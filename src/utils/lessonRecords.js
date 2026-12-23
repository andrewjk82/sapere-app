// Past lessons with nothing written down (no topics, papers, homework or notes). Pure, so scripts/testLessonRecords.mjs can run it.
import { lessonsOnly } from './extraHomework.js';

export const RECORD_WINDOW_DAYS = 28;

const minutes = (value = '') => {
  const m = String(value).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]) % 24;
  const ap = (m[3] || '').toUpperCase();
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return h * 60 + Number(m[2]);
};

const localKey = (d) => d.toLocaleDateString('en-CA');
const some = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v) && Object.keys(v).length > 0);

// Lessons that never took place need no record; `recordSkipped` is the teacher's "Nothing to record".
const NOT_HELD = new Set(['cancelled', 'absent', 'rescheduled']);

export const hasRecord = (s) => some(s.learnedTopics) || some(s.papersCovered) || some(s.homeworkPapers) || some(s.paperMarks)
  || Boolean(String(s.homework || '').trim()) || Boolean(String(s.notes || '').trim());

const isOver = (s, now) => {
  const today = localKey(now);
  if (s.date !== today) return s.date < today;
  const start = minutes(s.startTime);
  const end = minutes(s.endTime) ?? (start === null ? null : start + 90);
  return end !== null && now.getHours() * 60 + now.getMinutes() >= end;
};

/**
 * Lessons waiting for a record, newest first. A group lesson is one entry holding only the members still without one.
 * @returns {{key, date, startTime, endTime, subject, groupId, sessions}[]}
 */
export const missingRecords = (sessions, now = new Date()) => {
  const from = new Date(now); from.setDate(from.getDate() - RECORD_WINDOW_DAYS);
  const fromKey = localKey(from);
  const units = new Map();
  lessonsOnly(sessions).forEach((s) => {
    if (!s?.date || !s.studentId || s.date < fromKey || !isOver(s, now)) return;
    if (NOT_HELD.has(s.attendance) || s.recordSkipped === true || hasRecord(s)) return;
    const key = s.groupId ? `${s.groupId}|${s.date}|${s.startTime}|${s.endTime}` : s.id;
    if (!units.has(key)) units.set(key, { key, date: s.date, startTime: s.startTime || '', endTime: s.endTime || '', subject: s.subject || '', groupId: s.groupId || '', sessions: [] });
    units.get(key).sessions.push(s);
  });
  return [...units.values()].sort((a, b) => b.date.localeCompare(a.date) || (minutes(b.startTime) ?? 0) - (minutes(a.startTime) ?? 0));
};

/**
 * What to save on one member's session. Topics on a session are otherwise treated as homework for the student, so a
 * late record is stored as "taught, homework withdrawn" (homeworkStatus 'deleted', see topicProgress).
 */
export const recordFields = (session, { topics = [], papers = [] }) => ({
  ...(topics.length ? { learnedTopics: topics, ...(session.homeworkStatus ? {} : { homeworkStatus: 'deleted' }) } : {}),
  ...(papers.length ? { papersCovered: papers.map((title) => ({ title, detail: '' })) } : {}),
});
