import { useMemo, useState } from 'react';
import { paperAssignments, resultText } from '../../utils/pastPapers';
import PaperMarkModal from './PaperMarkModal';

// Past papers set in these lessons: what is still to mark first, then what has been marked (open it again to correct it).
const SHOWN = 5;
const shortDate = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '');

export default function PaperMarkList({ sessions, patchSessions, showWho = false }) {
  const [all, setAll] = useState(false);
  const [marking, setMarking] = useState(null);
  const list = useMemo(() => paperAssignments(sessions), [sessions]);
  if (!list.length && !marking) return null;
  return (
    <>
      <p className="cls-modal-label">Past papers</p>
      <ul className="cls-hw cls-pm-list">
        {(all ? list : list.slice(0, SHOWN)).map((item) => (
          <li key={`${item.session.id}:${item.paper.id}`}>
            <span className={`cls-hw-state${item.result ? ' is-in' : ''}`}>{item.result ? resultText(item.result) : 'To mark'}</span>
            <span className="cls-hw-text">{showWho && item.session.studentName ? `${item.session.studentName}: ` : ''}{item.paper.title}</span>
            <span className="cls-muted">{shortDate(item.session.date)}</span>
            <button type="button" className="cls-link" onClick={() => setMarking(item)}>{item.result ? 'Open' : 'Mark'}</button>
          </li>
        ))}
      </ul>
      {!all && list.length > SHOWN && <button type="button" className="cls-link" onClick={() => setAll(true)}>Show all {list.length}</button>}
      {marking && (
        <PaperMarkModal
          {...marking}
          onSaved={(fields) => patchSessions((cur) => cur.map((s) => (s.id === marking.session.id ? { ...s, ...fields } : s)))}
          onClose={() => setMarking(null)}
        />
      )}
    </>
  );
}
