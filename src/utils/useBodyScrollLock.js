import { useEffect } from 'react';

// While a full-screen workspace (PDF + notes) is open, the page behind it must not scroll: on iPad a swipe on
// a part that cannot scroll (the notes canvas, the toolbar, the end of the PDF) passed to the page underneath,
// and the worksheet seemed stuck while the background moved. Counted, so two workspaces open at once unlock together.
let locks = 0;
let saved = null;

export function useBodyScrollLock(active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const body = document.body;
    const html = document.documentElement;
    if (locks === 0) {
      saved = {
        y: window.scrollY,
        position: body.style.position, top: body.style.top, left: body.style.left, right: body.style.right,
        width: body.style.width, overflow: body.style.overflow, overscroll: html.style.overscrollBehavior,
      };
      body.style.position = 'fixed';
      body.style.top = `-${saved.y}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
      body.style.overflow = 'hidden';
      html.style.overscrollBehavior = 'none';
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks > 0 || !saved) return;
      const s = saved;
      saved = null;
      body.style.position = s.position; body.style.top = s.top; body.style.left = s.left; body.style.right = s.right;
      body.style.width = s.width; body.style.overflow = s.overflow;
      html.style.overscrollBehavior = s.overscroll;
      window.scrollTo(0, s.y);
    };
  }, [active]);
}
