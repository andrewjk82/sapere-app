import { useEffect, useRef, useState } from 'react';

const DURATION = 1100;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A number that runs up to `value`: from 0 when `fromZero` (the first look at the Dashboard), later from the old value
// to the new one (XP just earned). `delay` (ms) lets the first run wait for its card to appear. With reduced motion it simply shows the value.
export default function useCountUp(value, fromZero, delay = 0) {
  const [shown, setShown] = useState(() => (fromZero && !calm() ? 0 : value));
  const at = useRef(shown);
  const wait = useRef(fromZero ? delay : 0);
  useEffect(() => {
    const from = at.current;
    if (from === value) return undefined;
    const length = calm() ? 0 : DURATION;
    const start = performance.now() + (length ? wait.current : 0);
    let raf = requestAnimationFrame(function step(now) {
      const t = length ? Math.min(1, Math.max(0, now - start) / length) : 1;
      at.current = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      setShown(at.current);
      if (t > 0) wait.current = 0;
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}
