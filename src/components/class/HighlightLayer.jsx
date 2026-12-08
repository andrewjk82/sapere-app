import { useState } from 'react';

const FLAT = 16; // a stroke this flat is meant to run along a line of text, so it is drawn straight

const toPoints = (pts) => {
  const ys = pts.map((p) => p[1]);
  if (Math.max(...ys) - Math.min(...ys) > FLAT) return pts.map((p) => p.join(',')).join(' ');
  const y = ys.reduce((a, b) => a + b, 0) / ys.length;
  const xs = pts.map((p) => p[0]);
  return `${Math.min(...xs)},${y} ${Math.max(...xs)},${y}`;
};

// Highlighter over the question: drag to mark text, maths or a figure. The marks scroll with the content.
export default function HighlightLayer({ active, strokes, onChange, children }) {
  const [live, setLive] = useState(null);
  const at = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [Math.round(e.clientX - box.left), Math.round(e.clientY - box.top)];
  };
  const start = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setLive([at(e)]);
  };
  const move = (e) => {
    if (!live) return;
    const p = at(e);
    setLive((cur) => cur && [...cur, p]);
  };
  const end = () => {
    if (live?.length > 1) onChange([...strokes, live]);
    setLive(null);
  };
  return (
    <div className="exm-hl">
      {children}
      <svg
        className={`exm-hl__layer${active ? ' is-active' : ''}`}
        onPointerDown={active ? start : undefined}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {[...strokes, ...(live ? [live] : [])].map((pts, i) => <polyline key={i} points={toPoints(pts)} />)}
      </svg>
    </div>
  );
}
