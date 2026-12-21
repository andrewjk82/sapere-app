import { useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteField, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';

// Test scores of one student (problem-solving group). The teacher only ADDS scores here; the student sees their own
// scores and graph on their Dashboard. Stored as the map `testScores` on users/{studentId}, so adding or deleting one
// entry never overwrites the others and the student reads it with the profile they already have.
// (Older scores lived in class_notes/scores_{id}; they were copied across once.)

const newId = () => `t${Date.now()}`;
const todayKey = () => new Date().toLocaleDateString('en-CA');
const day = (k) => new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const percent = (e) => Math.round((e.score / e.total) * 100);

function ScoreModal({ student, onClose }) {
  const [form, setForm] = useState({ title: '', score: '', total: '100', date: todayKey() });
  const [error, setError] = useState('');
  const [added, setAdded] = useState([]);   // only what was added in this window, so a slip can be undone
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const userRef = doc(db, 'users', student.id);

  // Not awaited before clearing the form: the write is queued if offline.
  const add = (e) => {
    e.preventDefault();
    const title = form.title.trim(); const score = Number(form.score); const total = Number(form.total);
    if (!title || form.score === '' || !form.date || !(total > 0) || !(score >= 0) || score > total) {
      setError('Enter a title, a date and a score between 0 and the total.');
      return;
    }
    setError('');
    const entry = { id: newId(), title, score, total, date: form.date };
    setDoc(userRef, { testScores: { [entry.id]: { title, score, total, date: form.date } }, testScoresUpdatedAt: serverTimestamp() }, { merge: true })
      .catch((err) => { console.error(err); setError('Could not save. Try again.'); });
    setAdded((list) => [...list, entry]);
    setForm((f) => ({ ...f, title: '', score: '' }));
  };
  const undo = (entry) => {
    updateDoc(userRef, { [`testScores.${entry.id}`]: deleteField() })
      .then(() => setAdded((list) => list.filter((x) => x.id !== entry.id)))
      .catch((err) => { console.error(err); setError('Could not remove it. Try again.'); });
  };

  return createPortal(
    <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label={`Add a test score for ${student.name}`}>
        <div className="cls-modal-head">
          <h3>{student.name} · Add score</h3>
          <button type="button" className="cls-x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <form className="cls-score-form" onSubmit={add}>
          <input className="cls-score-title" value={form.title} onChange={set('title')} placeholder="Test title" aria-label="Test title" />
          <input type="number" inputMode="decimal" step="any" min="0" value={form.score} onChange={set('score')} placeholder="Score" aria-label="Score" />
          <span className="cls-muted">/</span>
          <input type="number" inputMode="decimal" step="any" min="1" value={form.total} onChange={set('total')} aria-label="Total marks" />
          <input type="date" value={form.date} onChange={set('date')} aria-label="Test date" />
          <button type="submit" className="cls-save">Add</button>
        </form>
        {error && <p className="cls-flag" role="alert">{error}</p>}
        {added.length > 0 && (
          <ul className="cls-score-list">
            {[...added].reverse().map((e) => (
              <li key={e.id}>
                <span className="cls-muted">{day(e.date)} {e.date.slice(0, 4)}</span>
                <span>{e.title}</span>
                <strong>Saved · {e.score}/{e.total} · {percent(e)}%</strong>
                <button type="button" className="cls-x" aria-label={`Undo ${e.title}`} onClick={() => undo(e)}>×</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}

// One student's column on the problem-solving group screen: name, then whatever the page adds, then "Add score".
export default function StudentColumn({ student, color, detail, onOpenProfile, children }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="cls-col" style={{ borderTopColor: color }} aria-label={student.name}>
      <header className="cls-col-head">
        <button type="button" className="cls-col-name" onClick={onOpenProfile}>{student.name}</button>
        <span className="cls-muted">{detail}</span>
      </header>
      {children}
      <button type="button" className="cls-col-add" onClick={() => setOpen(true)}>+ Add score</button>
      {open && <ScoreModal student={student} onClose={() => setOpen(false)} />}
    </section>
  );
}
