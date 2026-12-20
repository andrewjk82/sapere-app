import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, Maximize2, Minimize2, RefreshCw, X } from 'lucide-react';
import { clearStudentNote, requestStudentNote, watchStudentNote } from '../services/liveNoteService';

// Only an inline JPEG is ever shown: a student's device writes this doc, so a URL there must not make the teacher's browser fetch it.
const isJpegDataUrl = (v) => typeof v === 'string' && /^data:image\/jpeg;base64,/.test(v);

const iconBtn = { border: 0, borderRadius: 10, padding: 8, background: '#f1f5f9', cursor: 'pointer', display: 'flex' };

// One student's picture: asks for it when the window opens and on Refresh.
function NotePane({ student, onViewed, large, onToggleLarge }) {
  const [note, setNote] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const askedAt = useRef(0);
  const viewedRef = useRef(onViewed);
  viewedRef.current = onViewed;
  const studentId = student.id;

  const ask = useCallback(async () => {
    setError(''); setWaiting(true); askedAt.current = Date.now();
    try { await requestStudentNote(studentId, askedAt.current); viewedRef.current?.(studentId); } catch { setWaiting(false); setError('Could not send the request. Check the connection.'); }
  }, [studentId]);

  useEffect(() => {
    const stop = watchStudentNote(studentId, (data) => {
      // The reply echoes our request time. (An app still on the old version doesn't, so fall back to its clock.)
      if (data && (data.requestedAt ? data.requestedAt === askedAt.current : data.takenAt >= askedAt.current - 5000)) { setNote(data); setWaiting(false); setError(''); }
    });
    ask();
    return stop;
  }, [studentId, ask]);

  useEffect(() => {
    if (!waiting) return undefined;
    const t = setTimeout(() => { setWaiting(false); setError('No answer. The student may have closed the app. Try again.'); }, 20000);
    return () => clearTimeout(t);
  }, [waiting]);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', minWidth: 0, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>
        <b style={{ flex: 1, minWidth: 0, color: '#1e1b4b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{student.name || 'Student'}</b>
        {note?.takenAt && <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>{new Date(note.takenAt).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>}
        <button type="button" onClick={ask} disabled={waiting} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 10, padding: '7px 10px', background: '#4f46e5', color: '#fff', fontWeight: 800, fontSize: '0.75rem', cursor: waiting ? 'default' : 'pointer', opacity: waiting ? 0.7 : 1 }}>
          <RefreshCw size={13} /> {waiting ? 'Asking…' : 'Refresh'}
        </button>
        {onToggleLarge && (
          <button type="button" aria-label={large ? 'Show all students' : `Enlarge ${student.name || 'student'}’s note`} onClick={onToggleLarge} style={iconBtn}>
            {large ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        )}
      </header>
      <div style={{ padding: 8, background: '#f8fafc', textAlign: 'center', minHeight: 160 }}>
        {error && <p style={{ color: '#b91c1c', fontWeight: 700 }}>{error}</p>}
        {note?.failed && <p style={{ color: '#b91c1c', fontWeight: 700 }}>The note couldn’t be copied on the student’s device. Ask them to reopen the app.</p>}
        {note?.empty && <p style={{ color: '#64748b', fontWeight: 700 }}>No notepad open right now.</p>}
        {isJpegDataUrl(note?.image) && <img src={note.image} alt={`${student.name || 'Student'}’s note`} onClick={onToggleLarge} style={{ maxWidth: '100%', borderRadius: 8, background: '#fff', cursor: onToggleLarge ? 'pointer' : 'default' }} />}
        {!note && !error && <p style={{ color: '#64748b', fontWeight: 700 }}>Waiting for the screen…</p>}
      </div>
    </section>
  );
}

// Teacher: "See student's note" — asks each student's device for one picture of the notepad it has open
// (a group class shows them side by side). The pictures are deleted from Firebase as soon as this window closes.
export default function StudentNoteViewer({ students, onViewed }) {
  const [open, setOpen] = useState(false);
  const [largeId, setLargeId] = useState(null);
  const isGroup = students.length > 1;
  const large = isGroup ? students.find((s) => s.id === largeId) : null;
  const shown = large ? [large] : students;
  const close = () => { setOpen(false); setLargeId(null); students.forEach((s) => clearStudentNote(s.id)); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4338ca', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}>
        <Eye size={14} /> {isGroup ? 'Students’ notes' : 'Student’s note'}
      </button>
      {open && createPortal(
        <div role="dialog" aria-label="Students' notes" style={{ position: 'fixed', inset: 0, zIndex: 3100, background: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#fff', borderRadius: 16, width: isGroup && !large ? 'min(1400px, 100%)' : 'min(900px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid #e2e8f0' }}>
              <b style={{ color: '#1e1b4b', flex: 1 }}>{isGroup ? 'Students’ notes' : 'Student’s note'}</b>
              <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>Deleted when you close this window.</span>
              <button type="button" aria-label="Close" onClick={close} style={iconBtn}><X size={16} /></button>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12, background: '#eef2f7' }}>
              <div style={{ display: 'grid', gap: 12, alignItems: 'start', gridTemplateColumns: shown.length > 1 ? 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))' : 'minmax(0, 1fr)' }}>
                {/* Every pane stays mounted so enlarging one doesn't ask the others again. */}
                {students.map((s) => (
                  <div key={s.id} style={{ display: shown.includes(s) ? 'block' : 'none', minWidth: 0 }}>
                    <NotePane student={s} onViewed={onViewed} large={large?.id === s.id}
                      onToggleLarge={isGroup ? () => setLargeId((id) => (id === s.id ? null : s.id)) : undefined} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
