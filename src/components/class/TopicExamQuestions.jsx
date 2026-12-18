import { useEffect, useMemo, useState } from 'react';
import { getPapersOnTopic, getPastPaper } from '../../services/contentLoader';
import { lessonPapers, paperPart, paperTitle } from '../../utils/pastPapers';

// "Exam questions on this topic" in Assign homework: for each past paper that has some, just those questions, so a weak
// topic can be practised without setting the whole paper. Static files only, nothing read from Firestore.
const PAPERS = 6;

export default function TopicExamQuestions({ topic, selected, onToggle, sessions, currentId }) {
  const [found, setFound] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Questions the student has already had in another lesson, and papers set whole.
  const had = useMemo(() => {
    const papers = new Set(); const questions = new Set();
    (sessions || []).filter((s) => s.id !== currentId).forEach((s) => lessonPapers(s).forEach((p) => (p.only ? p.only.forEach((id) => questions.add(id)) : papers.add(p.id))));
    return { papers, questions, key: [...papers, ...questions].sort().join('|') };
  }, [sessions, currentId]);

  useEffect(() => {
    let cancelled = false;
    getPapersOnTopic(topic.id)
      .then((list) => Promise.all(list.filter(([id]) => !had.papers.has(id)).slice(0, PAPERS * 2).map(([id]) => getPastPaper(id))))
      .then((papers) => {
        if (cancelled) return;
        setFound(papers.filter(Boolean)
          .map((paper) => ({ paper, qs: paper.qs.filter(([id, , , t]) => t === topic.id && !had.questions.has(id)) }))
          .filter((x) => x.qs.length > 0)
          .slice(0, PAPERS));
        setFailed(false);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- had.key stands for had
  }, [topic.id, had.key, attempt]);

  const name = topic.code ? `${topic.code} ${topic.title}` : topic.title;
  return (
    <div className="cls-tq">
      <p className="cls-modal-label">Exam questions on {name}</p>
      {failed && <p className="cls-flag" role="alert">Could not load the questions. <button type="button" className="cls-link" onClick={() => setAttempt((n) => n + 1)}>Try again</button></p>}
      {!found && !failed && <p className="cls-muted">Loading…</p>}
      {found?.length === 0 && <p className="cls-muted">No past paper has a new question on this topic. Choose a whole paper below.</p>}
      {found?.map(({ paper, qs }) => {
        const marks = paper.total ? qs.reduce((n, q) => n + (q[4] || 0), 0) : 0;
        const on = selected.some((p) => p.id === paper.id);
        return (
          <button key={paper.id} type="button" className={`cls-pp-row${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onToggle(paperPart(paper, qs, topic.id))}>
            <span className="cls-pp-check" aria-hidden="true">{on ? '✓' : ''}</span>
            <span className="cls-pp-name"><b>{paperTitle(paper)}</b><small>Q{qs.map((q) => q[1]).join(', Q')}{marks ? ` · ${marks} marks` : ''}</small></span>
          </button>
        );
      })}
      <p className="cls-modal-label">Or a whole paper</p>
    </div>
  );
}
