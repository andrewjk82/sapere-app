import { buildSegments } from '../utils/schoolCalendar';

const HUE = { Advanced: '#7c3aed', Standard: '#059669', 'Extension 1': '#0284c7', 'Extension 2': '#d97706' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LABEL_W = 132;
const MIN_W = 900;
const short = (title) => title.replace(/^Chapter\s*\d+\s*[:.-]\s*/i, '');

const Row = ({ label, height, grid, children }) => (
  <div style={{ display: 'flex', marginBottom: grid ? '6px' : '4px' }}>
    <div style={{ width: LABEL_W, flexShrink: 0, display: 'flex', alignItems: 'center', position: 'sticky', left: 0, zIndex: 3, background: '#fff', paddingRight: '8px' }}>{label}</div>
    <div style={{ position: 'relative', flex: 1, height, minWidth: MIN_W, borderRadius: grid ? '10px' : 0, background: grid ? '#fbfaff' : 'transparent' }}>{children}</div>
  </div>
);

/** One future calendar year drawn like the current-year timeline: each term's chapters share that term's width. */
const YearTimeline = ({ y, coverageOf }) => {
  const t0 = Date.UTC(y.calendarYear, 0, 1);
  const span = Date.UTC(y.calendarYear + 1, 0, 1) - t0;
  const pos = (ts) => ((ts - t0) / span) * 100;
  const segs = buildSegments(y.calendarYear);
  const terms = segs.filter((s) => s.type === 'term');
  const box = (s) => ({ position: 'absolute', left: `${pos(s.start)}%`, width: `${pos(s.end) - pos(s.start)}%`, boxSizing: 'border-box' });
  const isHscYear = y.schoolYear === 12;

  return (
    <div style={{ marginTop: '22px', borderRadius: '24px', background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(167,139,250,0.18)', boxShadow: '0 22px 50px rgba(91,33,182,0.06)', padding: '20px 0 16px' }}>
      <h3 style={{ fontFamily: '"Outfit", sans-serif', fontSize: '1.2rem', color: '#1e1b4b', margin: '0 24px 14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        {y.calendarYear} · Year {y.schoolYear}
        {isHscYear && <span style={{ fontSize: '0.68rem', fontWeight: 900, color: '#92400e', background: '#fef3c7', borderRadius: '999px', padding: '2px 8px' }}>HSC year</span>}
      </h3>
      <div style={{ overflowX: 'auto', padding: '0 24px' }}>
        <div style={{ minWidth: LABEL_W + MIN_W }}>
          <Row height={32} label={<span style={{ fontSize: '0.64rem', fontWeight: 900, letterSpacing: '0.1em', color: '#8b7aa7' }}>TERMS</span>}>
            {segs.map((s) => (
              <div key={s.id} style={{
                ...box(s), top: 0, bottom: 0, display: 'grid', placeItems: 'center', borderLeft: '2px solid #fff', fontSize: '0.78rem', fontWeight: 900, color: '#fff',
                background: s.type === 'term' ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'repeating-linear-gradient(135deg, #f1f5f9, #f1f5f9 5px, #e8edf5 5px, #e8edf5 10px)',
              }}>{s.type === 'term' ? s.label : ''}</div>
            ))}
          </Row>
          <Row height={22}>
            {MONTHS.map((m, i) => (
              <div key={m} style={{ position: 'absolute', left: `${pos(Date.UTC(y.calendarYear, i, 1))}%`, paddingLeft: '6px', borderLeft: '1px solid #eef2ff', fontSize: '0.7rem', fontWeight: 800, color: '#94a3b8', lineHeight: '22px' }}>{m}</div>
            ))}
          </Row>
          {y.tracks.map((track) => (
            <Row
              key={track.course || 'all'}
              grid
              height={40}
              label={(
                <div>
                  <div style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: '0.88rem', color: HUE[track.course] || '#4f46e5', lineHeight: 1.15 }}>{track.course || `Year ${y.schoolYear}`}</div>
                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94a3b8', marginTop: '2px' }}>{track.chapters.length} chapters</div>
                </div>
              )}
            >
              {track.terms.flatMap((chapters, ti) => {
                const term = terms[ti];
                const each = (pos(term.end) - pos(term.start)) / Math.max(chapters.length, 1);
                return chapters.map((c, i) => {
                  const cov = coverageOf?.(c);
                  const tone = !cov?.covered ? ['linear-gradient(90deg, #c4b5fd, #ddd6fe)', '#4c1d95']
                    : cov.covered === cov.total ? ['linear-gradient(90deg, #0d9488, #14b8a6)', '#fff'] : ['linear-gradient(90deg, #6d28d9, #8b5cf6)', '#fff'];
                  return (
                  <div key={c.id} title={`Ch ${track.chapters.indexOf(c) + 1} · ${short(c.title)}${cov?.covered ? `\nCovered ${cov.covered}/${cov.total} topics` : ''}`} style={{
                    position: 'absolute', top: '7px', height: '26px', left: `${pos(term.start) + each * i}%`, width: `${each}%`, boxSizing: 'border-box',
                    background: tone[0], color: tone[1], borderRadius: '6px', borderRight: '1.5px solid #fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 900,
                  }}>{track.chapters.indexOf(c) + 1}</div>
                  );
                });
              })}
              {isHscYear && (
                <div style={{ ...box(terms[3]), top: '7px', height: '26px', borderRadius: '6px', background: '#fef3c7', color: '#92400e', display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 900 }}>HSC exams</div>
              )}
            </Row>
          ))}
        </div>
      </div>

      <details style={{ margin: '6px 24px 0' }}>
        <summary style={{ cursor: 'pointer', fontSize: '0.78rem', fontWeight: 800, color: '#6d28d9', padding: '6px 0' }}>Chapter names</summary>
        {y.tracks.map((track) => (
          <div key={track.course || 'all'} style={{ marginTop: '8px' }}>
            {track.course && <div style={{ fontSize: '0.74rem', fontWeight: 900, color: HUE[track.course] || '#4f46e5', marginBottom: '6px' }}>{track.course}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              {track.terms.map((chapters, ti) => (
                <div key={terms[ti].id} style={{ borderRadius: '12px', background: '#fbfaff', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.66rem', fontWeight: 900, letterSpacing: '0.1em', color: '#8b7aa7', marginBottom: '6px' }}>TERM {ti + 1}</div>
                  {chapters.map((c) => (
                    <div key={c.id} style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', lineHeight: 1.35, marginBottom: '5px' }}>{track.chapters.indexOf(c) + 1}. {short(c.title)}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </details>
    </div>
  );
};

/** Timelines for every year after this one, up to the HSC (this year is the live timeline above). */
const HscPlan = ({ plan, coverageOf }) => plan.years.slice(1).map((y) => <YearTimeline key={y.calendarYear} y={y} coverageOf={coverageOf} />);

export default HscPlan;
