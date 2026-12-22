import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { isAssignedOverAWeekAgo } from '../../utils/homework';

const topicsOf = (a) => (a.learnedTopics || []).map((t) => t?.label || t?.title || t?.id).filter(Boolean).join(', ') || a.homework;
const day = (key) => {
  const d = key ? new Date(`${key}T00:00:00`) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '';
};

// Opened from the teacher Dashboard's "Homework assigned" button: everything set and not checked yet, one block per student.
export default function HomeworkAssignedPage({ assigned, failed, closingId, onClose, onBack }) {
  const [student, setStudent] = useState('');
  const topRef = useRef(null);
  useEffect(() => { topRef.current?.scrollIntoView({ block: 'start' }); }, []);

  const groups = useMemo(() => {
    const map = new Map();
    (assigned || []).forEach((a) => {
      const key = a.studentId || a.studentName || 'Student';
      if (!map.has(key)) map.set(key, { key, name: a.studentName || 'Student', list: [] });
      map.get(key).list.push(a);
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [assigned]);
  // A student whose last homework was just closed has no chip any more: fall back to everyone.
  const current = groups.some((g) => g.key === student) ? student : '';
  const shown = current ? groups.filter((g) => g.key === current) : groups;

  return (
    <div className="tdash tdash--page" ref={topRef}>
      <header className="tdash-top">
        <button type="button" className="tdash-btn" onClick={onBack}><ArrowLeft size={18} /> Dashboard</button>
        <h2>Homework assigned <em>{assigned?.length ?? ''}</em></h2>
      </header>

      {groups.length > 1 && (
        <div className="tdash-chips" role="group" aria-label="Student">
          <button type="button" aria-pressed={!current} onClick={() => setStudent('')}>Everyone</button>
          {groups.map((g) => (
            <button key={g.key} type="button" aria-pressed={current === g.key} onClick={() => setStudent(g.key)}>{g.name} <b>{g.list.length}</b></button>
          ))}
        </div>
      )}

      {assigned === null && <p className="tdash-empty">Loading homework…</p>}
      {failed && <p className="tdash-empty" role="alert">Couldn’t load the homework. Refresh the page to try again.</p>}
      {assigned?.length === 0 && !failed && <p className="tdash-empty">No homework is waiting.</p>}

      <div className="tdash-groups">
        {shown.map((g) => (
          <section key={g.key} className="tdash-card">
            <h3>{g.name} <em>{g.list.length}</em></h3>
            {g.list.map((a) => (
              <div key={a.id} className="tdash-hw">
                <div className="tdash-hw__what">
                  <b>{topicsOf(a)}</b>
                  <small className={isAssignedOverAWeekAgo(a.date) ? 'is-late' : ''}>
                    Assigned {day(a.date) || 'on an unknown date'}, {a.homeworkDueDate ? `due ${day(a.homeworkDueDate)}` : 'no due date'}
                  </small>
                </div>
                {a.displayHomeworkStatus === 'Awaiting' ? (
                  <div className="tdash-hw__acts">
                    <button type="button" className="tdash-btn" disabled={closingId === a.id} onClick={() => onClose(a, 'excuse')}>Excuse</button>
                    <button type="button" className="tdash-btn is-danger" disabled={closingId === a.id} onClick={() => onClose(a, 'delete')}>Delete</button>
                  </div>
                ) : <span className="tdash-tag">{a.displayHomeworkStatus}</span>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
