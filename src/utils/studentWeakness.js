import { lessonsOnly } from './extraHomework.js';
import { CURRICULUM_DATA } from '../constants/curriculumData.js';
import { gotMarks, lessonPapers, limitPaper } from './pastPapers.js';

/**
 * One student's weak points, from everything they have answered: past papers, textbook homework, Daily Practice and
 * Exam Prep. Pure: no reads and no writes here.
 *
 * Every source becomes evidence rows { source, topicId, date, n, got, total }: n = questions, got / total = marks (for a
 * paper with printed marks) or questions. A topic's mastery is the average of its sources' results, where a source counts
 * for more the more it says about exams (SOURCE_WEIGHT) and the more recent questions it has, up to QUESTION_CAP, so a
 * long Daily Practice history cannot drown out one exam paper.
 */
export const SOURCES = ['paper', 'homework', 'practice', 'examPrep'];
export const SOURCE_LABEL = { paper: 'Past papers', homework: 'Homework', practice: 'Daily Practice', examPrep: 'Exam Prep' };
const SOURCE_WEIGHT = { paper: 2, homework: 1, practice: 1, examPrep: 1 };
const QUESTION_CAP = 20;
const HALF_LIFE_DAYS = 45;
const OLDEST_WEIGHT = 0.25;       // old work never fades below this, so one new answer cannot overturn twenty older ones
const STALE_DAYS = 90;
const NOT_DONE_FROM = 10;        // a topic's homework with this many questions, all ✗, was most likely not handed in: shown, not counted
export const MIN_QUESTIONS = 5;
export const WEAK_BELOW = 60;
export const WATCH_BELOW = 80;
const RECENT_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

let lookup = null;
/** topicId → { code, title, chapterId, chapterTitle, year, order }; Daily Calculation stages are left out. */
const topicInfo = () => {
  if (lookup) return lookup;
  lookup = new Map();
  let order = 0;
  Object.entries(CURRICULUM_DATA).forEach(([year, data]) => {
    if (year === 'Daily Calculation') return;
    const courses = Array.isArray(data) ? [['', data]] : Object.entries(data || {}).filter(([, v]) => Array.isArray(v));
    courses.forEach(([course, chapters]) => chapters.forEach((ch) => (ch.topics || []).forEach((t) => {
      order += 1;
      if (t?.id && lookup.has(t.id)) lookup.get(t.id).inChapters.push(ch.id);
      else if (t?.id) lookup.set(t.id, { inChapters: [ch.id], code: t.code || '', title: t.title || t.id, chapterId: ch.id, chapterTitle: ch.title || ch.id, year: [year, course].filter(Boolean).join(' '), order });
    })));
  });
  return lookup;
};

const pct = (got, total) => (total > 0 ? (got / total) * 100 : null);
const dayOf = (v) => {
  const d = v?.toDate ? v.toDate() : typeof v?.seconds === 'number' ? new Date(v.seconds * 1000) : typeof v === 'number' ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-CA') : String(typeof v === 'string' ? v : '').slice(0, 10);
};

/** Marked papers in these lessons whose question list is needed: [paperId]. */
export const markedPaperIds = (sessions) => [...new Set((sessions || []).flatMap((s) => lessonPapers(s).filter((p) => s.paperMarks?.[p.id]).map((p) => p.id)))].sort();

const paperRows = (sessions, papers) => (sessions || []).flatMap((s) => lessonPapers(s).flatMap((p) => {
  const result = s.paperMarks?.[p.id];
  const data = limitPaper(papers?.[p.id], p);
  if (!result || !data) return [];
  const by = new Map();
  data.qs.forEach(([id, label, token, topicId, max]) => {
    if (!topicId) return;
    const worth = data.total ? max : 1;                 // a question whose printed mark is unknown counts as one question
    if (!worth) return;
    const row = by.get(topicId) || { source: 'paper', topicId, date: s.date || dayOf(result.markedAt), n: 0, got: 0, total: 0, unit: data.total ? 'marks' : 'questions', title: p.title, paper: p, sessionId: s.id, wrong: [] };
    const got = gotMarks(result.marks?.[id], worth);
    row.n += 1; row.got += got; row.total += worth;
    if (got < worth) row.wrong.push({ id, label, token });
    by.set(topicId, row);
  });
  return [...by.values()];
}));

