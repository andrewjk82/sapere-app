import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { loadImageEl, prepareImage, warpScan } from '../utils/imageSticker';

// Photo → scan: the student drags the four corners onto the page's edges, picks Document (clean black-on-white) or
// Photo (colour as is), and gets back a flattened image for the notebook page.
const SRC_MAX = 2000; // work on a downscaled copy so a 12 MP camera photo stays quick

export default function ScanCropper({ file, onDone, onCancel }) {
  const [img, setImg] = useState(null);
  const [quad, setQuad] = useState(null);      // four corners as fractions of the image: TL, TR, BR, BL
  const [mode, setMode] = useState('document');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const boxRef = useRef(null);
  const dragRef = useRef(null);
  const [stage, setStage] = useState(null);    // the space left between the header and the buttons
  const [room, setRoom] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { src } = await prepareImage(file, SRC_MAX);
        const el = await loadImageEl(src);
        if (!alive) return;
        setImg(el);
        setQuad([[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]]);
      } catch {
        if (alive) setError('That photo could not be opened. Try another one.');
      }
    })();
    return () => { alive = false; };
  }, [file]);

  // Size the photo in pixels to fit that space: CSS percentage heights overflowed on iPad and hid the buttons.
  useEffect(() => {
    if (!stage) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setRoom({ width, height });
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [stage]);
  const fit = img && room ? Math.min(room.width / img.naturalWidth, room.height / img.naturalHeight) : 0;

  const move = (e) => {
    const i = dragRef.current;
    if (i == null || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setQuad((q) => q.map((p, k) => (k === i ? [x, y] : p)));
  };

  const finish = async () => {
    if (!img || !quad) return;
    setBusy(true);
    // Let the "Working…" state paint before the pixel loop runs.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const W = img.naturalWidth; const H = img.naturalHeight;
      onDone(warpScan(img, quad.map(([x, y]) => [x * W, y * H]), mode));
    } catch {
      setError('Could not make the scan. Try again with the corners further apart.');
      setBusy(false);
    }
  };

  const pts = quad ? quad.map(([x, y]) => `${x * 100},${y * 100}`).join(' ') : '';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Scan a page" style={{ position: 'fixed', inset: 0, zIndex: 10050, background: 'rgba(15,23,42,0.92)', display: 'flex', flexDirection: 'column', fontFamily: "'Nunito', system-ui, sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', color: '#fff', flexWrap: 'wrap' }}>
        <b style={{ fontSize: '1rem', fontWeight: 900 }}>Scan</b>
        <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 700 }}>Drag the four dots onto the corners of the page.</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 3 }} role="group" aria-label="Scan style">
          {[['document', 'Document'], ['photo', 'Photo']].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
              style={{ border: 0, borderRadius: 10, padding: '7px 12px', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', background: mode === k ? '#fff' : 'transparent', color: mode === k ? '#1e1b4b' : '#e2e8f0' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, position: 'relative', margin: '18px 24px' }}>
        <div ref={setStage} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {error && <p style={{ color: '#fecaca', fontWeight: 800 }}>{error}</p>}
        {!error && !img && <p style={{ color: '#e2e8f0', fontWeight: 800 }}>Opening photo…</p>}
        {img && quad && (
          <div ref={boxRef} onPointerMove={move} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}
            style={{ position: 'relative', flex: 'none', width: img.naturalWidth * fit, height: img.naturalHeight * fit, touchAction: 'none' }}>
            <img src={img.src} alt="Photo to scan" draggable={false} style={{ display: 'block', width: '100%', height: '100%', userSelect: 'none' }} />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} aria-hidden="true">
              <defs><mask id="scanmask"><rect width="100" height="100" fill="#fff" /><polygon points={pts} fill="#000" /></mask></defs>
              <rect width="100" height="100" fill="rgba(15,23,42,0.5)" mask="url(#scanmask)" />
              <polygon points={pts} fill="none" stroke="#60a5fa" strokeWidth="0.5" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} />
            </svg>
            {quad.map(([x, y], i) => (
              <span key={i} role="slider" tabIndex={0} aria-label={['Top-left corner', 'Top-right corner', 'Bottom-right corner', 'Bottom-left corner'][i]}
                aria-valuetext={`${Math.round(x * 100)}% across, ${Math.round(y * 100)}% down`}
                onPointerDown={(e) => { e.preventDefault(); dragRef.current = i; try { boxRef.current.setPointerCapture(e.pointerId); } catch { /* fine */ } }}
                onKeyDown={(e) => {
                  const d = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
                  if (!d) return;
                  e.preventDefault();
                  setQuad((q) => q.map((p, k) => (k === i ? [Math.min(1, Math.max(0, p[0] + d[0])), Math.min(1, Math.max(0, p[1] + d[1]))] : p)));
                }}
                style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: 34, height: 34, margin: '-17px 0 0 -17px', borderRadius: '50%', background: 'rgba(59,130,246,0.25)', border: '3px solid #fff', boxShadow: '0 0 0 2px #3b82f6, 0 2px 8px rgba(0,0,0,0.4)', cursor: 'grab', touchAction: 'none' }} />
            ))}
          </div>
        )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '12px 16px max(12px, env(safe-area-inset-bottom, 0px))' }}>
        <button type="button" onClick={onCancel} style={{ border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', borderRadius: 12, padding: '10px 16px', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}><X size={16} /> Cancel</button>
        <button type="button" onClick={finish} disabled={!img || busy} style={{ border: 0, background: '#3b82f6', color: '#fff', borderRadius: 12, padding: '10px 18px', fontWeight: 900, cursor: busy ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, opacity: !img ? 0.5 : 1 }}><Check size={16} /> {busy ? 'Working…' : 'Add scan'}</button>
      </div>
    </div>,
    document.body,
  );
}
