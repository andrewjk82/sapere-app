import React, { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

/**
 * The "⋯" button at the right end of a teacher page's header: everything the page can do besides its main button.
 * items: [{ label, icon: Icon, onClick, danger, disabled }] — falsy items are skipped; put a danger item last.
 */
export default function PageMenu({ items, label = 'More actions' }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const list = items.filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="page-menu" ref={box}>
      <button ref={button} type="button" className="page-menu__button" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <MoreHorizontal size={22} aria-hidden="true" />
      </button>
      {open && (
        <div className="page-menu__list">
          {list.map(({ label: text, icon: Icon, onClick, danger, disabled }) => (
            <button key={text} type="button" className={`page-menu__item${danger ? ' is-danger' : ''}`} disabled={disabled} onClick={() => { setOpen(false); onClick(); }}>
              {Icon && <Icon size={18} aria-hidden="true" />}{text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