const homeworkRows = (sessions) => (sessions || []).flatMap((s) => {
  const by = new Map();
  Object.entries(s.homeworkMarks || {}).forEach(([key, mark]) => {
    if (!['c', 'x', 'h'].includes(mark)) return;
    const [topicId, , ...rest] = key.split('|');
    const row = by.get(topicId) || { source: 'homework', topicId, date: s.date || '', n: 0, got: 0, total: 0, unit: 'questions', title: 'Homework', sessionId: s.id, wrong: [] };
    row.n += 1; row.total += 1; row.got += mark === 'c' ? 1 : mark === 'h' ? 0.5 : 0;
    if (mark !== 'c') row.wrong.push({ id: key, label: rest.join('|') });
    by.set(topicId, row);
  });
  return [...by.values()].map((row) => (row.n >= NOT_DONE_FROM && row.wrong.every((w) => s.homeworkMarks[w.id] === 'x') && row.wrong.length === row.n ? { ...row, skipped: true } : row));
});

const statRows = (stats) => (stats || []).flatMap((stat) => [...Object.entries(stat.topicStats || {}), ...Object.entries(stat.offlineTopicStats || {})]
  .filter(([, t]) => t?.total > 0)
  .map(([topicId, t]) => ({ source: 'practice', topicId, date: String(stat.date || stat.id || '').slice(0, 10), n: t.total, got: t.correct || 0, total: t.total, unit: 'questions', title: 'Daily Practice' })));

// Exam Prep keeps running totals, not dates: the last answer in the topic dates the whole row, and it never counts as a trend.
const examPrepRows = (state) => {
  const last = {};
  Object.values(state?.progress?.byId || {}).forEach((q) => { if (q?.topicId && Number(q.lastAt) > (last[q.topicId] || 0)) last[q.topicId] = Number(q.lastAt); });
  return Object.entries(state?.stats?.byTopic || {})
    .filter(([, t]) => t?.attempted > 0)
    .map(([topicId, t]) => ({ source: 'examPrep', topicId, date: dayOf(last[topicId] || state?.updatedAt), n: t.attempted, got: Math.min(t.correct || 0, t.attempted), total: t.attempted, unit: 'questions', title: 'Exam Prep', running: true }));
};

const sum = (rows) => rows.reduce((a, r) => ({ n: a.n + r.n, got: a.got + r.got, total: a.total + r.total }), { n: 0, got: 0, total: 0 });

const KIND = {
  concept: { label: 'Concept gap', next: 'Teach it again, then a short set.' },
  exam: { label: 'Weak in exams', next: 'Practise exam questions on this topic.' },
  forgotten: { label: 'Forgotten', next: 'A short review.' },
  calculation: { label: 'Maybe calculation slips', next: 'Check the working; keep up Daily Calculation.' },
  shaky: { label: 'Not secure yet', next: 'A few more questions.' },
};
export const kindInfo = (kind) => KIND[kind] || null;

const round = (n) => Math.round(n);
const num = (n) => (Number.isInteger(n) ? n : Number(n.toFixed(1)));

