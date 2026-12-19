import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Users } from 'lucide-react';
import { subscribeScheduleSessions, subscribeSessionHistory } from '../../services/teacherSessions';
import { PapersEditor, toUnits, papersOf, shortDate } from '../ClassPage';
import '../class-page.css';

// Group cards at the top of the student list: every class (sessions sharing a groupId) with 2+ students, and
// one place to see and edit all the papers it has worked through. The papers stay on each lesson's session docs
// (`papersCovered`, written by Class → Papers covered); this only reads the group's lessons and writes the same field.
const sid = (s) => s?.studentId || s?.groupStudents?.[0]?.studentId || '';
const WEEKDAY = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long' });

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
                        <ul>{papersOf(u).map((p, i) => <li key={i}>{p.title}{p.detail ? <span className="cls-muted"> · {p.detail}</span> : null}</li>)}</ul>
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
      return { id, members, latest, title: `${WEEKDAY(latest.date)} ${latest.startTime || ''} group`.replace(/\s+/g, ' ').trim() };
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
