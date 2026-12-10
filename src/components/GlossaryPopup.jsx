import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import GlossaryFormula from './GlossaryFormula';

// Small card under a tapped word in a question. Definition + example only — never a hint for the answer.
export default function GlossaryPopup({ entry, rect, onClose }) {
  useEffect(() => {
    const close = () => onClose();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('scroll', close, true); window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const W = Math.min(300, window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left, window.innerWidth - W - 12));
  const below = rect.bottom + 8;
  const top = below + (entry.formula ? 250 : 170) > window.innerHeight ? Math.max(12, rect.top - 8 - (entry.formula ? 230 : 150)) : below;
  return createPortal(
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 10040 }} />
      <div role="dialog" aria-label={entry.term} style={{ position: 'fixed', zIndex: 10041, left, top, width: W, background: '#fff', border: '2px solid #c7d2fe', borderRadius: 16, padding: '10px 12px', boxShadow: '0 12px 30px rgba(15,23,42,0.22)', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.95rem' }}>{entry.term}</div>
        <div style={{ color: '#334155', fontSize: '0.85rem', marginTop: 2 }}>{entry.def}</div>
        {entry.example && <div style={{ color: '#475569', fontSize: '0.8rem', marginTop: 4 }}>e.g. {entry.example}</div>}
        <GlossaryFormula tex={entry.formula} size="0.85em" />
      </div>
    </>,
    document.body,
  );
}