const topicView = (topicId, everyRow, info, today, calcWeak) => {
  const rows = everyRow.filter((r) => !r.skipped);
  const now = new Date(`${today}T12:00:00`).getTime();
  const age = (r) => (r.date ? Math.max(0, (now - new Date(`${r.date}T12:00:00`).getTime()) / DAY) : HALF_LIFE_DAYS);
  const fade = (r) => Math.max(OLDEST_WEIGHT, 0.5 ** (age(r) / HALF_LIFE_DAYS));
  const sources = {};
  let top = 0; let bottom = 0; let freshN = 0;
  SOURCES.forEach((source) => {
    const list = rows.filter((r) => r.source === source);
    if (!list.length) return;
    const all = sum(list);
    const fadedN = list.reduce((a, r) => a + r.n * fade(r), 0);
    const score = list.reduce((a, r) => a + r.n * fade(r) * pct(r.got, r.total), 0) / fadedN;   // recent work counts more
    sources[source] = { ...all, pct: round(pct(all.got, all.total)) };
    const w = SOURCE_WEIGHT[source] * Math.min(QUESTION_CAP, fadedN);
    top += w * score; bottom += w; freshN += fadedN;
  });
  const total = sum(rows);
  const mastery = bottom ? round(top / bottom) : 0;
  const dated = rows.filter((r) => !r.running && r.date);
  const recent = sum(dated.filter((r) => age(r) <= RECENT_DAYS));
  const before = sum(dated.filter((r) => age(r) > RECENT_DAYS));
  const change = recent.n >= 4 && before.n >= 4 ? round(pct(recent.got, recent.total) - pct(before.got, before.total)) : null;

  const others = sum(rows.filter((r) => r.source !== 'paper'));
  const paper = sources.paper;
  const otherPct = others.n ? round(pct(others.got, others.total)) : null;
  const enough = total.n >= MIN_QUESTIONS;
  let kind = null; let reason = '';
  if (enough) {
    const recentPct = round(pct(recent.got, recent.total) ?? 0); const beforePct = round(pct(before.got, before.total) ?? 0);
    const unit = rows.filter((r) => r.source === 'paper').every((r) => r.unit === 'marks') ? 'marks' : 'questions';
    if (paper && paper.n >= 2 && others.n >= MIN_QUESTIONS && paper.pct < WEAK_BELOW && otherPct >= 75) {
      kind = 'exam'; reason = `Lost ${num(paper.total - paper.got)} of ${num(paper.total)} ${unit} in past papers, but ${otherPct}% right elsewhere.`;
    } else if (change !== null && beforePct >= WATCH_BELOW && recentPct < 65) {
      kind = 'forgotten'; reason = `${beforePct}% right before, ${recentPct}% in the last ${RECENT_DAYS} days.`;
    } else if (mastery < WEAK_BELOW) {
      kind = 'concept';
      reason = paper ? `Lost ${num(paper.total - paper.got)} of ${num(paper.total)} ${unit} in past papers${others.n ? `, ${otherPct}% right elsewhere` : ''}.` : `${num(total.got)} of ${total.n} questions right.`;
    } else if (mastery < WATCH_BELOW) {
      kind = calcWeak ? 'calculation' : 'shaky';
      reason = calcWeak ? `${mastery}% here, and Daily Calculation is at ${calcWeak}%.` : `${num(total.got)} of ${num(total.total)} ${total.total === total.n ? 'questions' : 'marks and questions'} right.`;
    }
  }
  const latest = rows.reduce((a, r) => (r.date > a ? r.date : a), '');
  if (kind && latest && age({ date: latest }) > STALE_DAYS) reason += ` Last tried in ${new Date(`${latest}T12:00:00`).toLocaleDateString('en-AU', { month: 'long' })}, so check it again first.`;
  const level = !enough ? 'few' : mastery < WEAK_BELOW || kind === 'exam' || kind === 'forgotten' ? 'weak' : mastery < WATCH_BELOW ? 'watch' : 'good';
  const lost = paper ? paper.total - paper.got : 0;
  return {
    topicId, ...info, mastery, level, kind, reason, change, sources, n: total.n,
    // Worst first; plenty of recent questions and marks lost in papers move a topic up.
    priority: (100 - mastery) * Math.min(1, 0.3 + freshN / 20) + Math.min(30, lost * 3),
    evidence: [...everyRow].sort((a, b) => b.date.localeCompare(a.date)),
  };
};

export const EXAM_SOON_DAYS = 30;
const SCOPE_MOVED_DAYS = 60;
const dayGap = (from, to) => Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / DAY);

/**
 * What each term exam covers: the student keeps `examScope: { term4: { date, chapters: [chapterId] } }`. The date is the
 * exam's when the chapters were chosen, so next year's Term 4 exam does not inherit this year's chapters.
 */
export const scopeOf = (student, key) => {
  const date = student?.[`${key}ExamDate`]; const scope = student?.examScope?.[key];
  return date && scope?.date && Math.abs(dayGap(scope.date, date)) <= SCOPE_MOVED_DAYS && Array.isArray(scope.chapters) ? scope.chapters : [];
};
/** Term exams in the next 30 days, nearest first: [{ key, label, days, chapters }]; chapters is empty until they are chosen. */
export const examsSoon = (student, today = new Date().toLocaleDateString('en-CA')) => ['', 'ext1'].flatMap((p) => [1, 2, 3, 4].map((t) => `${p}term${t}`))
  .filter((key) => /^\d{4}-\d\d-\d\d$/.test(student?.[`${key}ExamDate`] || ''))
  .map((key) => ({ key, label: `${key.startsWith('ext1') ? 'Ext 1 ' : ''}Term ${key.slice(-1)} exam`, days: dayGap(today, student[`${key}ExamDate`]), chapters: scopeOf(student, key) }))
  .filter((e) => e.days >= 0 && e.days <= EXAM_SOON_DAYS)
  .sort((a, b) => a.days - b.days);

