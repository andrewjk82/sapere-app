import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { PenLine, X } from 'lucide-react';
import WorkingOutCanvas from './WorkingOutCanvas';
import { useCurriculumNote } from '../utils/useCurriculumNote';

// A free notepad for the student (Curriculum → "Note"). Same pad and local, per-device storage as the worksheet notes
// (IndexedDB via useCurriculumNote), under one fixed key per student: nothing goes to Firebase.
export default function MyNotePad({ uid, onClose }) {
  const canvasRef = useRef(null);
  const { ready, unsaved, saveNow, onInkChange, retry } = useCurriculumNote(canvasRef, `free-note:${uid || 'guest'}`, true);
  const close = () => { saveNow(); onClose(); };
  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: '#fff', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid #e2e8f0' }}>
        <PenLine size={18} color="#7c3aed" />
        <div style={{ flex: 1, fontWeight: 800, color: '#1e1b4b' }}>My Notes</div>
        <button type="button" aria-label="Close" onClick={close} style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: 4, display: 'flex', color: '#64748b' }}>
          <X size={20} />
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative', background: '#f8fafc', pointerEvents: ready ? 'auto' : 'none' }}>
        <WorkingOutCanvas ref={canvasRef} isSubmitted={false} hideTitle onInkChange={onInkChange} />
        {!ready && <span style={{ position: 'absolute', right: 14, bottom: 12, fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>Loading notes…</span>}
        {ready && unsaved && (
          <span role="alert" style={{ position: 'absolute', right: 14, bottom: 12, display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.72rem', fontWeight: 700, color: '#b45309', background: 'rgba(255,251,235,0.97)', border: '1px solid #fdba74', borderRadius: 10, padding: '4px 4px 4px 10px' }}>
            Couldn’t open your saved notes — writing here isn’t saved yet
            <button type="button" onClick={retry} style={{ border: 0, borderRadius: 8, padding: '5px 10px', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer' }}>Try again</button>
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
