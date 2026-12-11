import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, RefreshCw, X } from 'lucide-react';
import { clearStudentNote, requestStudentNote, watchStudentNote } from '../services/liveNoteService';

// Only an inline JPEG is ever shown: a student's device writes this doc, so a URL there must not make the teacher's browser fetch it.
const isJpegDataUrl = (v) => typeof v === 'string' && /^data:image\/jpeg;base64,/.test(v);

// Teacher: "See student's note" — asks the student's device for one picture of the notepad it has open.
// The picture is deleted from Firebase as soon as this window closes.
export default function StudentNoteViewer({ students, onViewed }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(students[0]?.id || '');
  const [note, setNote] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const askedAt = useRef(0);
  const studentId = students.some((s) => s.id === pick) ? pick : students[0]?.id;

  useEffect(() => {
    if (!open || !studentId) return undefined;
    setNote(null);
    return watchStudentNote(studentId, (data) => {
      if (data && data.takenAt >= askedAt.current - 5000) { setNote(data); setWaiting(false); }
    });
  }, [open, studentId]);

  useEffect(() => {
    if (!waiting) return undefined;
    const t = setTimeout(() => { setWaiting(false); setError('No answer. The student may have closed the app. Try again.'); }, 20000);
    return () => clearTimeout(t);
  }, [waiting]);

  const ask = async () => {
    if (!studentId) return;
    setError(''); setWaiting(true); askedAt.current = Date.now();
    try { await requestStudentNote(studentId); onViewed?.(studentId); } catch { setWaiting(false); setError('Could not send the request. Check the connection.'); }
  };
  const close = () => { setOpen(false); setNote(null); setWaiting(false); if (studentId) clearStudentNote(studentId); };
  const openIt = () => { setOpen(true); setNote(null); setError(''); setTimeout(ask, 0); };

  return (
    <>
      <button type="button" onClick={openIt} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4338ca', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
        <Eye size={14} /> Student's note
      </button>
      {open && createPortal(
        <div role="dialog" aria-label="Student's note" style={{ position: 'fixed', inset: 0, zIndex: 3100, background: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, width: 'min(900px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid #e2e8f0' }}>
              <b style={{ color: '#1e1b4b', flex: 1 }}>{students.length > 1 ? 'Student’s note' : `${students[0]?.name || 'Student'}’s note`}</b>
              {students.length > 1 && (
                <select value={studentId} onChange={(e) => setPick(e.target.value)} style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
              <button type="button" onClick={ask} disabled={waiting} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 10, padding: '8px 12px', background: '#4f46e5', color: '#fff', fontWeight: 800, cursor: waiting ? 'default' : 'pointer', opacity: waiting ? 0.7 : 1 }}>
                <RefreshCw size={14} /> {waiting ? 'Asking…' : 'Refresh'}
              </button>
              <button type="button" aria-label="Close" onClick={close} style={{ border: 0, borderRadius: 10, padding: 8, background: '#f1f5f9', cursor: 'pointer', display: 'flex' }}><X size={16} /></button>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12, background: '#f8fafc', textAlign: 'center' }}>
              {error && <p style={{ color: '#b91c1c', fontWeight: 700 }}>{error}</p>}
              {note?.empty && <p style={{ color: '#64748b', fontWeight: 700 }}>The student has no notepad open right now.</p>}
              {isJpegDataUrl(note?.image) && <img src={note.image} alt="Student's note" style={{ maxWidth: '100%', borderRadius: 8, background: '#fff' }} />}
              {!note && !error && <p style={{ color: '#64748b', fontWeight: 700 }}>Waiting for the student's screen…</p>}
              {note?.takenAt && <p style={{ color: '#94a3b8', fontSize: '0.75rem' }}>Taken {new Date(note.takenAt).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}. Deleted when you close this window.</p>}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