/** The % a follow-up starts from: a topic weak in exams is measured in papers only, the rest by the overall mastery. */
export const baselineOf = (topic) => (topic.kind === 'exam' ? topic.sources.paper.pct : topic.mastery);

const FOLLOW_UP_DAYS = 120;
const BETTER_BY = 15;
const STATUS_ORDER = ['weak', 'better', 'waiting', 'fixed'];

/**
 * Did the homework set from Weak points work? Lessons keep `homeworkFocus: [{ topicId, kind, before, setOn }]`. Only answers
 * given afterwards count: that homework itself, and anything dated after the day it was set (Exam Prep's running totals
 * have no dates, so they are left out). Latest homework per topic: [{ topicId, status, before, after, n, setOn, kind, note }].
 */
const followUpsOf = (sessions, byTopic, info, today) => {
  const latest = new Map();
  sessions.forEach((s) => (Array.isArray(s.homeworkFocus) ? s.homeworkFocus : []).forEach((f) => {
    if (!info.has(f?.topicId) || !f.setOn || ['excused', 'deleted'].includes(s.homeworkStatus)) return;
    const still = (s.learnedTopics || []).some((t) => t?.id === f.topicId) || lessonPapers(s).some((p) => p.topicId === f.topicId);
    if (!still || new Date(today) - new Date(f.setOn) > FOLLOW_UP_DAYS * DAY) return;
    if (!latest.has(f.topicId) || latest.get(f.topicId).f.setOn <= f.setOn) latest.set(f.topicId, { f, s });
  }));
  return [...latest.values()].map(({ f, s }) => {
    const rows = (byTopic.get(f.topicId) || []).filter((r) => !r.running && (f.kind !== 'exam' || r.source === 'paper') && (r.sessionId === s.id || r.date > f.setOn));
    const counted = rows.filter((r) => !r.skipped);
    const n = counted.reduce((a, r) => a + r.n, 0);
    const after = n ? round(counted.reduce((a, r) => a + r.n * pct(r.got, r.total), 0) / n) : null;
    const status = n < MIN_QUESTIONS ? 'waiting' : after >= WATCH_BELOW ? 'fixed' : after >= WEAK_BELOW || after - f.before >= BETTER_BY ? 'better' : 'weak';
    const note = status !== 'waiting' ? '' : rows.some((r) => r.skipped) ? 'The homework looks not done.'
      : n ? `${n} of ${MIN_QUESTIONS} ${f.kind === 'exam' ? 'exam ' : ''}questions so far.`
        : s.homeworkStatus === 'submitted' ? 'Handed in, not marked yet.'
          : s.homeworkStatus === 'checked' || s.isHomeworkCompleted === true ? 'Homework done, but no marks for this topic.' : 'Homework not handed in yet.';
    return { ...info.get(f.topicId), topicId: f.topicId, kind: f.kind, before: f.before, after, n, setOn: f.setOn, status, note };
  }).sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || b.setOn.localeCompare(a.setOn));
};

/**
 * @param sessions the student's lessons · papers { paperId: paper file } · practice daily_stats documents ·
 *        calculation calc_stats documents · examPrep users/{uid}/examPrep/state
 *        exams examsSoon(student): weak topics in their chapters come first in fixFirst
 * @returns {{ topics, followUps, fixFirst, calculation: { pct, n } | null, counts }}
 */
