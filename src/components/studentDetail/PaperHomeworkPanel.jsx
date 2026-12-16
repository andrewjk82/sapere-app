import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { paperList, buildMarkPatch } from '../../utils/paperHomework';
import { pct } from '../../utils/specialProgress';

const C = { ink: '#1f1d3d', muted: '#6b7280', line: '#e5e7eb', red: '#c2273d', green: '#15803d', violet: '#5b3fd0' };
const CARD = { background: '#fff', border: `1px solid ${C.line}`, borderRadius: 16, padding: 18 };
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

function PaperCard({ student, paper }) {
  const marked = paper.wrong !== null;
  const [open, setOpen] = useState(!marked);
  const [wrong, setWrong] = useState(paper.wrong || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const total = paper.qs.length;
  const dirty = !marked || wrong.length !== (paper.wrong || []).length || wrong.some((id) => !(paper.wrong || []).includes(id));
  const toggle = (id) => setWrong((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));
  const save = async () => {
    setSaving(true); setError('');
    try {
      await updateDoc(doc(db, 'users', student.id), buildMarkPatch({ paper, wrong }).patch);
    } catch (e) { setError(e?.message || 'Could not save'); }
    setSaving(false);
  };
  const shown = marked && !dirty ? paper.qs.length - paper.wrong.length : total - wrong.length;
  const byType = {};
  paper.qs.forEach(([, t], i) => { (byType[t] = byType[t] || []).push(i + 1); });

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, padding: 14 }}>
      <button type="button" onClick={() => setOpen((o) => !o)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', width: '100%', alignItems: 'center', gap: 10 }}>
        <span style={{ fontWeight: 800, color: C.ink, flex: 1 }}>{paper.title}</span>
        <span style={{ color: C.muted, fontSize: '0.78rem', fontWeight: 600 }}>given {fmtDate(paper.assignedAt)}</span>
        <span style={{ fontWeight: 800, fontSize: '0.84rem', color: marked ? (pct(shown, total) >= 70 ? C.green : C.red) : '#b45309' }}>
          {marked ? `${shown}/${total} · ${pct(shown, total)}%` : 'Not marked'}
        </span>
      </button>
      {open && (
        <div style={{ marginTop: 12 }}>
          <p style={{ color: C.muted, fontSize: '0.78rem', fontWeight: 500, margin: '0 0 8px' }}>Click the question numbers the student got <b>wrong</b>. Saving also adds this paper to her score trend, question types and “Review the mistakes”.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: 6 }}>
            {paper.qs.map(([id, type], i) => {
              const bad = wrong.includes(id);
              return (
                <button key={id} type="button" onClick={() => toggle(id)} title={`${type} · ${id}`}
                  style={{ padding: '8px 0', borderRadius: 8, cursor: 'pointer', fontWeight: 800, fontSize: '0.84rem', border: `1.5px solid ${bad ? C.red : C.line}`, background: bad ? '#fff1f2' : '#f8fafc', color: bad ? C.red : C.ink }}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 12, display: 'grid', gap: 3, fontSize: '0.78rem', color: C.muted }}>
            {Object.entries(byType).map(([t, nums]) => {
              const miss = nums.filter((n) => wrong.includes(paper.qs[n - 1][0])).length;
              return <div key={t} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', padding: '2px 0' }}><span>{t}</span><b style={{ color: miss ? C.red : C.green }}>{nums.length - miss}/{nums.length}</b></div>;
            })}
          </div>
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="app-button" disabled={saving || !dirty} onClick={save}
              style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: dirty ? C.violet : '#cbd5e1', color: '#fff', fontWeight: 700, cursor: dirty ? 'pointer' : 'default' }}>
              {saving ? 'Saving…' : marked ? 'Update marks' : 'Save marks'}
            </button>
            <span style={{ fontWeight: 800, color: C.ink }}>{total - wrong.length}/{total} correct</span>
            {error && <span style={{ color: C.red, fontSize: '0.8rem' }}>{error}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Teacher: mark the printed practice papers given as homework. No reads — papers are on the student document. */
export default function PaperHomeworkPanel({ student }) {
  const papers = paperList(student);
  if (!papers.length) return null;
  return (
    <div style={CARD}>
      <h3 style={{ fontWeight: 800, color: C.ink, fontSize: '0.95rem', margin: 0 }}>Practice paper homework</h3>
      <p style={{ color: C.muted, fontWeight: 500, fontSize: '0.78rem', margin: '2px 0 12px' }}>Printed papers given to this student. Record which questions were wrong.</p>
      <div style={{ display: 'grid', gap: 10 }}>{papers.map((p) => <PaperCard key={p.key} student={student} paper={p} />)}</div>
    </div>
  );
}
