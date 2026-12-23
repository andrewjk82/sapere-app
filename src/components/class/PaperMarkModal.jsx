import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { lessonChanged } from '../../utils/lessonChanged';
import { db } from '../../firebase/config';
import { getPastPaper } from '../../services/contentLoader';
import { buildPaperResult, gotMarks, inBank, limitPaper, nextGot, nextMark, paperScoreProblem, papersFinishHomework, sectionName, weakTopics } from '../../utils/pastPapers';
import { useToast } from '../../context/ToastContext';

// Marks one student's past paper: every question starts as right, tap a number for wrong, again for half, again for right.
// When the paper's printed marks are known, tapping gives 0, 1, 2 … marks and the paper's score adds up by itself.
const WORD = { '': 'right', x: 'wrong', h: 'half right' };

export default function PaperMarkModal({ session, paper, result, onSaved, onClose }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [marks, setMarks] = useState(() => ({ ...(result?.marks || {}) }));
  const [score, setScore] = useState(result?.total > 0 ? String(result.score) : '');
  const [total, setTotal] = useState(result?.total > 0 ? String(result.total) : '');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPastPaper(paper.id)
      .then((p) => { if (!cancelled) { setData(limitPaper(p, paper)); setProblem(p ? '' : 'This paper is no longer in the list.'); } })
      .catch(() => { if (!cancelled) setProblem('Could not load the paper.'); });
    return () => { cancelled = true; };
  }, [paper, attempt]);

  const sections = useMemo(() => {
    const map = new Map();
    (data?.qs || []).forEach((q) => { if (!map.has(q[2])) map.set(q[2], []); map.get(q[2]).push(q); });
    return [...map.entries()];
  }, [data]);
  const paperTotal = data?.total || 0;
  const summary = data && buildPaperResult(data.qs, marks, { paperTotal });
  const topics = data ? weakTopics(data, marks) : [];
  const scoreProblem = paperTotal ? '' : paperScoreProblem(score, total);

  const tap = (id, max) => { setDirty(true); setMarks((cur) => ({ ...cur, [id]: max ? nextGot(cur[id], max) : nextMark(cur[id]) })); };
  const close = () => { if (!dirty || window.confirm('Close without saving the marks?')) onClose(); };

  const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const paperMarks = { ...(session.paperMarks || {}), [paper.id]: buildPaperResult(data.qs, marks, { score, total, paperTotal, markedAt: now, reviewed: result?.reviewed }) };
    const finish = !session.isHomeworkCompleted && papersFinishHomework(session, paperMarks) ? { isHomeworkCompleted: true, homeworkCompletedAt: now } : {};
    try {
      await updateDoc(doc(db, 'sessions', session.id), { [`paperMarks.${paper.id}`]: paperMarks[paper.id], ...finish, ...lessonChanged() });
      onSaved({ paperMarks, ...finish });
      showToast('Marks saved.', 'success');
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Could not save. Try again.', 'error');
      setSaving(false);
    }
  };

  return createPortal(
    <div className="cls-modal-back">
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label="Mark past paper">
        <div className="cls-modal-head">
          <h3>{paper.title}</h3>
          <button type="button" className="cls-x" aria-label="Close" onClick={close}>×</button>
        </div>
        <p className="cls-muted cls-modal-for">{[session.studentName, session.date].filter(Boolean).join(' · ')}</p>
        {problem && <p className="cls-flag" role="alert">{problem} <button type="button" className="cls-link" onClick={() => { setProblem(''); setAttempt((n) => n + 1); }}>Try again</button></p>}
        {!data && !problem && <p className="cls-muted">Loading…</p>}
        {data && (
          <>
            <p className="cls-pm-help">{paperTotal
              ? 'Every question starts with full marks. Tap for 0, tap again to add a mark.'
              : 'Tap once for wrong ✗, twice for half ½. The rest count as right.'}</p>
            {sections.map(([token, qs]) => (
              <div key={token || 'main'}>
                {token && <p className="cls-modal-label">{sectionName(token)}</p>}
                <div className="cls-pm-grid">
                  {qs.map(([id, label, , topicId, max]) => max ? (
                    <button key={id} type="button" className={`cls-pm-q cls-pm-q--marks${gotMarks(marks[id], max) >= max ? '' : gotMarks(marks[id], max) > 0 ? ' is-h' : ' is-x'}`}
                      title={inBank(id) ? data.topics[topicId] : 'Not in the question bank'} aria-label={`Question ${label}, ${gotMarks(marks[id], max)} of ${max} marks`} onClick={() => tap(id, max)}>
                      {label}<small>{gotMarks(marks[id], max)}/{max}</small>
                    </button>
                  ) : (
                    <button key={id} type="button" className={`cls-pm-q${marks[id] ? ` is-${marks[id]}` : ''}`} title={data.topics[topicId]}
                      aria-label={`Question ${label}, ${WORD[marks[id] || '']}`} onClick={() => tap(id)}>
                      {label}{marks[id] && <i aria-hidden="true">{marks[id] === 'x' ? '✗' : '½'}</i>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {topics.length > 0 && (
              <>
                <p className="cls-modal-label">{paperTotal ? 'Marks lost by topic' : 'Wrong by topic'}</p>
                <ul className="cls-pm-topics">
                  {topics.map((t) => <li key={t.id}><span>{t.title}</span><b>{t.lost} of {t.count}</b></li>)}
                </ul>
              </>
            )}
            {!paperTotal && <p className="cls-modal-label">Mark on the paper (optional)</p>}
            {!paperTotal && <div className="cls-pm-score">
              <input type="number" inputMode="decimal" min="0" step="0.5" value={score} aria-label="Mark" onChange={(e) => { setScore(e.target.value); setDirty(true); }} />
              <span>out of</span>
              <input type="number" inputMode="decimal" min="0" value={total} aria-label="Total marks" onChange={(e) => { setTotal(e.target.value); setDirty(true); }} />
              {scoreProblem && <small role="alert">{scoreProblem}</small>}
            </div>}
            <div className="cls-pm-foot">
              <span aria-live="polite">{paperTotal
                ? <><b>{summary.score}</b> / {paperTotal} marks ({Math.round((summary.score / paperTotal) * 100)}%)</>
                : <><b>{summary.right}</b> / {summary.count} questions right</>}</span>
              <button type="button" className="cls-link" onClick={close}>Cancel</button>
              <button type="button" className="cls-save" disabled={saving || Boolean(scoreProblem)} onClick={save}>{saving ? 'Saving…' : 'Save marks'}</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
