import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Users } from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../../utils/lessonChanged';
import { db } from '../../firebase/config';
import { subscribeScheduleSessions, subscribeSessionHistory } from '../../services/teacherSessions';
import MeetLinkField from '../MeetLinkField';
import { PapersEditor, toUnits, papersOf, shortDate } from '../ClassPage';
import { PAPER_LIBRARY, paperKey, paperYear } from '../../data/paperLibrary';
import '../class-page.css';

// Group cards at the top of the student list: every class (sessions sharing a groupId) with 2+ students, and
// one place to see and edit all the papers it has worked through. The papers stay on each lesson's session docs
// (`papersCovered`, written by Class → Papers covered); this only reads the group's lessons and writes the same field.
const AV_COLOURS = ['#7c5cd6', '#e0752c', '#1f9d8f', '#d6456f', '#3b82c4', '#a3a02c'];
const sid = (s) => s?.studentId || s?.groupStudents?.[0]?.studentId || '';
// Names of the students who have this paper in the lesson, when not all of them do.
const whoGot = (u, p, members) => {
  const ids = u.sessions.filter((x) => (x.papersCovered || []).some((y) => paperKey(y.title) === paperKey(p.title))).map(sid);
  if (ids.length >= u.sessions.length) return null;
  return <span className="cls-muted"> · {members.filter((m) => ids.includes(m.id)).map((m) => m.name).join(', ')}</span>;
};
const WEEKDAY = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long' });


