import { useState } from 'react';
import { createPortal } from 'react-dom';
import { NotebookPen, X } from 'lucide-react';
import MathView from './MathView';
import WorkingOutCanvas from './WorkingOutCanvas';
import HighlightLayer from './class/HighlightLayer';
import './class/exam-mistakes.css';

// Teacher tool: the question on the left, a blank notepad on the right, to work it out with students.
// Nothing is saved and no answer is shown.
const optText = (o) => (typeof o === 'string' ? o : o?.text ?? '');

export default function SolveTogether({ item }) {
  const [open, setOpen] = useState(false);
  const [highlighting, setHighlighting] = useState(false);
  const [strokes, setStrokes] = useState([]);
  const sketch = item.type === 'graph_sketch' || item.type === 'teacher_review'
    || (item.requiresManualGrading && /(draw|sketch|construct)/i.test(item.questionText || ''));
  const subs = Array.isArray(item.subQuestions) ? item.subQuestions : [];
  const opts = Array.isArray(item.options) ? item.options : [];

  return (
    <>
      <button type="button" onClick={() => { setStrokes([]); setHighlighting(false); setOpen(true); }}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4338ca', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
        <NotebookPen size={14} /> Solve together
      </button>
      {open && createPortal(
        <div role="dialog" aria-label="Solve together" style={{ position: 'fixed', inset: 0, zIndex: 3000, background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
            <b style={{ color: '#1e1b4b' }}>Solve together</b>
            <span style={{ display: 'inline-flex', gap: 8, marginLeft: 'auto', marginRight: 8 }}>
              <button type="button" className={`exm-btn${highlighting ? ' exm-btn--hl' : ''}`} aria-pressed={highlighting} onClick={() => setHighlighting((v) => !v)}>🖍 Highlight</button>
              {strokes.length > 0 && <button type="button" className="exm-btn" onClick={() => setStrokes((s) => s.slice(0, -1))}>Undo</button>}
              {strokes.length > 0 && <button type="button" className="exm-btn" onClick={() => setStrokes([])}>Clear</button>}
            </span>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 10, padding: '8px 14px', background: '#f1f5f9', color: '#334155', fontWeight: 800, cursor: 'pointer' }}>
              <X size={16} /> Close
            </button>
          </div>
          <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
            <section style={{ flex: '0 0 42%', minWidth: 0, overflowY: 'auto', padding: 24, background: '#fff', borderRight: '1px solid #e2e8f0' }}>
              <HighlightLayer active={highlighting} strokes={strokes} onChange={setStrokes}>
              <MathView content={item.questionText} graphData={sketch ? null : item.graphData} style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e1b4b', lineHeight: 1.6 }} />
              {item.questionImage && <img src={item.questionImage} alt="Question diagram" style={{ width: '100%', objectFit: 'contain', marginTop: 12 }} />}
              {opts.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
                  {opts.map((o, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 100, boxShadow: '0 0 0 1px #e2e8f0' }}>
                      <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#f1f5f9', color: '#64748b', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '0.85rem', flexShrink: 0 }}>{String.fromCharCode(65 + i)}</span>
                      <MathView content={optText(o)} style={{ fontWeight: 600, color: '#1e1b4b', flex: 1 }} />
                    </div>
                  ))}
                </div>
              )}
              {subs.map((sq, i) => (
                <div key={sq.id ?? i} style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <span style={{ width: 26, height: 26, borderRadius: 8, background: '#eef2ff', color: '#4f46e5', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '0.82rem', flexShrink: 0 }}>{String.fromCharCode(97 + i)}</span>
                  <MathView content={sq.question || sq.text || ''} graphData={sq.graphData} style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e1b4b', lineHeight: 1.5, flex: 1 }} />
                </div>
              ))}
              </HighlightLayer>
            </section>
            <section aria-label="Notes" style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative' }}>
                <WorkingOutCanvas isSubmitted={false} hideTitle />
              </div>
            </section>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