export const studentWeakness = ({ sessions = [], papers = {}, practice = [], calculation = [], examPrep = null, exams = [], today = new Date().toLocaleDateString('en-CA') }) => {
  const info = topicInfo();
  const past = (sessions || []).filter((s) => !s.date || s.date <= today);
  const byTopic = new Map();
  [...paperRows(past, papers), ...homeworkRows(past), ...statRows(practice), ...examPrepRows(examPrep)].forEach((row) => {
    if (!info.has(row.topicId)) return;
    if (!byTopic.has(row.topicId)) byTopic.set(row.topicId, []);
    byTopic.get(row.topicId).push(row);
  });
  const calc = (calculation || []).reduce((a, s) => ({ got: a.got + (Number(s.score) || 0), n: a.n + (Number(s.total) || 0) }), { got: 0, n: 0 });
  const calcPct = calc.n >= 20 ? round(pct(calc.got, calc.n)) : null;
  const topics = [...byTopic.entries()]
    .map(([id, rows]) => topicView(id, rows, info.get(id), today, calcPct !== null && calcPct < WATCH_BELOW ? calcPct : 0))
    .map((t) => ({ ...t, exam: exams.find((e) => e.chapters.some((id) => t.inChapters.includes(id))) || null }))
    .sort((a, b) => a.order - b.order);
  const followUps = followUpsOf(past.concat((sessions || []).filter((s) => s.date > today)), byTopic, info, today);
  const fixed = new Set(followUps.filter((f) => f.status === 'fixed').map((f) => f.topicId));
  const count = (level) => topics.filter((t) => t.level === level).length;
  return {
    topics,
    followUps,
    fixFirst: topics.filter((t) => t.level === 'weak' && !fixed.has(t.topicId)).sort((a, b) => Number(Boolean(b.exam)) - Number(Boolean(a.exam)) || b.priority - a.priority).slice(0, 3),
    calculation: calcPct === null ? null : { pct: calcPct, n: calc.n },
    counts: { weak: count('weak'), watch: count('watch'), good: count('good'), few: count('few') },
  };
};

/** Chapters in course order, each with its topics: [{ id, title, year, topics }]. */
export const weaknessByChapter = (topics) => {
  const map = new Map();
  topics.forEach((t) => {
    if (!map.has(t.chapterId)) map.set(t.chapterId, { id: t.chapterId, title: t.chapterTitle, year: t.year, topics: [] });
    map.get(t.chapterId).topics.push(t);
  });
  return [...map.values()];
};

const closed = (s) => ['submitted', 'checked', 'excused', 'deleted'].includes(s.homeworkStatus) || s.isHomeworkCompleted === true;
const LAST_LESSON_DAYS = 14;
const OPEN_HOMEWORK_DAYS = 56;      // the student's own homework list drops it after this (utils/homework)

/**
 * The lessons new homework can go on, best first: the latest lesson up to today while its homework is still open (so it is
 * due next time), then the next two lessons. [{ session, due }], due = the lesson after it, '' when none is booked.
 */
export const homeworkLessons = (sessions, today = new Date().toLocaleDateString('en-CA')) => {
  const list = lessonsOnly(sessions).filter((s) => s?.id && s.date && s.attendance !== 'cancelled')
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.startTime || '').localeCompare(String(b.startTime || '')));
  const oldest = new Date(new Date(`${today}T12:00:00`).getTime() - LAST_LESSON_DAYS * DAY).toLocaleDateString('en-CA');
  const last = list.filter((s) => s.date <= today).at(-1);
  return [...(last && last.date >= oldest && !closed(last) ? [last] : []), ...list.filter((s) => s.date > today).slice(0, 2)]
    .map((session) => ({ session, due: list.find((s) => s.date > session.date)?.date || '' }));
};

/** Topics with homework set and not handed in yet: topicId → date of the lesson it was set on. */
export const topicsSet = (sessions, today = new Date().toLocaleDateString('en-CA')) => {
  const oldest = new Date(new Date(`${today}T12:00:00`).getTime() - OPEN_HOMEWORK_DAYS * DAY).toLocaleDateString('en-CA');
  const out = new Map();
  (sessions || []).filter((s) => s.date >= oldest && String(s.homework || '').trim() && !closed(s)).forEach((s) => {
    [...(s.learnedTopics || []).map((t) => t?.id), ...lessonPapers(s).filter((p) => p.only && !s.paperMarks?.[p.id]).map((p) => p.topicId)].filter(Boolean)
      .forEach((id) => { if (!out.has(id) || out.get(id) < s.date) out.set(id, s.date); });
  });
  return out;
};