// Pick papers from the library per student. Each student has their own session doc per lesson, so a paper is recorded
// on that student's latest lesson (`papersCovered`, the field Class → Papers covered also uses). A paper counts as given to
// a student when any of their lessons has it; unticking removes it from that student's lessons only.
function PaperLibrary({ past, years, members }) {
  const [query, setQuery] = useState('');
  const [hideGiven, setHideGiven] = useState(true);
  const yearsInLibrary = useMemo(() => [...new Set(PAPER_LIBRARY.map(paperYear))].sort((a, b) => Number(a) - Number(b)).sort((a, b) => (a === '0') - (b === '0')), []);
  // The group's own year first (most common among its students); 'all' searches every year.
  const [year, setYear] = useState(() => {
    const count = {};
    years.forEach((y) => { count[y] = (count[y] || 0) + 1; });
    const best = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    return best && yearsInLibrary.includes(best) ? best : (yearsInLibrary[0] || 'all');
  });
  const [state, setState] = useState('idle');
  const mine = useMemo(() => {   // student -> their sessions, newest lesson first
    const map = new Map(members.map((m) => [m.id, []]));
    past.forEach((u) => u.sessions.forEach((s) => map.get(sid(s))?.push(s)));
    return map;
  }, [past, members]);
  const given = useMemo(() => {  // paper key -> student -> date
    const map = new Map();
    mine.forEach((list, id) => list.forEach((s) => (Array.isArray(s.papersCovered) ? s.papersCovered : []).forEach((p) => {
      const k = paperKey(p.title);
      if (!map.has(k)) map.set(k, new Map());
      const by = map.get(k);
      if (!by.has(id) || (s.date || '') > by.get(id)) by.set(id, s.date);
    })));
    return map;
  }, [mine]);
  const has = (n, id) => given.get(paperKey(n))?.has(id) || false;
  const q = paperKey(query);
  const inYear = (n) => year === 'all' || paperYear(n) === year;
  const everyone = (n) => members.every((m) => has(n, m.id));
  const rows = PAPER_LIBRARY.filter((n) => inYear(n) && (!q || paperKey(n).includes(q)) && (!hideGiven || !everyone(n)));
  const stat = (y) => { const all = PAPER_LIBRARY.filter((n) => y === 'all' || paperYear(n) === y); return `${all.filter(everyone).length}/${all.length}`; };

  // ops: [{ id, name, on }] -> one write per session doc touched.
  const apply = async (ops) => {
    const next = new Map();   // session id -> new papersCovered
    const listOf = (s) => next.get(s.id) || (Array.isArray(s.papersCovered) ? s.papersCovered : []);
    for (const { id, name, on } of ops) {
      const sessions = mine.get(id) || [];
      if (on) {
        const s = sessions[0];
        if (!s || sessions.some((x) => listOf(x).some((p) => paperKey(p.title) === paperKey(name)))) continue;
        next.set(s.id, [...listOf(s), { title: name, detail: '' }]);
      } else {
        sessions.forEach((x) => { if (listOf(x).some((p) => paperKey(p.title) === paperKey(name))) next.set(x.id, listOf(x).filter((p) => paperKey(p.title) !== paperKey(name))); });
      }
    }
    if (!next.size) return;
    setState('saving');
    try {
      const batch = writeBatch(db);
      next.forEach((papersCovered, sessionId) => batch.update(doc(db, 'sessions', sessionId), { papersCovered, classUpdatedAt: serverTimestamp(), ...lessonChanged() }));
      await Promise.race([batch.commit(), new Promise((r) => { setTimeout(r, 8000); })]);   // offline: queued, the live list already shows it
      setState('saved');
    } catch { setState('error'); }
  };
  const noLesson = members.filter((m) => !(mine.get(m.id) || []).length).map((m) => m.name);

  return (
    <>
      <p className="cls-modal-label">Give papers · {stat(year)} given to everyone</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
        {[...yearsInLibrary, 'all'].map((y) => (
          <button key={y} type="button" className={`cls-act${year === y ? ' is-on' : ''}`} aria-pressed={year === y} onClick={() => setYear(y)}
            style={year === y ? { background: '#8a70d4', color: '#fff', borderColor: '#8a70d4' } : undefined}>
            {y === 'all' ? 'All' : y === '0' ? 'Other' : `Y${y}`} <small>{stat(y)}</small>
          </button>
        ))}
      </div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the library (e.g. Ch13, Hard35, Finance)" aria-label="Search papers"
        style={{ width: '100%', padding: '8px 10px', borderRadius: 10, border: '1px solid #d9d7ee', marginBottom: 6 }} />
      <label className="cls-muted" style={{ display: 'inline-flex', gap: 8, alignItems: 'center', margin: '0 0 6px', cursor: 'pointer' }}>
        <input type="checkbox" checked={hideGiven} onChange={(e) => setHideGiven(e.target.checked)} /> Hide papers given to everyone
      </label>
      <div style={{ maxHeight: 300, overflowY: 'auto' }} role="list">
        {rows.length === 0 && <p className="cls-muted" style={{ padding: 8 }}>No papers match.</p>}
        {rows.map((n) => (
          <div key={n} role="listitem" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 2px', borderTop: '1px solid #eeecf8' }}>
            <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.25, wordBreak: 'break-word' }}>{n}</span>
            <span style={{ display: 'flex', gap: 5, flex: 'none' }}>
              {members.map((m, k) => {
                const on = has(n, m.id);
                const colour = AV_COLOURS[k % AV_COLOURS.length];
                return (
                  <button key={m.id} type="button" disabled={state === 'saving'} aria-pressed={on} aria-label={`${n}: ${m.name}`}
                    title={on ? `${m.name} · given ${shortDate(given.get(paperKey(n)).get(m.id))}` : `Give to ${m.name}`}
                    onClick={() => apply([{ id: m.id, name: n, on: !on }])}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: 0, cursor: 'pointer', fontWeight: 800, fontSize: '0.75rem', display: 'grid', placeItems: 'center',
                      color: on ? '#fff' : '#b9b2c6', background: on ? colour : '#fff', boxShadow: on ? 'none' : 'inset 0 0 0 2px #ddd5e8' }}>
                    {m.name.slice(0, 1).toUpperCase()}
                  </button>
                );
              })}
            </span>
            <button type="button" className="cls-link" disabled={state === 'saving'} style={{ flex: 'none', width: 34, textAlign: 'center' }}
              onClick={() => apply(members.map((m) => ({ id: m.id, name: n, on: !everyone(n) })))}>
              {everyone(n) ? '✓ all' : 'all'}
            </button>
          </div>
        ))}
      </div>
      <p className="cls-muted" style={{ margin: '8px 0 0' }}>
        {members.map((m, k) => <span key={m.id} style={{ marginRight: 10, whiteSpace: 'nowrap' }}><b style={{ color: AV_COLOURS[k % AV_COLOURS.length] }}>{m.name.slice(0, 1).toUpperCase()}</b> {m.name}</span>)}
      </p>
      <p className="cls-muted" role="status" style={{ marginTop: 6 }}>
        {state === 'saving' ? 'Saving…' : state === 'error' ? 'Not saved — try again.' : state === 'saved' ? 'Saved.' : 'Tick a student to give them a paper; untick to take it back.'}
        {noLesson.length > 0 && ` No lesson yet for ${noLesson.join(', ')}.`}
      </p>
    </>
  );
}

