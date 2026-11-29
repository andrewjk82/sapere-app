import { useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteField, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import useLiveDoc from '../../hooks/useLiveDoc';

// Test scores of one student (problem-solving group). Kept in class_notes/scores_{studentId} — admin-only by rules —
// as a map, so adding or deleting one entry never overwrites the others. One document read per student column on screen.

const scoreRef = (id) => doc(db, 'class_notes', `scores_${id}`);
const todayKey = () => new Date().toLocaleDateString('en-CA');
const day = (k) => new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const percent = (e) => Math.round((e.score / e.total) * 100);
const toEntries = (data) => Object.entries(data?.scores || {})
  .map(([id, e]) => ({ id, ...e }))
  .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id));

function ScoreChart({ entries }) {
  const W = Math.max(340, 52 + entries.length * 56);
  const H = 220; const left = 40; const top = 22; const bottom = 30;
  const step = (W - left - 12) / entries.length;
  const x = (i) => left + step * (i + 0.5);
  const y = (p) => top + (H - top - bottom) * (1 - p / 100);
  return (
    <div className="cls-score-chart">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Test scores over time, in percent">
        {[0, 25, 50, 75, 100].map((p) => (
          <g key={p}>
            <line x1={left} x2={W - 8} y1={y(p)} y2={y(p)} stroke="#ebe9f6" />
            <text x={left - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
          </g>
        ))}
        <polyline fill="none" stroke="#7a5fd0" strokeWidth="2.5" strokeLinejoin="round" points={entries.map((e, i) => `${x(i)},${y(percent(e))}`).join(' ')} />
        {entries.map((e, i) => (
          <g key={e.id}>
            <circle cx={x(i)} cy={y(percent(e))} r="5" fill="#7a5fd0" stroke="#fff" strokeWidth="2"><title>{`${e.title}: ${e.score}/${e.total} (${percent(e)}%)`}</title></circle>
            <text className="cls-score-val" x={x(i)} y={y(percent(e)) - 10} textAnchor="middle">{percent(e)}</text>
            <text x={x(i)} y={H - 10} textAnchor="middle">{day(e.date)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function ScoreModal({ student, entries, loading, onClose }) {
  const [form, setForm] = useState({ title: '', score: '', total: '100', date: todayKey() });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Not awaited before clearing the form: the listener shows the entry at once and the write is queued if offline.
  const write = (scores) => setDoc(scoreRef(student.id), { studentId: student.id, scores, updatedAt: serverTimestamp() }, { merge: true })
    .catch((err) => { console.error(err); setError('Could not save. Try again.'); });
  const add = (e) => {
    e.preventDefault();
    const title = form.title.trim(); const score = Number(form.score); const total = Number(form.total);
    if (!title || form.score === '' || !form.date || !(total > 0) || !(score >= 0) || score > total) {
      setError('Enter a title, a date and a score between 0 and the total.');
      return;
    }
    setError('');
    write({ [`t${Date.now()}`]: { title, score, total, date: form.date } });
    setForm((f) => ({ ...f, title: '', score: '' }));
  };
  const remove = (entry) => {
    if (window.confirm(`Delete “${entry.title}” (${entry.score}/${entry.total})?`)) write({ [entry.id]: deleteField() });
  };

  return createPortal(
    <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label={`Test scores of ${student.name}`}>
        <div className="cls-modal-head">
          <h3>{student.name} · Test scores</h3>
          <button type="button" className="cls-x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        {loading ? <p className="cls-muted">Loading…</p> : entries.length === 0 ? <p className="cls-muted">No scores yet.</p> : <ScoreChart entries={entries} />}
        <form className="cls-score-form" onSubmit={add}>
          <input className="cls-score-title" value={form.title} onChange={set('title')} placeholder="Test title" aria-label="Test title" />
          <input type="number" inputMode="decimal" step="any" min="0" value={form.score} onChange={set('score')} placeholder="Score" aria-label="Score" />
          <span className="cls-muted">/</span>
          <input type="number" inputMode="decimal" step="any" min="1" value={form.total} onChange={set('total')} aria-label="Total marks" />
          <input type="date" value={form.date} onChange={set('date')} aria-label="Test date" />
          <button type="submit" className="cls-save">Add</button>
        </form>
        {error && <p className="cls-flag" role="alert">{error}</p>}
        {entries.length > 0 && (
          <ul className="cls-score-list">
            {[...entries].reverse().map((e) => (
              <li key={e.id}>
                <span className="cls-muted">{day(e.date)} {e.date.slice(0, 4)}</span>
                <span>{e.title}</span>
                <strong>{e.score}/{e.total} · {percent(e)}%</strong>
                <button type="button" className="cls-x" aria-label={`Delete ${e.title}`} onClick={() => remove(e)}>×</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}

// Latest scores, small enough for a student column.
const MINI = 6;
function MiniChart({ entries, color }) {
  const shown = entries.slice(-MINI);
  const W = 260; const H = 160; const left = 28; const right = 22; const top = 18; const bottom = 22;
  const low = Math.min(40, Math.floor(Math.min(...shown.map(percent)) / 20) * 20);
  const x = (i) => (shown.length === 1 ? (left + W - right) / 2 : left + ((W - left - right) * i) / (shown.length - 1));
  const y = (p) => top + (H - top - bottom) * (1 - (p - low) / (100 - low));
  const ticks = [low, Math.round((low + 100) / 2), 100];
  return (
    <svg className="cls-score-mini" viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Last ${shown.length} test scores, in percent`}>
      {ticks.map((p) => (
        <g key={p}>
          <line x1={left} x2={W - 8} y1={y(p)} y2={y(p)} stroke="#ebe4f0" />
          <text x={left - 6} y={y(p) + 4} textAnchor="end">{p}</text>
        </g>
      ))}
      <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={shown.map((e, i) => `${x(i)},${y(percent(e))}`).join(' ')} />
      {shown.map((e, i) => (
        <g key={e.id}>
          <circle cx={x(i)} cy={y(percent(e))} r="4" fill={color}><title>{`${e.title}: ${e.score}/${e.total}`}</title></circle>
          <text className="cls-score-val" x={x(i)} y={y(percent(e)) - 8} textAnchor="middle">{percent(e)}</text>
          {(i === 0 || i === shown.length - 1) && <text x={x(i)} y={H - 6} textAnchor="middle">{day(e.date)}</text>}
        </g>
      ))}
    </svg>
  );
}

// One student's column on the problem-solving group screen: latest score and trend, then whatever the page adds.
export default function StudentColumn({ student, color, detail, onOpenProfile, children }) {
  const [open, setOpen] = useState(false);
  const live = useLiveDoc(['class_notes', `scores_${student.id}`]);
  const entries = toEntries(live.data);
  const latest = entries[entries.length - 1];
  const previous = entries[entries.length - 2];
  const change = latest && previous ? percent(latest) - percent(previous) : null;
  const loading = live.data === undefined;
  return (
    <section className="cls-col" style={{ borderTopColor: color }} aria-label={student.name}>
      <header className="cls-col-head">
        <button type="button" className="cls-col-name" onClick={onOpenProfile}>{student.name}</button>
        <span className="cls-muted">{detail}</span>
      </header>
      <button type="button" className="cls-col-score" onClick={() => setOpen(true)} aria-label={`Test scores of ${student.name}`}>
        <strong style={{ color: latest ? color : undefined }}>{latest ? `${percent(latest)}%` : '–'}</strong>
        <span className="cls-muted cls-col-sub">
          {loading ? 'Loading…' : !latest ? 'No scores yet' : `${latest.title}${change === null ? '' : ` · ${change > 0 ? '+' : ''}${change} from last`}`}
        </span>
        {latest ? <MiniChart entries={entries} color={color} /> : <span className="cls-col-empty">The graph appears after the first score.</span>}
      </button>
      {children}
      <button type="button" className="cls-col-add" onClick={() => setOpen(true)}>+ Add score</button>
      {open && <ScoreModal student={student} entries={entries} loading={loading} onClose={() => setOpen(false)} />}
    </section>
  );
}
