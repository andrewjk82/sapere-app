/**
 * Past papers set as homework. A lesson (sessions/{id}) keeps `homeworkPapers: [{ id, title }]`, and each paper is also
 * one line of the `homework` text, which is what emails, reports and the lesson cards show. The text is the authority:
 * when the homework is edited or deleted somewhere else (Schedule), a paper whose line is gone is no longer set.
 */
export const paperTitle = (paper) => [paper?.title, paper?.course].filter(Boolean).join(' · ');
export const paperLine = (paper) => `Past paper: ${paper.title}`;

/** The papers still set in this lesson: [{ id, title }]. */
export const lessonPapers = (session) => {
  const lines = new Set(String(session?.homework || '').split('\n').map((l) => l.trim()));
  return (Array.isArray(session?.homeworkPapers) ? session.homeworkPapers : []).filter((p) => p?.id && p.title && lines.has(paperLine(p)));
};

/**
 * A homework paper can be only some of its questions: `only` lists their ids (and `topicId` what they are on). Its title
 * names them, so the homework text does too. Everything that marks or counts the paper then sees just those questions.
 */
export const paperPart = (paper, qs, topicId) => ({ id: paper.id, title: `${paperTitle(paper)} · Q${qs.map((q) => q[1]).join(', Q')} only`, only: qs.map((q) => q[0]), topicId });
export const limitPaper = (data, paper) => {
  if (!data || !Array.isArray(paper?.only)) return data;
  const want = new Set(paper.only);
  const qs = data.qs.filter(([id]) => want.has(id));
  return { ...data, title: paper.title, qs, ...(data.total ? { total: qs.reduce((n, q) => n + (q[4] || 0), 0) } : {}) };
};

/** Extra note without the papers' own lines, and back again. */
export const withoutPaperLines = (text, papers) => {
  const lines = new Set(papers.map(paperLine));
  return String(text || '').split('\n').filter((l) => !lines.has(l.trim())).join('\n');
};
export const withPaperLines = (text, papers) => [...papers.map(paperLine), String(text || '').trim()].filter(Boolean).join('\n');

/** paperId → latest lesson date it was set on, for the given lessons. */
export const papersGiven = (sessions, { excludeIds = [] } = {}) => {
  const out = {};
  (sessions || []).forEach((s) => {
    if (excludeIds.includes(s.id)) return;
    lessonPapers(s).filter((p) => !p.only).forEach((p) => { if (!out[p.id] || out[p.id] < (s.date || '')) out[p.id] = s.date || ''; });
  });
  return out;
};

const norm = (v) => String(v || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// What teachers type instead of the full name.
const SHORT = [['extension 1', 'ext1 ext 1 3u 3 unit'], ['extension 2', 'ext2 ext 2 4u 4 unit'], ['advanced', 'adv 2u 2 unit'], ['north sydney boys', 'nsb nsbhs'], ['north sydney girls', 'nsg nsghs'],
  ['willoughby girls', 'wghs'], ['killara', 'khs'], ['james ruse', 'jr jrahs'], ['sydney grammar', 'sgs'], ['sydney boys', 'sbhs'], ['sydney girls', 'sghs'], ['hornsby girls', 'hghs'], ['baulkham hills', 'bhhs']];
const haystack = (p) => {
  const base = norm(`year ${p.grade} y${p.grade} ${p.title} ${p.course || ''}`);
  return `${base} ${SHORT.filter(([long]) => base.includes(long)).map(([, s]) => s).join(' ')}`.split(' ');
};

/** Every typed word must start a word of the paper's year, school, date, exam or course. */
export const searchPapers = (papers, query) => {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return papers;
  return papers.filter((p) => { const hay = haystack(p); return words.every((w) => hay.some((h) => h.startsWith(w))); });
};

/** [{ grade, papers }] in school-year order. */
export const papersByGrade = (papers) => {
  const map = new Map();
  papers.forEach((p) => { if (!map.has(p.grade)) map.set(p.grade, []); map.get(p.grade).push(p); });
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([grade, list]) => ({ grade, papers: list }));
};

/**
 * Marking. The session keeps `paperMarks: { [paperId]: { marks: { [questionId]: 'x' | 'h' }, right, count, score?, total?, markedAt, reviewed? } }`:
 * only wrong (x) and half-right (h) questions are stored, everything else in the paper was right. `right / count` covers
 * the questions in the bank; `score / total` is the mark written on the paper, when the teacher enters one; `reviewed`
 * lists the wrong questions already gone through together.
 */
export const nextMark = (mark) => ({ '': 'x', x: 'h', h: '' }[mark || '']);

/**
 * Papers whose printed marks are known (`data.total`; each question's marks are its fifth value) store the marks the
 * student got for a question instead: 0, 1, … below full. Tapping goes full → 0 → 1 → … → full. The score is then the
 * paper's own, added up from the questions. A row whose id starts with '~' is on the paper but not in the bank.
 */
export const gotMarks = (mark, max) => (mark === undefined || mark === '' || mark === null ? max : mark === 'x' ? 0 : mark === 'h' ? max / 2 : Math.min(Number(mark), max));
export const nextGot = (mark, max) => {
  const got = gotMarks(mark, max);
  if (got >= max) return 0;
  const up = Math.floor(got) + 1;
  return up >= max ? '' : up;
};
export const inBank = (id) => !String(id).startsWith('~');
const lostOf = (mark, max) => (max ? max - gotMarks(mark, max) : mark === 'x' ? 1 : mark === 'h' ? 0.5 : 0);

