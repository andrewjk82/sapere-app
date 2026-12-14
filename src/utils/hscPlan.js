import { CURRICULUM_DATA } from '../constants/curriculumData';
import { yearNumberOf } from './examDates';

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
