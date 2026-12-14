import { useEffect, useMemo, useRef, useState } from 'react';
import { addTeachingDays, expectedByToday, paceNeeded, toIso, yearRows, yearStatusOf } from '../utils/hscPlan';

/**
 * Road to HSC: one bar per school year from now to Year 12.
 * The teacher (editable) drags a year's right handle — or types a date — to set when it should be
 * finished; later years slide with it. Green fill = chapters covered in lessons (never edited by hand).
 * The dark tick = where the plan expects the student today.
 */

const DAY = 86400000;
const LABEL_W = 150;
const MIN_W = 900;
const STATUS = {
  behind: { text: 'Behind plan', bg: '#fee2e2', fg: '#b91c1c' },
  ahead: { text: 'Ahead of plan', bg: '#ccfbf1', fg: '#0f766e' },
  on: { text: 'On plan', bg: '#ede9fe', fg: '#5b21b6' },
  done: { text: 'Finished', bg: '#ccfbf1', fg: '#0f766e' },
  later: { text: 'Not started', bg: '#f1f5f9', fg: '#64748b' },
};
const fmt = (ts, year = false) => new Date(ts).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const isoUtc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const weeksText = (days) => { const w = Math.round(days / 7); return `${w} wk${w === 1 ? '' : 's'}`; };
const yearLabel = (r) => `Year ${r.schoolYear}${r.tracks.length === 1 && r.tracks[0].course ? ` · ${r.tracks[0].course}` : ''}`;

