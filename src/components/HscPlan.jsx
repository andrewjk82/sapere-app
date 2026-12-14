const HUE = { Advanced: '#7c3aed', Standard: '#059669', 'Extension 1': '#0284c7', 'Extension 2': '#d97706' };
const short = (title) => title.replace(/^Chapter\s*\d+\s*[:.-]\s*/i, '');

/** "Road to HSC": one row per calendar year, four term columns. This year is detailed in the timeline above. */
const HscPlan = ({ plan }) => (
  <div style={{ marginTop: '22px', borderRadius: '24px', background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(167,139,250,0.18)', boxShadow: '0 22px 50px rgba(91,33,182,0.06)', padding: '20px 24px' }}>
    <h3 style={{ fontFamily: '"Outfit", sans-serif', fontSize: '1.2rem', color: '#1e1b4b', margin: 0 }}>Road to HSC {plan.hscYear}</h3>
    <div style={{ fontSize: '0.84rem', color: '#6d6a85', fontWeight: 600, margin: '2px 0 8px' }}>
      Year {plan.schoolYear} now. Later years show the planned order of chapters, term by term.
    </div>
    {plan.years.map((y, i) => (
      <details key={y.calendarYear} open={i === 1 || y.schoolYear === 12} style={{ borderTop: '1px solid #eef2ff', padding: '12px 0' }}>
        <summary style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: '1.05rem', color: '#1e1b4b' }}>{y.calendarYear}</span>
          <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#4f46e5' }}>Year {y.schoolYear}</span>
          <span style={{ fontWeight: 700, fontSize: '0.76rem', color: '#94a3b8' }}>
            {y.tracks.map((t) => `${t.course ? `${t.course} ` : ''}${t.chapters.length} chapters`).join(' · ') || 'No chapters yet'}
          </span>
          {i === 0 && <span style={{ fontSize: '0.68rem', fontWeight: 900, color: '#fff', background: '#7c3aed', borderRadius: '999px', padding: '2px 8px' }}>This year</span>}
          {y.schoolYear === 12 && <span style={{ fontSize: '0.68rem', fontWeight: 900, color: '#92400e', background: '#fef3c7', borderRadius: '999px', padding: '2px 8px' }}>HSC year</span>}
        </summary>
        {y.tracks.map((track) => (
          <div key={track.course || 'all'} style={{ marginTop: '10px' }}>
            {track.course && <div style={{ fontSize: '0.74rem', fontWeight: 900, color: HUE[track.course] || '#4f46e5', marginBottom: '6px' }}>{track.course}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              {[0, 1, 2, 3].map((term) => (
                <div key={term} style={{ borderRadius: '12px', background: '#fbfaff', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.66rem', fontWeight: 900, letterSpacing: '0.1em', color: '#8b7aa7', marginBottom: '6px' }}>TERM {term + 1}</div>
                  {term === 3 && y.schoolYear === 12 ? (
                    <div style={{ fontSize: '0.78rem', fontWeight: 900, color: '#92400e' }}>HSC exams</div>
                  ) : (
                    track.terms[term].map((c) => (
                      <div key={c.id} style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', lineHeight: 1.35, marginBottom: '5px' }}>{short(c.title)}</div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </details>
    ))}
  </div>
);

export default HscPlan;
