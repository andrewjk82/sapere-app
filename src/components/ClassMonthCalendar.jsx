import { useMemo, useState } from 'react';
import { collection, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../utils/lessonChanged';
import { db } from '../firebase/config';
import { makeupAndNotify } from '../services/makeupService';
import { useToast } from '../context/ToastContext';
import { TIME_OPTIONS } from '../constants/timeOptions';

// Small month calendar of ONE student's lessons (Class page). A dot marks a lesson day; picking a day lists its
// lessons, which can be moved (date/time) or added to without leaving the page. Writes the same session fields the
// Schedule page does, and sends the same "schedule updated" notice.

const key = (d) => d.toLocaleDateString('en-CA');
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const longDay = (k) => new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

const timeOptions = (...extra) => [...new Set([...TIME_OPTIONS, ...extra.filter(Boolean)])];

const notify = (student, studentId, subject, text) => {
  try {
    fetch('/api/send-notif', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, email: student?.email || '', subject, text }),
    }).catch(() => {});
  } catch { /* best effort */ }
};

// `group` ({ groupId, members: [{ id, student, name }] }): a taught group — `lessons` has one doc per group lesson,
// move / cancel / add apply to every member.
export default function ClassMonthCalendar({ group = null, studentId, student, studentName, lessons, loading = false, currentId, defaultDate, defaultSubject, onChange, children }) {
  const [month, setMonth] = useState(() => { const d = new Date(`${defaultDate}T12:00:00`); d.setDate(1); return d; });
  const [selected, setSelected] = useState(defaultDate);
  const [editing, setEditing] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ date: '', startTime: '', endTime: '' });
  const [modalDay, setModalDay] = useState('');
  const [confirmCancel, setConfirmCancel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  const todayKey = key(new Date());
  const byDay = useMemo(() => {
    const map = new Map();
    (lessons || []).filter((s) => s.attendance !== 'cancelled' && s.date).forEach((s) => {
      if (!map.has(s.date)) map.set(s.date, []);
      map.get(s.date).push(s);
    });
    map.forEach((list) => list.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')));
    return map;
  }, [lessons]);

  const cells = useMemo(() => {
    const first = new Date(month);
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => key(new Date(first.getFullYear(), first.getMonth(), i + 1, 12)))];
  }, [month]);

  const shiftMonth = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  // The student's usual lesson length: the time of their latest lesson, used as the starting point for a new one.
  const usualTimes = useMemo(() => {
    const latest = [...(lessons || [])].filter((x) => x.startTime && x.date).sort((x, y) => y.date.localeCompare(x.date))[0];
    return { startTime: latest?.startTime || '4:00 PM', endTime: latest?.endTime || '5:30 PM' };
  }, [lessons]);
  const notifyAll = (subject, text) => (group
    ? group.members.forEach((m) => notify(m.student, m.id, subject, text))
    : notify(student, studentId, subject, text));
  const closeModal = () => { setModalDay(''); setEditing(''); setAdding(false); setError(''); setConfirmCancel(''); };
  // A day with lessons opens them; an empty day opens the new-lesson form for that day.
  const pickDay = (k) => {
    if (loading) return;
    setSelected(k); setError(''); setEditing(''); setModalDay(k);
    if (byDay.has(k)) setAdding(false);
    else { setAdding(true); setForm({ date: k, ...usualTimes }); }
  };
  const dayLessons = byDay.get(modalDay || selected) || [];

  const startMove = (s) => {
    setAdding(false); setError('');
    setEditing(s.id);
    setForm({ date: s.date, startTime: s.startTime || '4:00 PM', endTime: s.endTime || '5:30 PM' });
  };
  const startAdd = () => {
    setEditing(''); setError(''); setAdding(true);
    const last = dayLessons[dayLessons.length - 1];
    setForm({ date: modalDay || selected, startTime: last?.startTime || usualTimes.startTime, endTime: last?.endTime || usualTimes.endTime });
  };

  const saveMove = async (s) => {
    if (!form.date) { setError('Pick a date.'); return; }
    setBusy(true); setError('');
    try {
      // A group lesson moves as one: every student's doc of the same class (same groupId, date and time).
      let docs = [s];
      if (s.groupId) {
        const snap = await getDocs(query(collection(db, 'sessions'), where('groupId', '==', s.groupId)));
        docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .filter((x) => x.date === s.date && x.startTime === s.startTime && x.endTime === s.endTime);
        if (!docs.some((x) => x.id === s.id)) docs.push(s);
      }
      const fields = { date: form.date, startTime: form.startTime, endTime: form.endTime, reminderSent: false, updatedAt: new Date().toISOString() };
      const batch = writeBatch(db);
      docs.forEach((x) => batch.update(doc(db, 'sessions', x.id), { ...fields, ...lessonChanged() }));
      await batch.commit();
      const ids = new Set(docs.map((x) => x.id));
      onChange((list) => list.map((x) => (ids.has(x.id) ? { ...x, ...fields } : x)));
      notifyAll('Your schedule has been updated',
        `Your ${s.subject || 'lesson'} session has moved to ${form.date} at ${form.startTime}.`);
      setSelected(form.date);
      { const d = new Date(`${form.date}T12:00:00`); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }
      closeModal();
    } catch {
      setError('Could not save. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  // Cancel keeps the lesson record (attendance 'cancelled', like the Schedule page's Cancelled status) and drops it from
  // the calendar. A group lesson cancels as one: every student's doc of the same class.
  const cancelLesson = async (s) => {
    setBusy(true); setError('');
    try {
      let docs = [s];
      if (s.groupId) {
        const snap = await getDocs(query(collection(db, 'sessions'), where('groupId', '==', s.groupId)));
        docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .filter((x) => x.date === s.date && x.startTime === s.startTime && x.endTime === s.endTime);
        if (!docs.some((x) => x.id === s.id)) docs.push(s);
      }
      const fields = { attendance: 'cancelled', updatedAt: new Date().toISOString() };
      const batch = writeBatch(db);
      docs.forEach((x) => batch.update(doc(db, 'sessions', x.id), { ...fields, ...lessonChanged() }));
      await batch.commit();
      const ids = new Set(docs.map((x) => x.id));
      onChange((list) => list.map((x) => (ids.has(x.id) ? { ...x, ...fields } : x)));
      notifyAll('Your lesson has been cancelled',
        `Your ${s.subject || 'lesson'} session on ${s.date} at ${s.startTime} has been cancelled.`);
      setConfirmCancel('');
      if (dayLessons.length <= 1) closeModal();
    } catch {
      setError('Could not cancel. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  const saveAdd = async () => {
    if (!form.date) { setError('Pick a date.'); return; }
    setBusy(true); setError('');
    try {
      const base = {
        subject: defaultSubject || 'Maths',
        date: form.date, startTime: form.startTime, endTime: form.endTime,
        notes: '', homework: '', recurring: false, isHomeworkCompleted: false, reminderSent: false,
        createdAt: new Date().toISOString(),
      };
      // A group lesson is one doc per student, kept in the same group.
      const people = group ? group.members : [{ id: studentId, student, name: studentName }];
      const shared = group
        ? { ...base, groupStudentNames: people.map((m) => m.name), groupId: group.groupId, groupType: 'lesson' }
        : { ...base, groupStudentNames: [studentName], groupId: `series_${Date.now()}` };
      const batch = writeBatch(db);
      const added = people.map((m) => {
        const data = { ...shared, studentId: m.id, studentName: m.name, studentEmail: String(m.student?.email || '').toLowerCase() };
        const ref = doc(collection(db, 'sessions'));
        batch.set(ref, { ...data, ...lessonChanged() });
        return { id: ref.id, ...data };
      });
      await batch.commit();
      onChange((list) => [...list, ...added]);
      notifyAll('Your schedule has been updated',
        `Your ${base.subject} session has been scheduled for ${base.date} at ${base.startTime}.`);
      setSelected(form.date);
      closeModal();
    } catch {
      setError('Could not save. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  // Same as the Schedule page's Make-up: listed, lesson removed, student told.
  const markMakeup = async (s) => {
    setBusy(true); setError('');
    try {
      let others = [];
      if (s.groupId && (s.groupStudentNames || []).length > 1) {
        const snap = await getDocs(query(collection(db, 'sessions'), where('groupId', '==', s.groupId)));
        others = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.date === s.date && x.id !== s.id);
      }
      makeupAndNotify({ ...s, studentId, studentName, studentEmail: s.studentEmail || student?.email || '' }, {
        others,
        showToast,
        onRemoved: () => {
          onChange((list) => list.filter((x) => x.id !== s.id));
          if (dayLessons.length <= 1) closeModal();
        },
      });
    } catch {
      setError('Could not add to Make-up. Try again.');
    } finally { setBusy(false); }
  };

  const options = timeOptions(form.startTime, form.endTime);
  const editor = (onSave, label) => (
    <div className="cls-edit">
      <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
      <label>Start<select value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })}>{options.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>End<select value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })}>{options.map((t) => <option key={t}>{t}</option>)}</select></label>
      <div className="cls-edit-actions">
        <button type="button" className="cls-link" onClick={() => { if (dayLessons.length === 0) closeModal(); else { setEditing(''); setAdding(false); setError(''); } }}>Cancel</button>
        <button type="button" className="cls-save" disabled={busy} onClick={onSave}>{busy ? 'Saving…' : label}</button>
      </div>
    </div>
  );

  return (
    <section className="cls-cal-row" aria-label="Lesson calendar">
      <div className="cls-card cls-cal">
        <div className="cls-cal-head">
          <strong>{month.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</strong>
          <span>
            <button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)}>‹</button>
            <button type="button" className="cls-cal-today" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelected(todayKey); }}>Today</button>
            <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>›</button>
          </span>
        </div>
        <div className="cls-cal-wdrow">
          {WEEK.map((w, i) => <span key={i} className="cls-cal-wd">{w}</span>)}
        </div>
        <div className="cls-cal-grid">
          {cells.map((k, i) => {
            if (!k) return <span key={`b${i}`} />;
            const has = byDay.has(k);
            const past = k < todayKey;
            return (
              <button
                key={k}
                type="button"
                className={`cls-cal-day${k === selected ? ' is-sel' : ''}${k === todayKey ? ' is-today' : ''}${has ? ' has' : ''}${has && past ? ' is-past' : ''}`}
                onClick={() => pickDay(k)}
                aria-label={`${longDay(k)}${has ? ', lesson' : ''}`}
              >
                {Number(k.slice(8))}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cls-cal-side">{children}</div>

      {modalDay && (
        <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className="cls-modal" role="dialog" aria-modal="true" aria-label={longDay(modalDay)}>
            <div className="cls-modal-head">
              <h3>{longDay(modalDay)}</h3>
              <button type="button" className="cls-x" aria-label="Close" onClick={closeModal}>×</button>
            </div>
            <p className="cls-muted cls-modal-for">{studentName}</p>
            {dayLessons.length === 0 && !adding && <p className="cls-muted">No lesson this day.</p>}
            {dayLessons.map((s) => (
              <div key={s.id} className="cls-cal-lesson">
                <div className="cls-cal-lesson-row">
                  <span>
                    <strong>{s.startTime}{s.endTime ? `–${s.endTime}` : ''}</strong>
                    <span className="cls-muted"> · {s.subject || 'Lesson'}{s.groupId && (group || (s.groupStudentNames || []).length > 1) ? ' · group' : ''}</span>
                    {s.id === currentId && <em className="cls-cal-cur">showing now</em>}
                  </span>
                  {editing !== s.id && confirmCancel !== s.id && (
                    <span>
                      <button type="button" className="cls-link" onClick={() => startMove(s)}>Change</button>
                      {' · '}
                      <button type="button" className="cls-link" onClick={() => { setError(''); setConfirmCancel(s.id); }}>Cancel lesson</button>
                      {!group && ' · '}
                      {!group && <button type="button" className="cls-link" disabled={busy} onClick={() => markMakeup(s)}>Make-up</button>}
                    </span>
                  )}
                </div>
                {confirmCancel === s.id && (
                  <div className="cls-edit-actions">
                    <span className="cls-muted">Cancel this lesson{s.groupId && (group || (s.groupStudentNames || []).length > 1) ? ' for the whole group' : ''}? The student is notified.</span>
                    <button type="button" className="cls-link" disabled={busy} onClick={() => setConfirmCancel('')}>Keep</button>
                    <button type="button" className="cls-save" disabled={busy} onClick={() => cancelLesson(s)}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
                  </div>
                )}
                {editing === s.id && editor(() => saveMove(s), 'Save change')}
              </div>
            ))}
            {adding && (dayLessons.length === 0 ? <p className="cls-muted">New lesson</p> : null)}
            {adding && editor(saveAdd, 'Add lesson')}
            {error && <p className="cls-flag" role="alert">{error}</p>}
            {!adding && !editing && <button type="button" className="cls-link cls-cal-add" onClick={startAdd}>+ Add another lesson this day</button>}
          </div>
        </div>
      )}
    </section>
  );
}
