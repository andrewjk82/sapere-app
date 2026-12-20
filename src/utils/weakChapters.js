import { CURRICULUM_DATA } from '../constants/curriculumData';
import { aggregateTopicStats } from './analyticsUtils';

// The chapters a student gets wrong most, from the topic stats already in their Daily Study history (no extra reads).
// Topics roll up to their curriculum chapter; Daily Calculation stages are skipped (not chapters of the question bank).
export const WEAK_CHAPTER_COUNT = 3;       // chapters per set
export const WEAK_PER_CHAPTER = 10;        // questions drawn from each
const MIN_ANSWERED = 3;                    // a chapter needs this many answers to count
const MIN_ERROR_RATE = 30;                 // % wrong

let _chapterOfTopic = null;
const chapterLookup = () => {
  if (_chapterOfTopic) return _chapterOfTopic;
  _chapterOfTopic = {};
  Object.entries(CURRICULUM_DATA).forEach(([track, yearData]) => {
    if (track === 'Daily Calculation') return;
    const chapters = Array.isArray(yearData) ? yearData : Object.values(yearData || {}).flat();
    chapters.forEach((ch) => {
      if (!ch?.id || String(ch.id).startsWith('calc-')) return;
      (ch.topics || []).forEach((t) => { if (t?.id) _chapterOfTopic[t.id] = { id: ch.id, title: ch.title || ch.id }; });
    });
  });
  return _chapterOfTopic;
};

/** [{ chapterId, title, correct, total, errorRate }] worst first; empty when there is not enough history yet. */
export const weakChaptersFromHistory = (history = []) => {
  const lookup = chapterLookup();
  const byChapter = {};
  Object.entries(aggregateTopicStats(history)).forEach(([topicId, s]) => {
    const ch = lookup[topicId];
    if (!ch) return;
    const c = (byChapter[ch.id] ||= { chapterId: ch.id, title: ch.title, correct: 0, total: 0 });
    c.correct += s.correct; c.total += s.total;
  });
  return Object.values(byChapter)
    .map((c) => ({ ...c, errorRate: Math.round(((c.total - c.correct) / c.total) * 100) }))
    .filter((c) => c.total >= MIN_ANSWERED && c.errorRate >= MIN_ERROR_RATE)
    .sort((a, b) => b.errorRate - a.errorRate || b.total - a.total)
    .slice(0, WEAK_CHAPTER_COUNT);
};

/** Random WEAK_PER_CHAPTER ids per chapter, unseen ones first (state.done = ids already answered in earlier sets). */
export const pickWeakSet = ({ questions, chapterIds, done = [], rng = Math.random }) => {
  const seen = new Set(done.map(String));
  const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  let reused = false;
  const out = [];
  chapterIds.forEach((cid) => {
    const bank = questions.filter((q) => q._chapterId === cid);
    const fresh = shuffle(bank.filter((q) => !seen.has(String(q.id))));
    const take = fresh.slice(0, WEAK_PER_CHAPTER);
    if (take.length < WEAK_PER_CHAPTER) {
      reused = true;
      const taken = new Set(take.map((q) => String(q.id)));
      take.push(...shuffle(bank.filter((q) => !taken.has(String(q.id)))).slice(0, WEAK_PER_CHAPTER - take.length));
    }
    out.push(...take.map((q) => String(q.id)));
  });
  return { questionIds: out, reused };
};
