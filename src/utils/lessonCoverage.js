import { CURRICULUM_DATA } from '../constants/curriculumData';
import { deriveTopicStates, topicStatuses } from './topicProgress';
import { lessonsOnly } from './extraHomework';

/**
 * Real progress from the lessons' "Today covered" records: per chapter, how many topics have been
 * covered and on which lesson dates. A topic the teacher ticked done by hand counts too.
 */

const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const topicsOf = (chapter) => (Array.isArray(chapter.topics) && chapter.topics.length
  ? chapter.topics.map((t) => ({ id: t.id, code: t.code || '', chapterId: chapter.id }))
  : [{ id: chapter.id, code: '', chapterId: chapter.id }]);

const YEAR_OF_CHAPTER = new Map();
Object.entries(CURRICULUM_DATA).forEach(([year, data]) => {
  (Array.isArray(data) ? data : Object.values(data).filter(Array.isArray).flat()).forEach((c) => {
    if (!YEAR_OF_CHAPTER.has(c.id)) YEAR_OF_CHAPTER.set(c.id, { year, topicIds: topicsOf(c).map((t) => t.id) });
  });
});

const taughtLessons = (sessions, today) => lessonsOnly(sessions)
  .filter((s) => s?.date && s.date <= today && s.attendance !== 'cancelled');

/** The profile widened with the years/chapters actually taught, so their lanes are never missing. */
export const withTaughtTracks = (profile, sessions, today) => {
  const ids = new Set(taughtLessons(sessions, today).flatMap((s) => (s.learnedTopics || []).map((t) => t?.id)));
  const chapterIds = [...YEAR_OF_CHAPTER].filter(([, c]) => c.topicIds.some((id) => ids.has(id))).map(([id]) => id);
  if (!chapterIds.length) return profile;
  return {
    ...profile,
    assignedYear: [...[].concat(profile?.assignedYear || []), ...chapterIds.map((id) => YEAR_OF_CHAPTER.get(id).year)],
    assignedChapters: [...(profile?.assignedChapters || []), ...chapterIds],
  };
};

/** { covered, total, first, last, lastCodes } for one chapter; first/last are UTC ms or null. */
export const chapterCoverage = (chapter, sessions, today, profile) => {
  const topics = topicsOf(chapter);
  const lessons = taughtLessons(sessions, today);
  const statuses = topicStatuses(topics, deriveTopicStates(lessons, today), {
    completed: profile?.completedChapters || [],
    overrides: profile?.progressOverrides || {},
  });
  const ids = new Set(topics.map((t) => t.id));
  const dates = lessons.filter((s) => (s.learnedTopics || []).some((t) => ids.has(t?.id))).map((s) => s.date).sort();
  const lastDate = dates[dates.length - 1];
  const lastIds = new Set(lessons.filter((s) => s.date === lastDate).flatMap((s) => (s.learnedTopics || []).map((t) => t?.id)));
  return {
    covered: statuses.filter((t) => t.state !== 'none').length,
    total: topics.length,
    first: dates.length ? utc(dates[0]) : null,
    last: lastDate ? utc(lastDate) : null,
    lastCodes: topics.filter((t) => lastIds.has(t.id)).map((t) => t.code).filter(Boolean),
  };
};
