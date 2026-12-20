import { useState } from 'react';
import { createPortal } from 'react-dom';
import useLiveDoc from '../../hooks/useLiveDoc';
import { weeksForTeacher } from '../../utils/specialWeekly';
import { pct, buildAlerts } from '../../utils/specialProgress';
import { HUB_PAGES } from '../../utils/examHub';
import SpecialProgressPanel from '../studentDetail/SpecialProgressPanel';
import MistakeReview from '../studentDetail/MistakeReview';

const examLabel = (id) => HUB_PAGES[id]?.label || id;
const weekLabel = (id) => new Date(`${id}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

/**
 * OC / Selective / Scholarship results on the Class page, only for students with Special tests switched on (or with
 * stored results). Tap for the same report as the Special tests tab of the student page. The roster can be hours old,
 * so a registered student's own document is followed while the card is on screen (one read per student).
 * `compact`: one line for a group student's card; otherwise a full card.
 */
export default function SpecialTests({ student, name, compact = false }) {
  const shown = Boolean(student?.id) && (student.scholarshipEnabled === true || Object.keys(student.specialWeekly || {}).length > 0);
  const [open, setOpen] = useState(false);
  const live = useLiveDoc(['users', student?.id || 'none'], { enabled: shown && student.source !== 'manual' });
  if (!shown) return null;

  const current = live.data ? { ...student, specialWeekly: live.data.specialWeekly } : student;
  const weeks = weeksForTeacher(current.specialWeekly);
  const latest = weeks[0];
  const score = latest ? pct(latest.marks, latest.total) : null;
  const change = weeks[1] ? score - pct(weeks[1].marks, weeks[1].total) : null;
  const changeText = change === null ? '' : change === 0 ? 'same as the week before' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)} points`;
  const exams = latest ? Object.entries(latest.exams).map(([id, e]) => `${examLabel(id)} ${pct(e.marks, e.total)}%`) : [];
  const alerts = latest ? buildAlerts(weeks, { examLabel }) : [];
  const tests = latest ? `${latest.tests} ${latest.tests === 1 ? 'test' : 'tests'}` : '';

  const modal = open && createPortal(
    <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label={`Special tests of ${name}`}>
        <div className="cls-modal-head">
          <h3>{name} · Special tests</h3>
          <MistakeReview student={current} />
          <button type="button" className="cls-x" aria-label="Close" onClick={() => setOpen(false)}>×</button>
        </div>
        <SpecialProgressPanel student={current} />
      </div>
    </div>,
    document.body,
  );

  if (compact) {
    return (
      <>
        <div className="cls-col-line">
          <span className="cls-muted">Special tests</span>
          <button type="button" className="cls-link" onClick={() => setOpen(true)} aria-label={`Special tests of ${name}`}>
            {latest ? `${score}% · ${tests} · ${weekLabel(latest.weekId)} ›` : 'No results yet ›'}
          </button>
        </div>
        {modal}
      </>
    );
  }

  return (
    <>
      <article
        className="cls-card cls-card--link cls-special"
        role="button"
        tabIndex={0}
        aria-label={`Special tests of ${name}`}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true); } }}
      >
        <h3>Special tests<small>Details ›</small></h3>
        {!latest ? <p className="cls-muted">No results yet.</p> : (
          <>
            <p className="cls-big">{score}% <span className="cls-muted">week of {weekLabel(latest.weekId)} · {tests}{changeText ? ` · ${changeText}` : ''}</span></p>
            <p className="cls-muted">{exams.join(' · ')}</p>
            {alerts.slice(0, 2).map((a) => <p key={a.text} className={a.tone === 'red' ? 'cls-flag' : 'cls-muted'}>{a.text}</p>)}
          </>
        )}
      </article>
      {modal}
    </>
  );
}
