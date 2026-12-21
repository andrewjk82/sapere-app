// A student's own test scores: the latest result and a line of every score. Read from users/{uid}.testScores
// (a map id → { title, score, total, date }) that the teacher adds to from the Class page.
const percentOf = (e) => Math.round((e.score / e.total) * 100);
const scoreEntries = (scores) => Object.entries(scores || {})
  .map(([id, e]) => ({ id, ...e }))
  .filter((e) => e && e.total > 0 && e.date)
  .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
const dayOf = (k) => new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

export default function TestScoresChart({ scores, color = '#7a5fd0' }) {
  const entries = scoreEntries(scores);
  if (entries.length === 0) return null;
  const latest = entries[entries.length - 1];
  const prev = entries[entries.length - 2];
  const change = prev ? percentOf(latest) - percentOf(prev) : null;
  const W = Math.max(320, 56 + entries.length * 56); const H = 200; const left = 38; const top = 22; const bottom = 28;
  const step = (W - left - 12) / entries.length;
  const x = (i) => left + step * (i + 0.5);
  const y = (p) => top + (H - top - bottom) * (1 - p / 100);
  return (
    <section aria-label="My test scores" style={{ background: '#fff', borderRadius: 24, border: '1px solid rgba(15,23,42,0.06)', boxShadow: '0 10px 30px rgba(15,23,42,0.06)', padding: '16px 20px', margin: '0 0 16px', maxWidth: '100%' }}>
      <div style={{ fontSize: '0.68rem', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94a3b8' }}>My test scores</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', margin: '6px 0 4px' }}>
        <strong style={{ fontSize: '2.2rem', fontWeight: 900, color }}>{percentOf(latest)}%</strong>
        <span style={{ color: '#475569', fontWeight: 700 }}>
          {latest.title}{change === null ? '' : ` · ${change > 0 ? '+' : ''}${change} from last`}
        </span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Test scores over time, in percent" style={{ display: 'block', fontSize: 11, fill: '#64748b' }}>
          {[0, 25, 50, 75, 100].map((p) => (
            <g key={p}>
              <line x1={left} x2={W - 8} y1={y(p)} y2={y(p)} stroke="#ebe9f6" />
              <text x={left - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
            </g>
          ))}
          <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={entries.map((e, i) => `${x(i)},${y(percentOf(e))}`).join(' ')} />
          {entries.map((e, i) => (
            <g key={e.id}>
              <circle cx={x(i)} cy={y(percentOf(e))} r="5" fill={color} stroke="#fff" strokeWidth="2"><title>{`${e.title}: ${e.score}/${e.total} (${percentOf(e)}%)`}</title></circle>
              <text x={x(i)} y={y(percentOf(e)) - 10} textAnchor="middle" style={{ fill: '#0f172a', fontWeight: 800 }}>{percentOf(e)}</text>
              <text x={x(i)} y={H - 8} textAnchor="middle">{dayOf(e.date)}</text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}