function GroupModal({ group, onClose, onSelectStudent }) {
  const [lessons, setLessons] = useState(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState('');
  const [all, setAll] = useState(false);
  useEffect(() => subscribeSessionHistory('groupId', group.id, ({ docs }) => { setLessons(toUnits(docs.filter((s) => s.attendance !== 'cancelled'))); setFailed(false); }, () => setFailed(true)), [group.id]);

  const today = new Date().toLocaleDateString('en-CA');
  const past = useMemo(() => (lessons || []).filter((u) => (u.date || '') <= today).reverse(), [lessons, today]);
  const total = past.reduce((n, u) => n + papersOf(u).length, 0);
  const shown = all ? past : past.slice(0, 8);

  return createPortal(
    <div className="cls cls--clay cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cls-modal" role="dialog" aria-modal="true" aria-label={group.title} style={{ maxWidth: 640 }}>
        <div className="cls-modal-head">
          <h3>{group.title}</h3>
          <button type="button" className="cls-x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <p className="cls-modal-label">Students</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {group.members.map((m) => (
            <button key={m.id} type="button" className="cls-act" onClick={() => { onClose(); onSelectStudent(m.id); }}>{m.name}</button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}><MeetLinkField uids={group.members.map((m) => m.id)} /></div>
        {lessons && <PaperLibrary past={past} years={group.years} members={group.members} />}
        <p className="cls-modal-label">Papers done{total ? ` · ${total}` : ''}</p>
        {failed ? <p className="cls-muted">Couldn’t load lessons. Close and open this card again.</p>
          : !lessons ? <p className="cls-muted">Loading…</p>
            : past.length === 0 ? <p className="cls-muted">No lessons yet.</p> : (
              <ul className="cls-record">
                {shown.map((u) => (
                  <li key={u.key} style={{ display: 'block' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                      <span className="cls-muted">{shortDate(u.date)}</span>
                      <button type="button" className="cls-link" onClick={() => setEditing(editing === u.key ? '' : u.key)}>
                        {editing === u.key ? 'Close' : papersOf(u).length ? 'Edit' : '+ Add papers'}
                      </button>
                    </div>
                    {editing === u.key
                      ? <PapersEditor unit={u} />
                      : papersOf(u).length > 0 && (
                        <ul>{papersOf(u).map((p, i) => <li key={i}>{p.title}{p.detail ? <span className="cls-muted"> · {p.detail}</span> : null}{whoGot(u, p, group.members)}</li>)}</ul>
                      )}
                  </li>
                ))}
              </ul>
            )}
        {past.length > 8 && <button type="button" className="cls-link" onClick={() => setAll((v) => !v)}>{all ? 'Show recent only' : `Show all ${past.length} lessons`}</button>}
      </div>
    </div>,
    document.body,
  );
}

export default function GroupCards({ students = [], onSelectStudent }) {
  const [sessions, setSessions] = useState(null);
  const [openId, setOpenId] = useState('');
  useEffect(() => subscribeScheduleSessions(({ docs }) => setSessions(docs), () => setSessions([])), []);

  const groups = useMemo(() => {
    const byId = new Map();
    (sessions || []).forEach((s) => {
      if (!s.groupId || s.attendance === 'cancelled') return;
      if (!byId.has(s.groupId)) byId.set(s.groupId, []);
      byId.get(s.groupId).push(s);
    });
    const nameOf = (id, fallback) => students.find((x) => x.id === id)?.name || fallback || 'Student';
    return [...byId.entries()].map(([id, list]) => {
      const latest = [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
      const ids = [...new Set(list.map(sid).filter(Boolean))];
      if (ids.length < 2) return null;
      const members = ids.map((m) => ({ id: m, name: nameOf(m, list.find((s) => sid(s) === m)?.studentName).split(/\s+/)[0] })).sort((a, b) => a.name.localeCompare(b.name));
      return { id, members, years: ids.map((m) => (String(students.find((x) => x.id === m)?.level || students.find((x) => x.id === m)?.year || '').match(/\d+/) || [''])[0]).filter(Boolean), latest, title: `${WEEKDAY(latest.date)} ${latest.startTime || ''} group`.replace(/\s+/g, ' ').trim() };
    }).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
  }, [sessions, students]);

  if (groups.length === 0) return null;
  const open = groups.find((g) => g.id === openId);
  return (
    <>
      <div className="student-list-grid" style={{ marginBottom: 14 }}>
        {groups.map((g) => (
          <button key={g.id} type="button" className="app-panel student-card" onClick={() => setOpenId(g.id)}
            style={{ textAlign: 'left', padding: '16px 18px', borderRadius: 22, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6, border: '1px solid #ddd6fe', background: '#faf5ff' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#4c1d95' }}><Users size={18} />{g.title}</span>
            <span style={{ fontSize: '0.85rem', color: '#6d6a85' }}>{g.members.length} students · {g.members.map((m) => m.name).join(', ')}</span>
          </button>
        ))}
      </div>
      {open && <GroupModal group={open} onClose={() => setOpenId('')} onSelectStudent={onSelectStudent} />}
    </>
  );
}
