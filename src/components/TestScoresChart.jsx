import { useRef } from 'react';
import { X } from 'lucide-react';
import CountUp from './CountUp';

// A student's own test scores: a small card with the latest result; tapping it opens the chart of every score. Read from users/{uid}.testScores
// (a map id → { title, score, total, date }) that the teacher adds to from the Class page.
const percentOf = (e) => Math.round((e.score / e.total) * 100);
const scoreEntries = (scores) => Object.entries(scores || {})
  .map(([id, e]) => ({ id, ...e }))
  .filter((e) => e && e.total > 0 && e.date)
  .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
const dayOf = (k) => new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

export default function TestScoresChart({ scores, color = 'var(--h-ac)', intro = false }) {
  const dialog = useRef(null);
  const entries = scoreEntries(scores);
  if (entries.length === 0) return null;
  const latest = entries[entries.length - 1];
  const prev = entries[entries.length - 2];
  const change = prev ? percentOf(latest) - percentOf(prev) : null;
  const W = Math.max(320, 56 + entries.length * 56); const H = 200; const left = 38; const top = 22; const bottom = 28;
  const step = (W - left - 12) / entries.length;
  const x = (i) => left + step * (i + 0.5);
  const y = (p) => top + (H - top - bottom) * (1 - p / 100);
  const recent = entries.slice(-6).map(percentOf);
  const lo = Math.min(...recent); const span = Math.max(20, Math.max(...recent) - lo);
  const dots = recent.map((p, i) => [recent.length === 1 ? 105 : 8 + (i * 194) / (recent.length - 1), 48 - ((p - lo) / span) * 38]);
  return (
    <>
      <button type="button" className="home-card home-test" onClick={() => dialog.current?.showModal()} aria-label="My test scores">
        <span className="home-label">Last test</span>
        <strong><CountUp value={percentOf(latest)} intro={intro} delay={600} />%{change ? `, ${change > 0 ? 'up' : 'down'} ${Math.abs(change)}` : ''}</strong>
        {recent.length > 1 && (
          <svg viewBox="0 0 210 56" aria-hidden="true">
            <polyline points={dots.map((d) => d.join(',')).join(' ')} fill="none" stroke="var(--h-ac)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {dots.map(([cx, cy], i) => <circle key={entries[entries.length - recent.length + i].id} cx={cx} cy={cy} r="5" fill="var(--h-ac)" style={{ '--drop': `${56 - cy}px` }} />)}
          </svg>
        )}
      </button>
      <dialog ref={dialog} className="home-scores" aria-label="My test scores" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <header><h2>My test scores</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Close"><X size={20} /></button></header>
      <p>{latest.title}: {latest.score}/{latest.total}</p>
      <div style={{ overflowX: 'auto' }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Test scores over time, in percent" style={{ display: 'block', width: '100%', height: 'auto', minWidth: W, fontSize: 11, fill: 'var(--h-mut)' }}>
          {[0, 25, 50, 75, 100].map((p) => (
            <g key={p}>
              <line x1={left} x2={W - 8} y1={y(p)} y2={y(p)} stroke="var(--h-soft)" />
              <text x={left - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
            </g>
          ))}
          <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={entries.map((e, i) => `${x(i)},${y(percentOf(e))}`).join(' ')} />
          {entries.map((e, i) => (
            <g key={e.id}>
              <circle cx={x(i)} cy={y(percentOf(e))} r="5" fill={color} stroke="#fff" strokeWidth="2"><title>{`${e.title}: ${e.score}/${e.total} (${percentOf(e)}%)`}</title></circle>
              <text x={x(i)} y={y(percentOf(e)) - 10} textAnchor="middle" style={{ fill: 'var(--h-ink)', fontWeight: 800 }}>{percentOf(e)}</text>
              <text x={x(i)} y={H - 8} textAnchor="middle">{dayOf(e.date)}</text>
            </g>
          ))}
        </svg>
      </div>
      </dialog>
    </>
  );
}
