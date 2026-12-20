import { useEffect, useMemo, useState } from 'react';
import { getPastPapers } from '../../services/contentLoader';
import { paperTitle, papersByGrade, searchPapers } from '../../utils/pastPapers';

// Past papers for "Assign homework": school years first, one year's papers once it is opened, and a search across all
// years. The list is a static file built from the question bank, so opening it reads nothing from Firestore.

const MAX_RESULTS = 60;
const shortDate = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

function PaperRow({ paper, on, given, showGrade, onToggle }) {
  return (
    <button type="button" className={`cls-pp-row${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onToggle(paper)}>
      <span className="cls-pp-check" aria-hidden="true">{on ? '✓' : ''}</span>
      <span className="cls-pp-name">
        {paper.school} <b>{[paper.year, paper.exam].filter(Boolean).join(' ')}</b>
        <small>{[showGrade && `Year ${paper.grade}`, paper.course, `${paper.count} questions in the bank`].filter(Boolean).join(' · ')}</small>
      </span>
      {given && <span className="cls-pp-given">Set {shortDate(given)}</span>}
    </button>
  );
}

export default function PastPaperPicker({ selected, onToggle, given = {}, studentYears = [] }) {
  const [papers, setPapers] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [grade, setGrade] = useState(null);
  const [course, setCourse] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    getPastPapers().then((list) => { if (!cancelled) { setPapers(list); setFailed(false); } }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [attempt]);

  const groups = useMemo(() => papersByGrade(papers || []), [papers]);
  const searching = query.trim().length > 0;
  const inGrade = useMemo(() => groups.find((g) => g.grade === grade)?.papers || [], [groups, grade]);
  const courses = useMemo(() => [...new Set(inGrade.map((p) => p.course).filter(Boolean))].sort(), [inGrade]);
  const found = useMemo(() => (searching ? searchPapers(papers || [], query) : inGrade.filter((p) => !course || p.course === course)), [searching, papers, query, inGrade, course]);
  const shown = searching ? found.slice(0, MAX_RESULTS) : found;
  const picked = new Set(selected.map((p) => p.id));

  return (
    <div className="cls-pp">
      {selected.length > 0 && (
        <div className="cls-pp-picked">
          {selected.map((p) => (
            <button key={p.id} type="button" onClick={() => onToggle(p)} aria-label={`Remove ${p.title}`}>{p.title}<span aria-hidden="true">×</span></button>
          ))}
        </div>
      )}
      <input className="cls-pp-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Search school, year or exam" aria-label="Search past papers" />

      {failed && <p className="cls-flag" role="alert">Could not load the papers. <button type="button" className="cls-link" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>}
      {!papers && !failed && <p className="cls-muted">Loading papers…</p>}

      {papers && !searching && grade === null && (
        <div className="cls-pp-years">
          {groups.map((g) => (
            <button key={g.grade} type="button" className={studentYears.includes(g.grade) ? 'is-theirs' : ''} onClick={() => { setGrade(g.grade); setCourse(''); }}>
              <b>Year {g.grade}</b><small>{g.papers.length} papers</small>
            </button>
          ))}
        </div>
      )}

      {papers && !searching && grade !== null && (
        <div className="cls-pp-head">
          <button type="button" className="cls-link" onClick={() => setGrade(null)}>‹ All years</button>
          <b>Year {grade}</b>
          {courses.length > 1 && (
            <span className="cls-pp-courses" role="group" aria-label="Course">
              {['', ...courses].map((c) => <button key={c || 'all'} type="button" aria-pressed={course === c} onClick={() => setCourse(c)}>{c || 'All'}</button>)}
            </span>
          )}
        </div>
      )}

      {papers && (searching || grade !== null) && (
        <div className="cls-pp-list">
          {shown.map((p) => (
            <PaperRow key={p.id} paper={p} on={picked.has(p.id)} given={given[p.id]} showGrade={searching} onToggle={(x) => onToggle({ id: x.id, title: paperTitle(x) })} />
          ))}
          {shown.length === 0 && <p className="cls-muted">No paper matches “{query.trim()}”.</p>}
          {found.length > shown.length && <p className="cls-muted">{found.length - shown.length} more. Type another word to narrow it down.</p>}
        </div>
      )}
    </div>
  );
}