const HscRoadmap = ({ plan, deadlines = {}, isDone, today, paceDays, editable = false, onSave }) => {
  const [draft, setDraft] = useState(null);       // { [schoolYear]: iso } while the teacher edits
  const [saving, setSaving] = useState(false);
  const trackRef = useRef(null);
  const rows = useMemo(() => yearRows(plan, draft || deadlines || {}), [plan, draft, deadlines]);
  const done = useMemo(() => rows.map((r) => r.chapters.filter((c) => isDone(c)).length), [rows, isDone]);

  // Estimated finish of each year at the student's own pace, chained year after year.
  const estimates = useMemo(() => (!paceDays ? [] : rows.reduce((acc, r, i) => {
    const cursor = i === 0 ? today : acc[i - 1] + DAY;
    const left = r.chapters.length - done[i];
    const from = Math.max(cursor, r.start);
    acc.push(left > 0 ? addTeachingDays(from, left * paceDays) : (i === 0 ? today : from));
    return acc;
  }, [])), [rows, done, today, paceDays]);


  const first = rows[0]?.calendarYear ?? new Date(today).getUTCFullYear();
  const last = Math.max(plan.hscYear, ...rows.map((r) => new Date(r.deadline).getUTCFullYear()));
  const t0 = Date.UTC(first, 0, 1);
  const t1 = Date.UTC(last + 1, 0, 1);
  const pos = (ts) => ((ts - t0) / (t1 - t0)) * 100;
  const fromX = (clientX) => {
    const r = trackRef.current.getBoundingClientRect();
    return t0 + Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * (t1 - t0);
  };

  // Move year i's deadline; later years slide by the same amount.
  const moveDeadline = (i, ts) => {
    const target = Math.max(rows[i].start + 28 * DAY, Math.round(ts / DAY) * DAY);
    const delta = target - rows[i].deadline;
    const next = {};
    rows.forEach((r, k) => { next[r.schoolYear] = toIso(k < i ? r.deadline : r.deadline + delta); });
    setDraft(next);
  };

  const dragRef = useRef(null);
  useEffect(() => {
    const move = (e) => { if (dragRef.current != null) moveDeadline(dragRef.current, fromX(e.clientX)); };
    const up = () => { dragRef.current = null; };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  });

  const save = async () => {
    setSaving(true);
    try { await onSave?.(draft); setDraft(null); } finally { setSaving(false); }
  };
  const reset = () => {
    const next = {};
    setDraft(Object.keys(deadlines || {}).length ? next : null);
  };

  const hscStart = Date.UTC(plan.hscYear, 9, 12);
  const hscEnd = Date.UTC(plan.hscYear, 10, 8);
  const years = [];
  for (let y = first; y <= last; y++) years.push(y);

  return (
    <div style={{ marginTop: '22px', borderRadius: '24px', background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(167,139,250,0.18)', boxShadow: '0 22px 50px rgba(91,33,182,0.06)', padding: '20px 0 18px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', padding: '0 24px', marginBottom: '14px' }}>
        <div>
          <h3 style={{ fontFamily: '"Outfit", sans-serif', fontSize: '1.2rem', color: '#1e1b4b', margin: 0 }}>Road to HSC {plan.hscYear}</h3>
          <div style={{ fontSize: '0.84rem', color: '#6d6a85', fontWeight: 600, marginTop: '2px' }}>
            {editable
              ? 'Drag a year’s handle (or type a date) to set when it should be finished. Later years move with it.'
              : 'Green = covered in your lessons. The dark tick = where the plan expects you today.'}
          </div>
        </div>
        {editable && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={reset} disabled={saving} style={btn(false)}>Reset to default dates</button>
            <button type="button" onClick={save} disabled={!draft || saving} style={{ ...btn(true), opacity: draft ? 1 : 0.5 }}>{saving ? 'Saving…' : 'Save plan'}</button>
          </div>
        )}
      </div>

      <div style={{ overflowX: 'auto', padding: '0 24px' }}>
        <div style={{ minWidth: LABEL_W + MIN_W }}>
          <Row label={null} height={30}>
            {years.map((y) => (
              <div key={y} style={{
                position: 'absolute', top: 0, bottom: 0, left: `${pos(Date.UTC(y, 0, 1))}%`, width: `${pos(Date.UTC(y + 1, 0, 1)) - pos(Date.UTC(y, 0, 1))}%`,
                background: y % 2 ? 'linear-gradient(135deg, #7c3aed, #8b5cf6)' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                borderLeft: '2px solid #fff', boxSizing: 'border-box', display: 'grid', placeItems: 'center', color: '#fff', fontSize: '0.78rem', fontWeight: 900,
              }}>{y}</div>
            ))}
            <TodayLine left={pos(today + DAY / 2)} />
          </Row>

          {rows.map((r, i) => {
            const total = r.chapters.length;
            const fill = total ? (done[i] / total) * 100 : 0;
            const expect = expectedByToday(r, today);
            const tick = total && today >= r.start && today <= r.deadline ? (expect / total) * 100 : null;
            return (
              <Row
                key={r.schoolYear}
                height={58}
                grid
                trackRef={i === 0 ? trackRef : undefined}
                label={(
                  <div>
                    <div style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: '0.88rem', color: '#5b21b6', lineHeight: 1.15 }}>{yearLabel(r)}</div>
                    <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94a3b8', marginTop: '2px' }}>{done[i]} / {total} chapters</div>
                  </div>
                )}
              >
                <div style={{
                  position: 'absolute', top: '14px', height: '30px', left: `${pos(r.start)}%`, width: `${pos(r.deadline + DAY) - pos(r.start)}%`,
                  borderRadius: '9px', background: '#ede9fe', border: '1.5px solid #c4b5fd', boxSizing: 'border-box',
                }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${fill}%`, borderRadius: fill >= 100 ? '8px' : '8px 0 0 8px', background: 'linear-gradient(90deg, #0d9488, #14b8a6)' }} />
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 900, color: fill > 55 ? '#fff' : '#4c1d95', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                    {done[i] ? `${done[i]} / ${total}` : `${total} chapters`}
                  </div>
                  {tick != null && <div title={`Plan today: ${expect.toFixed(1)} chapters`} style={{ position: 'absolute', top: '-5px', bottom: '-5px', left: `calc(${tick}% - 1.5px)`, width: '3px', borderRadius: '2px', background: '#1e1b4b' }} />}
                  <div style={{ position: 'absolute', top: '-15px', right: '-40px', width: '80px', textAlign: 'center', fontSize: '0.62rem', fontWeight: 900, color: editable ? '#7c3aed' : '#64748b', whiteSpace: 'nowrap' }}>
                    {fmt(r.deadline)}
                  </div>
                  {editable && (
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label={`${yearLabel(r)} finish date`}
                      aria-valuetext={fmt(r.deadline, true)}
                      onPointerDown={(e) => { e.preventDefault(); dragRef.current = i; }}
                      onKeyDown={(e) => {
                        const d = { ArrowLeft: -7, ArrowRight: 7 }[e.key];
                        if (!d) return;
                        e.preventDefault();
                        moveDeadline(i, r.deadline + d * DAY);
                      }}
                      style={{ position: 'absolute', right: '-8px', top: '-7px', bottom: '-7px', width: '14px', borderRadius: '6px', background: '#fff', border: '2.5px solid #7c3aed', cursor: 'ew-resize', touchAction: 'none', zIndex: 4 }}
                    />
                  )}
                </div>
                {r.schoolYear === 12 && (
                  <div style={{ position: 'absolute', top: '14px', height: '30px', left: `${pos(hscStart)}%`, width: `${pos(hscEnd) - pos(hscStart)}%`, borderRadius: '9px', background: '#fef3c7', color: '#92400e', display: 'grid', placeItems: 'center', fontSize: '0.68rem', fontWeight: 900 }}>HSC</div>
                )}
                <TodayLine left={pos(today + DAY / 2)} />
              </Row>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '10px', padding: '0 24px', marginTop: '14px' }}>
        {rows.map((r, i) => {
          const st = STATUS[yearStatusOf(r, done[i], today)];
          const late = estimates[i] - r.deadline;
          const pace = paceNeeded(r, done[i], today);
          const tooFast = editable && pace > 0 && (paceDays ? pace * 7 < paceDays * 0.6 : pace < 1) && today < r.start;
          return (
            <div key={r.schoolYear} style={{ borderRadius: '16px', background: '#fbfaff', padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <b style={{ fontFamily: '"Outfit", sans-serif', color: '#1e1b4b' }}>{yearLabel(r)}{r.schoolYear === 12 ? ' → HSC' : ''}</b>
                <span style={{ fontSize: '0.68rem', fontWeight: 900, borderRadius: '999px', padding: '3px 9px', background: st.bg, color: st.fg, whiteSpace: 'nowrap' }}>{st.text}</span>
              </div>
              {editable ? (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', fontSize: '0.76rem', fontWeight: 800, color: '#6d6a85' }}>
                  Finish by
                  <input
                    type="date"
                    value={toIso(r.deadline)}
                    onChange={(e) => { if (e.target.value) moveDeadline(i, isoUtc(e.target.value)); }}
                    style={{ border: '1.5px solid #ddd6fe', borderRadius: '9px', padding: '4px 8px', fontWeight: 800, color: '#1e1b4b', fontFamily: 'inherit' }}
                  />
                </label>
              ) : (
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#6d6a85', marginTop: '6px' }}>Plan: finish by {fmt(r.deadline, true)}</div>
              )}
              {estimates[i] != null && done[i] < r.chapters.length && (
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6d6a85', marginTop: '4px' }}>
                  At {editable ? 'the student’s' : 'your'} pace: {fmt(estimates[i], true)}{' '}
                  <b style={{ color: late > 7 * DAY ? '#b91c1c' : '#0f766e' }}>
                    {Math.abs(late) < 7 * DAY ? '(on time)' : late > 0 ? `(${weeksText(late / DAY)} late)` : `(${weeksText(-late / DAY)} early)`}
                  </b>
                </div>
              )}
              {editable && pace > 0 && (
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: tooFast ? '#b91c1c' : '#94a3b8', marginTop: '4px' }}>
                  {tooFast ? '⚠ ' : ''}Needs 1 chapter / {pace.toFixed(1)} wks{tooFast ? ' — much faster than usual' : ''}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const btn = (primary) => ({
  border: 0, borderRadius: '12px', padding: '9px 14px', fontWeight: 900, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit',
  background: primary ? '#7c3aed' : '#ede9fe', color: primary ? '#fff' : '#5b21b6',
});

const TodayLine = ({ left }) => (
  <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${left}%`, width: '2px', background: '#ef4444', opacity: 0.75, zIndex: 3, pointerEvents: 'none' }} />
);

const Row = ({ label, height, grid = false, trackRef, children }) => (
  <div style={{ display: 'flex', marginBottom: grid ? '6px' : '4px' }}>
    <div style={{ width: LABEL_W, flexShrink: 0, display: 'flex', alignItems: 'center', position: 'sticky', left: 0, zIndex: 5, background: '#fff', paddingRight: '8px' }}>{label}</div>
    <div ref={trackRef} style={{ position: 'relative', flex: 1, height, minWidth: MIN_W, borderRadius: grid ? '10px' : 0, background: grid ? '#fbfaff' : 'transparent' }}>{children}</div>
  </div>
);

export default HscRoadmap;
