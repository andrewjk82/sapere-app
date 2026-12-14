import { CURRICULUM_DATA } from '../constants/curriculumData';
import { yearNumberOf } from './examDates';
import { addTeachingDays, buildSegments, teachingDaysBetween } from './schoolCalendar';

/**
 * Year-by-year outline from this calendar year to the student's HSC year.
 * Later years lay that school year's curriculum across the terms in order
 * (Year 12 finishes by Term 3; Term 4 is the HSC).
 */

const coursesOf = (profile) => [].concat(profile?.assignedCourse || []).filter(Boolean);

export const splitIntoTerms = (items, terms) => {
  const out = [];
  let from = 0;
  for (let i = 0; i < terms; i++) {
    const size = Math.ceil((items.length - from) / (terms - i));
    out.push(items.slice(from, from + size));
    from += size;
  }
  return out;
};

const tracksFor = (schoolYear, profile) => {
  const data = CURRICULUM_DATA[`Year ${schoolYear}`];
  if (Array.isArray(data)) return data.length ? [{ course: null, chapters: data }] : [];
  if (!data) return [];
  const picked = coursesOf(profile).filter((c) => data[c]);
  const courses = picked.length ? picked : ['Advanced'].filter((c) => data[c]);
  return courses.map((course) => ({ course, chapters: data[course] }));
};

/** The profile's school year, or the highest year the teacher assigned when the profile has none. */
const schoolYearOf = (profile) => {
  const own = yearNumberOf(profile);
  if (own != null) return own;
  const assigned = [].concat(profile?.assignedYear || [])
    .map((v) => parseInt(String(v).replace(/\D/g, ''), 10))
    .filter((n) => n >= 1 && n <= 12);
  return assigned.length ? Math.max(...assigned) : null;
};

/** null when there is no school year to start from. */
export const buildHscPlan = (profile, calendarYear) => {
  const now = schoolYearOf(profile);
  if (now == null) return null;
  const years = [];
  for (let s = now; s <= 12; s++) {
    const teachingTerms = s === 12 ? 3 : 4;
    years.push({
      calendarYear: calendarYear + (s - now),
      schoolYear: s,
      tracks: tracksFor(s, profile).map((t) => ({ ...t, terms: splitIntoTerms(t.chapters, teachingTerms) })),
    });
  }
  return { hscYear: calendarYear + (12 - now), schoolYear: now, years };
};

// ── Teacher's year deadlines (profile.pathDeadlines: { "9": "2026-12-17", … }) ──

const DAY = 86400000;
const isoUtc = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const toIso = (ts) => new Date(ts).toISOString().slice(0, 10);

/** Default finish date for a school year: last day of Term 4 (Year 12: Term 3, then the HSC). */
export const defaultDeadline = (calendarYear, schoolYear) => {
  const terms = buildSegments(calendarYear).filter((s) => s.type === 'term');
  return terms[schoolYear === 12 ? 2 : 3].end - DAY;
};

/**
 * One row per school year: { schoolYear, calendarYear, chapters (all tracks), start, deadline, custom }.
 * Each year starts the day after the previous deadline (the first one at Term 1 of this year).
 */
export const yearRows = (plan, deadlines = {}) => {
  let prevEnd = null;
  return plan.years.map((y, i) => {
    const firstTerm = buildSegments(y.calendarYear).find((s) => s.type === 'term');
    const start = i === 0 ? firstTerm.start : prevEnd + DAY;
    const own = deadlines?.[y.schoolYear];
    const deadline = Math.max(start + 28 * DAY, own ? isoUtc(own) : defaultDeadline(y.calendarYear, y.schoolYear));
    prevEnd = deadline;
    return { ...y, chapters: y.tracks.flatMap((t) => t.chapters), start, deadline, custom: Boolean(own) };
  });
};

/** How many chapters the plan expects done by `today` (teaching days, linear). */
export const expectedByToday = (row, today) => {
  const total = teachingDaysBetween(row.start, row.deadline + DAY);
  if (today < row.start || total <= 0) return 0;
  return Math.min(1, teachingDaysBetween(row.start, today + DAY) / total) * row.chapters.length;
};

/** 'ahead' | 'behind' | 'on' | 'later' | 'done', comparing done chapters with the plan. */
export const yearStatusOf = (row, done, today) => {
  if (done >= row.chapters.length) return 'done';
  if (today < row.start && done === 0) return 'later';
  const diff = done - expectedByToday(row, today);
  if (diff <= -1) return 'behind';
  if (diff >= 1) return 'ahead';
  return 'on';
};

/** Teaching weeks per chapter that the deadline needs from today. */
export const paceNeeded = (row, done, today) => {
  const left = row.chapters.length - done;
  if (left <= 0) return 0;
  return teachingDaysBetween(Math.max(today, row.start), row.deadline + DAY) / 7 / left;
};

export { addTeachingDays };
