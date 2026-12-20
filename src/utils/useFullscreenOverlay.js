import { useEffect } from 'react';

// Marks <body> while a full-screen overlay (binder, notepad) is open, so floating app chrome can step aside
// (see subject-binder.css). Counted, so nested overlays don't unhide it early.
let open = 0;
export const useFullscreenOverlay = () => {
  useEffect(() => {
    open += 1;
    document.body.classList.add('sb-fullscreen-open');
    return () => {
      open = Math.max(0, open - 1);
      if (!open) document.body.classList.remove('sb-fullscreen-open');
    };
  }, []);
};
