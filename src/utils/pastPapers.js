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
    lessonPapers(s).forEach((p) => { if (!out[p.id] || out[p.id] < (s.date || '')) out[p.id] = s.date || ''; });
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
