import { baselineOf, kindInfo } from './studentWeakness.js';

// The three lines shown before a one-student lesson: what got better, what got worse, what to do today.
// Compared per chapter, not per topic: two weeks of work rarely has enough questions on one topic to say anything.
export const BRIEF_DAYS = 14;
const COMPARE_DAYS = 90;         // "before" means the 90 days ahead of those two weeks
const MIN_EACH = 5;              // questions needed on both sides
const MIN_CHANGE = 15;           // points; smaller moves are noise with this many questions

const dayNumber = (key) => Math.round(new Date(`${key}T12:00:00`).getTime() / 86400000);
const pct = (r) => (r.got / r.total) * 100;
const GOOD = 80;
const POOR = 60;
// Homework where every question is ✗ was most likely not done, which says nothing about what the student can do.
const notDone = (r) => r.source === 'homework' && r.got === 0 && r.n >= MIN_EACH;
const usable = (r) => !r.skipped && !r.running && r.date && r.total > 0 && !notDone(r);

/** Chapters worked on in the last two weeks: [{ id, title, now, n, before, change }]; before / change are null without enough earlier work. */
export const recentChapters = (topics, today) => {
  const end = dayNumber(today);
  const chapters = new Map();
  (topics || []).forEach((t) => t.evidence.forEach((r) => {
    if (!usable(r)) return;
    const age = end - dayNumber(r.date);
    if (age < 0 || age >= BRIEF_DAYS + COMPARE_DAYS) return;
    if (!chapters.has(t.chapterId)) chapters.set(t.chapterId, { id: t.chapterId, title: t.chapterTitle, now: { n: 0, sum: 0 }, before: { n: 0, sum: 0 } });
    const side = chapters.get(t.chapterId)[age < BRIEF_DAYS ? 'now' : 'before'];
    side.n += r.n; side.sum += r.n * pct(r);        // by question, so a paper's marks do not outweigh everything else
  }));
  return [...chapters.values()]
    .filter((c) => c.now.n >= MIN_EACH)
    .map((c) => {
      const now = Math.round(c.now.sum / c.now.n);
      const before = c.before.n >= MIN_EACH ? Math.round(c.before.sum / c.before.n) : null;
      return { id: c.id, title: c.title, now, n: c.now.n, before, change: before === null ? null : now - before };
    });
};

/**
 * @param view studentWeakness(...) · today the lesson's date
 * @returns {{ good, bad, enough, focus }} good / bad: a recentChapters row or null. A real change comes first; without one,
 *          the best chapter of the two weeks (80% or more) and the worst (under 60%). enough: any chapter had 5 questions.
 *          focus: the topic to work on today, weak ones first, then one to watch; null when there is neither.
 */
export const lessonBrief = (view, today) => {
  const chapters = recentChapters(view?.topics, today);
  const best = (list, score) => [...list].sort((a, b) => score(b) - score(a) || b.n - a.n)[0] || null;
  const fixed = new Set((view?.followUps || []).filter((f) => f.status === 'fixed').map((f) => f.topicId));
  const top = view?.fixFirst?.[0] || best((view?.topics || []).filter((t) => t.level === 'watch' && !fixed.has(t.topicId)).map((t) => ({ ...t })), (t) => t.priority);
  return {
    good: best(chapters.filter((c) => c.change >= MIN_CHANGE && c.now >= POOR), (c) => c.change) || best(chapters.filter((c) => c.now >= GOOD && !(c.change <= -MIN_CHANGE)), (c) => c.now),
    bad: best(chapters.filter((c) => c.change !== null && c.change <= -MIN_CHANGE && c.now < GOOD), (c) => -c.change) || best(chapters.filter((c) => c.now < POOR && !(c.change >= MIN_CHANGE)), (c) => -c.now),
    enough: chapters.length > 0,
    focus: top ? { topicId: top.topicId, title: [top.code, top.title].filter(Boolean).join(' '), chapter: top.chapterTitle, pct: baselineOf(top), why: top.reason, next: kindInfo(top.kind)?.next || '', exam: top.exam } : null,
  };
};

/** One topic month by month, oldest first: [{ month: 'YYYY-MM', n, pct }]. Exam Prep's undated totals are left out. */
export const monthlyResults = (topic, months = 6) => {
  const by = new Map();
  topic.evidence.forEach((r) => {
    if (!usable(r)) return;
    const m = by.get(r.date.slice(0, 7)) || { month: r.date.slice(0, 7), n: 0, sum: 0 };
    m.n += r.n; m.sum += r.n * pct(r);
    by.set(m.month, m);
  });
  return [...by.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-months).map(({ month, n, sum }) => ({ month, n, pct: Math.round(sum / n) }));
};

const GAP = 20;
/** Good outside exams but much worse in past papers: { practice, paper } or null. */
export const examGap = (topic) => {
  const paper = topic.sources.paper;
  const rest = ['homework', 'practice', 'examPrep'].map((s) => topic.sources[s]).filter(Boolean);
  const n = rest.reduce((a, s) => a + s.total, 0);
  if (!paper || paper.n < 2 || n < 5) return null;
  const other = Math.round((rest.reduce((a, s) => a + s.got, 0) / n) * 100);
  return other - paper.pct >= GAP ? { practice: other, paper: paper.pct } : null;
};
