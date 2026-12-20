import { useEffect, useMemo, useRef, useState } from 'react';
import { addTeachingDays, expectedByToday, hscExamStart, paceNeeded, pastPaperBlock, stageOptions, toIso, yearRows, yearStatusOf } from '../utils/hscPlan';
import { textbookFor } from '../constants/textbooks';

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

const HscRoadmap = ({ plan: savedPlan, buildPlan, deadlines = {}, starts = {}, isDone, today, paceDays, editable = false, onSave }) => {
  const [draft, setDraft] = useState(null);       // { deadlines, starts, stages? } while the teacher edits
  // Year 11/12 stages (courses) on screen: the teacher's unsaved choice, else what the saved plan uses.
  const draftStages = draft?.stages;
  const plan = useMemo(() => (draftStages && buildPlan ? buildPlan(draftStages) : savedPlan), [draftStages, buildPlan, savedPlan]);
  const stagesNow = useMemo(() => Object.fromEntries(plan.years.filter((y) => y.schoolYear >= 11)
    .map((y) => [y.schoolYear, y.tracks.map((t) => t.course).filter(Boolean)])), [plan]);
  const [saving, setSaving] = useState(false);
  const trackRef = useRef(null);
  const rows = useMemo(() => (draft ? yearRows(plan, draft.deadlines, draft.starts) : yearRows(plan, deadlines || {}, starts || {})), [plan, draft, deadlines, starts]);
  const [dragging, setDragging] = useState(null); // `${i}:start|end` while a handle is held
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

  // Current dates of every year, so an edit keeps the rest as they are on screen.
  const snapshot = () => {
    const d = {}; const st = {};
    rows.forEach((r) => { d[r.key] = toIso(r.deadline); st[r.key] = toIso(r.start); });
    return { deadlines: d, starts: st, stages: draft?.stages };
  };
  const snapDay = (ts) => Math.round(ts / DAY) * DAY;

  // Move a stage's finish date; every later school year (start and finish) slides by the same amount.
  const moveDeadline = (i, ts) => {
    const target = Math.max(rows[i].start + 28 * DAY, snapDay(ts));
    const delta = target - rows[i].deadline;
    const next = snapshot();
    next.deadlines[rows[i].key] = toIso(target);
    rows.forEach((r) => {
      if (r.schoolYear <= rows[i].schoolYear) return;
      next.deadlines[r.key] = toIso(r.deadline + delta);
      next.starts[r.key] = toIso(r.start + delta);
    });
    setDraft(next);
  };

  // Add or remove a Year 11/12 course stage (e.g. Extension 1 next to Advanced).
  const setStages = (schoolYear, list) => {
    const next = snapshot();
    next.stages = { ...stagesNow, ...(draft?.stages || {}), [schoolYear]: list };
    setDraft(next);
  };

  // Move year i's start date (its finish stays put).
  const moveStart = (i, ts) => {
    const next = snapshot();
    next.starts[rows[i].key] = toIso(Math.min(rows[i].deadline - 28 * DAY, snapDay(ts)));
    setDraft(next);
  };

  const dragRef = useRef(null);
  useEffect(() => {
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (d.edge === 'start') moveStart(d.i, fromX(e.clientX)); else moveDeadline(d.i, fromX(e.clientX));
    };
    const up = () => { dragRef.current = null; setDragging(null); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  });
  const grab = (i, edge) => (e) => { e.preventDefault(); dragRef.current = { i, edge }; setDragging(`${i}:${edge}`); };
  const nudge = (i, edge, r) => (e) => {
    const d = { ArrowLeft: -7, ArrowRight: 7 }[e.key];
    if (!d) return;
    e.preventDefault();
    if (edge === 'start') moveStart(i, r.start + d * DAY); else moveDeadline(i, r.deadline + d * DAY);
  };

  const save = async () => {
    setSaving(true);
    try { await onSave?.({ ...draft, stages: draft.stages || stagesNow }); setDraft(null); } finally { setSaving(false); }
  };
  const hasSaved = Object.keys(deadlines || {}).length > 0 || Object.keys(starts || {}).length > 0;
  const reset = () => setDraft(hasSaved ? { deadlines: {}, starts: {}, stages: draft?.stages } : null);
  const papers = pastPaperBlock(rows, plan.hscYear);

  const hscStart = hscExamStart(plan.hscYear);
  const hscEnd = Date.UTC(plan.hscYear, 10, 8);
  const years = [];
  for (let y = first; y <= last; y++) years.push(y);

  return (
    <div className="hr-root" style={{ marginTop: '22px', borderRadius: '24px', background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(167,139,250,0.18)', boxShadow: '0 22px 50px rgba(91,33,182,0.06)', padding: '20px 0 18px' }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', padding: '0 24px', marginBottom: '14px' }}>
        <div>
          <h3 style={{ fontFamily: '"Outfit", sans-serif', fontSize: '1.2rem', color: '#1e1b4b', margin: 0 }}>Road to HSC {plan.hscYear}</h3>
          <div style={{ fontSize: '0.84rem', color: '#6d6a85', fontWeight: 600, marginTop: '2px' }}>
            {editable
              ? 'Drag the handles (or type dates) to set when each year starts and finishes. Moving a finish date moves the later years too.'
              : 'Green = covered in your lessons. The dark tick = where the plan expects you today.'}
          </div>
        </div>
        {editable && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={reset} disabled={saving} style={btn(false)}>Reset to default dates</button>
            <button type="button" className={draft ? 'hr-save is-dirty' : 'hr-save'} onClick={save} disabled={!draft || saving} style={{ ...btn(true), opacity: draft ? 1 : 0.5 }}>{saving ? 'Saving…' : 'Save plan'}</button>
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
                key={r.key}
                height={58}
                grid
                trackRef={i === 0 ? trackRef : undefined}
                label={(
                  <div>
                    <div style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: '0.88rem', color: '#5b21b6', lineHeight: 1.15 }}>{yearLabel(r)}</div>
                    <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94a3b8', marginTop: '2px' }}>{done[i]} / {total} chapters</div>
                    {textbookFor(`Year ${r.schoolYear}`, r.course) && <div style={{ fontSize: '0.58rem', fontWeight: 700, color: '#64748b', marginTop: '1px', lineHeight: 1.2 }}>{textbookFor(`Year ${r.schoolYear}`, r.course)}</div>}
                  </div>
                )}
              >
                <div
                  className={`hr-bar${dragging?.startsWith(`${i}:`) ? ' is-held' : ''}`}
                  style={{ '--d': `${i * 110}ms`, left: `${pos(r.start)}%`, width: `${pos(r.deadline + DAY) - pos(r.start)}%` }}
                >
                  <div className="hr-fill" style={{ '--d': `${i * 110 + 380}ms`, width: `${fill}%`, borderRadius: fill >= 100 ? '8px' : '8px 0 0 8px' }} />
                  <div className="hr-txt" style={{ color: fill > 55 ? '#fff' : '#4c1d95' }}>
                    {done[i] ? `${done[i]} / ${total}` : `${total} chapters`}
                  </div>
                  {tick != null && <div className="hr-tick" title={`Plan today: ${expect.toFixed(1)} chapters`} style={{ '--d': `${i * 110 + 900}ms`, left: `calc(${tick}% - 1.5px)` }} />}
                  {editable && <div className="hr-date hr-date--start">{fmt(r.start)}</div>}
                  <div className="hr-date hr-date--end" style={{ color: editable ? '#7c3aed' : '#64748b' }}>{fmt(r.deadline)}</div>
                  {editable && ['start', 'end'].map((edge) => (
                    <div
                      key={edge}
                      className={`hr-handle hr-handle--${edge}`}
                      role="slider"
                      tabIndex={0}
                      aria-label={`${yearLabel(r)} ${edge === 'start' ? 'start' : 'finish'} date`}
                      aria-valuetext={fmt(edge === 'start' ? r.start : r.deadline, true)}
                      onPointerDown={grab(i, edge)}
                      onKeyDown={nudge(i, edge, r)}
                    />
                  ))}
                </div>
                <TodayLine left={pos(today + DAY / 2)} />
              </Row>
            );
          })}

          {papers && (
            <Row
              height={58}
              grid
              label={(
                <div>
                  <div style={{ fontFamily: '"Outfit", sans-serif', fontWeight: 900, fontSize: '0.88rem', color: '#b45309', lineHeight: 1.15 }}>Past papers</div>
                  <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#94a3b8', marginTop: '2px' }}>{papers.weeks} weeks before the HSC</div>
                </div>
              )}
            >
              {papers.end > papers.start && (
                <div className="hr-bar hr-bar--papers" style={{ '--d': `${rows.length * 110}ms`, left: `${pos(papers.start)}%`, width: `${pos(papers.end + DAY) - pos(papers.start)}%` }}>
                  <div className="hr-txt" style={{ color: '#92400e' }}>HSC past papers</div>
                </div>
              )}
              <div className="hr-bar hr-bar--hsc" style={{ '--d': `${rows.length * 110 + 120}ms`, left: `${pos(hscStart)}%`, width: `${pos(hscEnd) - pos(hscStart)}%` }}>
                <div className="hr-txt" style={{ color: '#fff' }}>HSC</div>
              </div>
              <TodayLine left={pos(today + DAY / 2)} />
            </Row>
          )}
        </div>
      </div>

      {editable && Object.keys(stagesNow).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 22px', padding: '12px 24px 0' }}>
          {Object.entries(stagesNow).map(([year, list]) => {
            const options = stageOptions(Number(year)).filter((c) => !list.includes(c));
            return (
              <div key={year} style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.62rem', fontWeight: 900, letterSpacing: '0.12em', color: '#8b7aa7' }}>YEAR {year} STAGES</span>
                {list.map((c) => (
                  <span key={c} className="hr-chip">
                    {c}
                    {list.length > 1 && (
                      <button type="button" aria-label={`Remove ${c} from Year ${year}`} onClick={() => setStages(Number(year), list.filter((x) => x !== c))}>×</button>
                    )}
                  </span>
                ))}
                {options.length > 0 && (
                  <select
                    className="hr-input"
                    aria-label={`Add a stage to Year ${year}`}
                    value=""
                    onChange={(e) => { if (e.target.value) setStages(Number(year), [...list, e.target.value].sort((a, b) => stageOptions(Number(year)).indexOf(a) - stageOptions(Number(year)).indexOf(b))); }}
                  >
                    <option value="">+ Add stage</option>
                    {options.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '10px', padding: '0 24px', marginTop: '14px' }}>
        {rows.map((r, i) => {
          const st = STATUS[yearStatusOf(r, done[i], today)];
          const late = estimates[i] - r.deadline;
          const pace = paceNeeded(r, done[i], today);
          const tooFast = editable && pace > 0 && (paceDays ? pace * 7 < paceDays * 0.6 : pace < 1) && today < r.start;
          return (
            <div key={r.key} className="hr-card" style={{ '--d': `${i * 90 + 500}ms` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <b style={{ fontFamily: '"Outfit", sans-serif', color: '#1e1b4b' }}>{yearLabel(r)}</b>
                <span key={st.text} className="hr-pill" style={{ background: st.bg, color: st.fg }}>{st.text}</span>
              </div>
              {editable ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', alignItems: 'center', gap: '6px 8px', marginTop: '8px', fontSize: '0.76rem', fontWeight: 800, color: '#6d6a85' }}>
                  <label htmlFor={`hr-s-${r.key}`}>Start</label>
                  <input id={`hr-s-${r.key}`} className="hr-input" type="date" value={toIso(r.start)} onChange={(e) => { if (e.target.value) moveStart(i, isoUtc(e.target.value)); }} />
                  <label htmlFor={`hr-e-${r.key}`}>Finish by</label>
                  <input id={`hr-e-${r.key}`} className="hr-input" type="date" value={toIso(r.deadline)} onChange={(e) => { if (e.target.value) moveDeadline(i, isoUtc(e.target.value)); }} />
                </div>
              ) : (
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#6d6a85', marginTop: '6px' }}>Plan: {fmt(r.start)} – {fmt(r.deadline, true)}</div>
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
        {papers && (
          <div className="hr-card" style={{ '--d': `${rows.length * 90 + 500}ms`, background: '#fffbeb' }}>
            <b style={{ fontFamily: '"Outfit", sans-serif', color: '#92400e' }}>Past papers → HSC</b>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#6d6a85', marginTop: '6px' }}>
              {papers.weeks > 0
                ? `${fmt(papers.start)} – ${fmt(papers.end, true)} · ${papers.weeks} weeks of past papers`
                : 'No time left for past papers — finish Year 12 earlier.'}
            </div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#92400e', marginTop: '4px' }}>HSC exams from {fmt(hscExamStart(plan.hscYear), true)}</div>
          </div>
        )}
      </div>
    </div>
  );
};

// One orchestrated entrance: the years draw in left to right, then progress fills, then the plan ticks drop in.
// Handles grow when touched; a held bar lifts. Everything is off with reduced motion.
const CSS = `
.hr-bar--papers{background:repeating-linear-gradient(135deg,#fef3c7 0 8px,#fde68a 8px 16px);border-color:#fcd34d}
.hr-bar--hsc{background:linear-gradient(135deg,#f59e0b,#d97706);border-color:#d97706}
.hr-chip{display:inline-flex;align-items:center;gap:4px;font-size:.74rem;font-weight:900;color:#5b21b6;background:#ede9fe;border-radius:999px;padding:4px 10px}
.hr-chip button{border:0;background:transparent;color:#7c3aed;font-weight:900;font-size:.9rem;line-height:1;cursor:pointer;padding:0 0 0 2px}
.hr-bar{position:absolute;top:14px;height:30px;border-radius:9px;background:#ede9fe;border:1.5px solid #c4b5fd;box-sizing:border-box;transition:box-shadow .2s ease,transform .2s ease}
.hr-bar.is-held{box-shadow:0 10px 24px rgba(124,58,237,.28);transform:translateY(-2px);z-index:6}
.hr-fill{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#0d9488,#14b8a6);transition:width .6s cubic-bezier(.22,1,.36,1)}
.hr-txt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:900;white-space:nowrap;overflow:hidden}
.hr-tick{position:absolute;top:-5px;bottom:-5px;width:3px;border-radius:2px;background:#1e1b4b}
.hr-date{position:absolute;top:-15px;width:80px;text-align:center;font-size:.62rem;font-weight:900;white-space:nowrap;pointer-events:none}
.hr-date--end{right:-40px}.hr-date--start{left:-40px;color:#7c3aed}
.hr-handle{position:absolute;top:-7px;bottom:-7px;width:14px;border-radius:6px;background:#fff;border:2.5px solid #7c3aed;cursor:ew-resize;touch-action:none;z-index:4;transition:transform .18s cubic-bezier(.34,1.56,.64,1),box-shadow .18s ease,background .18s ease}
.hr-handle--end{right:-8px}.hr-handle--start{left:-8px;border-color:#a78bfa}
.hr-handle:hover,.hr-bar.is-held .hr-handle{transform:scaleY(1.18) scaleX(1.12);box-shadow:0 0 0 5px rgba(124,58,237,.16)}
.hr-handle:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
.hr-card{border-radius:16px;background:#fbfaff;padding:12px 14px;transition:background .2s ease}
.hr-card:hover{background:#f5f3ff}
.hr-pill{font-size:.68rem;font-weight:900;border-radius:999px;padding:3px 9px;white-space:nowrap}
.hr-input{border:1.5px solid #ddd6fe;border-radius:9px;padding:4px 8px;font-weight:800;color:#1e1b4b;font-family:inherit;min-width:0;transition:border-color .15s ease}
.hr-input:focus{outline:none;border-color:#7c3aed}
@media (prefers-reduced-motion:no-preference){
  .hr-bar{animation:hrDraw .7s cubic-bezier(.22,1,.36,1) var(--d,0ms) both}
  .hr-fill{animation:hrGrow .9s cubic-bezier(.22,1,.36,1) var(--d,0ms) both}
  .hr-tick{animation:hrDrop .45s cubic-bezier(.34,1.56,.64,1) var(--d,0ms) both}
  .hr-card{animation:hrUp .5s cubic-bezier(.22,1,.36,1) var(--d,0ms) both}
  .hr-pill{animation:hrPop .35s cubic-bezier(.34,1.56,.64,1) both}
  .hr-today{animation:hrPulse 2.4s ease-in-out infinite}
  .hr-save.is-dirty{animation:hrNudge .5s cubic-bezier(.34,1.56,.64,1)}
}
@keyframes hrDraw{from{clip-path:inset(0 100% 0 0 round 9px);opacity:.4}to{clip-path:inset(-20px -60px -20px -60px);opacity:1}}
@keyframes hrGrow{from{transform:scaleX(0);transform-origin:left}to{transform:scaleX(1);transform-origin:left}}
@keyframes hrDrop{from{transform:translateY(-10px);opacity:0}to{transform:none;opacity:1}}
@keyframes hrUp{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}
@keyframes hrPop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
@keyframes hrPulse{50%{opacity:.35}}
@keyframes hrNudge{0%{transform:scale(1)}50%{transform:scale(1.06)}100%{transform:scale(1)}}
`;

const btn = (primary) => ({
  border: 0, borderRadius: '12px', padding: '9px 14px', fontWeight: 900, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit',
  background: primary ? '#7c3aed' : '#ede9fe', color: primary ? '#fff' : '#5b21b6',
});

const TodayLine = ({ left }) => (
  <div className="hr-today" style={{ position: 'absolute', top: 0, bottom: 0, left: `${left}%`, width: '2px', background: '#ef4444', opacity: 0.75, zIndex: 3, pointerEvents: 'none' }} />
);

const Row = ({ label, height, grid = false, trackRef, children }) => (
  <div style={{ display: 'flex', marginBottom: grid ? '6px' : '4px' }}>
    <div style={{ width: LABEL_W, flexShrink: 0, display: 'flex', alignItems: 'center', position: 'sticky', left: 0, zIndex: 5, background: '#fff', paddingRight: '8px' }}>{label}</div>
    <div ref={trackRef} style={{ position: 'relative', flex: 1, height, minWidth: MIN_W, borderRadius: grid ? '10px' : 0, background: grid ? '#fbfaff' : 'transparent' }}>{children}</div>
  </div>
);

export default HscRoadmap;
