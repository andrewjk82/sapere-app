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
  // Year 11/12 stages the teacher chose on the Road to HSC win over the assigned course.
  const staged = [].concat(profile?.pathStages?.[schoolYear] || []).filter((c) => data[c]);
  if (staged.length) return staged.map((course) => ({ course, chapters: data[course] }));
  const picked = coursesOf(profile).filter((c) => data[c]);
  const courses = picked.length ? picked : ['Advanced'].filter((c) => data[c]);
  return courses.map((course) => ({ course, chapters: data[course] }));
};

/** Courses a Year 11/12 stage can be (in curriculum order). */
export const stageOptions = (schoolYear) => {
  const data = CURRICULUM_DATA[`Year ${schoolYear}`];
  return data && !Array.isArray(data) ? Object.keys(data).filter((k) => Array.isArray(data[k])) : [];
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
 * One row per stage: a school year, or one course of Year 11/12 (several courses run side by side).
 * { key, schoolYear, calendarYear, course, tracks, chapters, start, deadline, custom }
 * Dates are keyed by `key` ("9", "11|Extension 1"); a year-level date ("11") is the fallback.
 * A stage starts on the teacher's start date, otherwise the day after the previous year's last finish.
 */
export const yearRows = (plan, deadlines = {}, starts = {}) => {
  const rows = [];
  let prevEnd = null;
  plan.years.forEach((y, i) => {
    const firstTerm = buildSegments(y.calendarYear).find((s) => s.type === 'term');
    const tracks = y.tracks.length ? y.tracks : [{ course: null, chapters: [] }];
    let yearEnd = prevEnd;
    tracks.forEach((t) => {
      const key = t.course ? `${y.schoolYear}|${t.course}` : String(y.schoolYear);
      const ownStart = starts?.[key] || starts?.[y.schoolYear];
      const start = ownStart ? isoUtc(ownStart) : (i === 0 ? firstTerm.start : prevEnd + DAY);
      const own = deadlines?.[key] || deadlines?.[y.schoolYear];
      const deadline = Math.max(start + 28 * DAY, own ? isoUtc(own) : defaultDeadline(y.calendarYear, y.schoolYear));
      yearEnd = Math.max(yearEnd ?? deadline, deadline);
      rows.push({ ...y, key, course: t.course, tracks: [t], chapters: t.chapters, start, deadline, custom: Boolean(own || ownStart) });
    });
    prevEnd = yearEnd;
  });
  return rows;
};

/** HSC written exams start (mid-October) and the past-paper block before them. */
export const hscExamStart = (hscYear) => Date.UTC(hscYear, 9, 12);
export const pastPaperBlock = (rows, hscYear) => {
  const last = rows.filter((r) => r.schoolYear === 12).reduce((m, r) => Math.max(m, r.deadline), 0);
  if (!last) return null;
  const start = last + DAY;
  const end = hscExamStart(hscYear) - DAY;
  return { start, end, weeks: Math.max(0, Math.round((end - start) / DAY / 7)) };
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