export const buildPaperResult = (qs, marks, { score = '', total = '', paperTotal = 0, markedAt, reviewed = [] }) => {
  if (paperTotal) {
    const wrong = qs.filter(([id, , , , max]) => lostOf(marks[id], max) > 0);
    const keep = Object.fromEntries(wrong.map(([id, , , , max]) => [id, gotMarks(marks[id], max)]));
    const still = reviewed.filter((id) => id in keep);
    const lostMarks = wrong.reduce((n, [id, , , , max]) => n + lostOf(marks[id], max), 0);
    return { marks: keep, right: qs.length - wrong.length, count: qs.length, score: paperTotal - lostMarks, total: paperTotal, ...(still.length ? { reviewed: still } : {}), markedAt };
  }
  const kept = Object.fromEntries(qs.map(([id]) => [id, marks[id]]).filter(([, m]) => m === 'x' || m === 'h'));
  const lost = Object.values(kept).reduce((n, m) => n + (m === 'x' ? 1 : 0.5), 0);
  const stillReviewed = reviewed.filter((id) => kept[id]);
  const hasScore = String(score).trim() !== '' && Number(total) > 0;
  return { marks: kept, right: qs.length - lost, count: qs.length, ...(hasScore ? { score: Number(score), total: Number(total) } : {}), ...(stillReviewed.length ? { reviewed: stillReviewed } : {}), markedAt };
};

/** '' when the typed paper mark is fine (or left empty), otherwise what is wrong with it. */
export const paperScoreProblem = (score, total) => {
  const [s, t] = [String(score).trim(), String(total).trim()];
  if (!s && !t) return '';
  if (!s || !t) return 'Fill in both numbers, or leave both empty.';
  if (!(Number(t) > 0) || !(Number(s) >= 0) || Number(s) > Number(t)) return 'The mark must be between 0 and the total.';
  return '';
};

export const resultText = (r) => (r?.total > 0 ? `${r.score}/${r.total}` : r ? `${r.right}/${r.count}` : '');

/** True once every paper is marked and the lesson's homework has nothing else in it (topics, extra note). */
export const papersFinishHomework = (session, paperMarks) => {
  const papers = lessonPapers(session);
  return papers.length > 0 && papers.every((p) => paperMarks?.[p.id]) && !withoutPaperLines(session.homework, papers).trim();
};

/** Papers set in these lessons, unmarked first, then newest first: [{ session, paper, result }]. */
export const paperAssignments = (sessions) => (sessions || [])
  .filter((s) => s.homeworkStatus !== 'excused' && s.homeworkStatus !== 'deleted')
  .flatMap((session) => lessonPapers(session).map((paper) => ({ session, paper, result: session.paperMarks?.[paper.id] || null })))
  .sort((a, b) => Number(Boolean(a.result)) - Number(Boolean(b.result)) || (b.session.date || '').localeCompare(a.session.date || ''));

/** Wrong questions not gone through yet, per paper, newest first: [{ paper, date, count, who: { [questionId]: [{ id: sessionId, name }] } }]. */
export const papersToReview = (sessions) => {
  const by = new Map();
  paperAssignments(sessions).forEach(({ session, paper, result }) => {
    const done = new Set(result?.reviewed || []);
    Object.keys(result?.marks || {}).filter((id) => inBank(id) && !done.has(id)).forEach((id) => {
      const entry = by.get(paper.id) || { paper, date: '', count: 0, who: {} };
      if (!entry.who[id]) { entry.who[id] = []; entry.count += 1; }
      entry.who[id].push({ id: session.id, name: session.studentName || 'student' });
      if ((session.date || '') > entry.date) entry.date = session.date;
      by.set(paper.id, entry);
    });
  });
  return [...by.values()].sort((a, b) => b.date.localeCompare(a.date));
};

/** The same as review-page items in the paper's own order: "Q11a · Section 2". Questions no longer in the paper go last. */
export const reviewItems = (entry, data) => {
  const known = (data?.qs || []).filter(([id]) => entry.who[id]);
  const rest = Object.keys(entry.who).filter((id) => !known.some((q) => q[0] === id));
  return [
    ...known.map(([id, label, token]) => ({ id, title: [`Q${label}`, token && sectionName(token)].filter(Boolean).join(' · '), when: entry.paper.title, who: entry.who[id] })),
    ...rest.map((id) => ({ id, title: 'Question', when: entry.paper.title, who: entry.who[id] })),
  ];
};

/** Lost marks per topic, most first: [{ id, title, lost, count }]; counted in questions when the printed marks are not known. */
export const weakTopics = (paper, marks) => {
  const by = new Map();
  paper.qs.forEach(([id, , , topicId, max]) => {
    if (!topicId) return;
    const t = by.get(topicId) || { id: topicId, title: paper.topics?.[topicId] || topicId, lost: 0, count: 0 };
    t.count += max || 1;
    t.lost += lostOf(marks[id], max);
    by.set(topicId, t);
  });
  return [...by.values()].filter((t) => t.lost > 0).sort((a, b) => b.lost - a.lost || b.lost / b.count - a.lost / a.count);
};

const NAMED = { nc: 'Non-calculator', alg: 'Algebra', meas: 'Measurement', geo: 'Geometry', int: 'Integers', par: 'Parabolas', wm: 'Working mathematically' };
/** Section token from the question id → heading: 's1' → Section 1, 'pb' → Part B, 's2-p4' → Section 2 · Part 4. */
export const sectionName = (token) => String(token || '').split('-').filter(Boolean).map((t) => {
  const m = t.match(/^([sp])(\d|[a-z]$)(.*)$/);
  if (NAMED[t]) return NAMED[t];
  return m ? `${m[1] === 's' ? 'Section' : 'Part'} ${(m[2] + m[3]).toUpperCase()}` : `Section ${t.toUpperCase()}`;
}).join(' · ');
