import { lessonsOnly } from '../utils/extraHomework';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { doc, getDoc, writeBatch, updateDoc, serverTimestamp } from 'firebase/firestore';
import { lessonChanged } from '../utils/lessonChanged';
import { db } from '../firebase/config';
import useLiveDoc from '../hooks/useLiveDoc';
import SmsModal from './class/SmsModal';
import OnlineToggle from './class/OnlineToggle';
import { useLessonNote, useNoteFlush, saveNoteLocal, deleteNoteLocal, flushNotes } from '../utils/classNotes';
import { localCache } from '../services/localCacheService';
import ClassMonthCalendar from './ClassMonthCalendar';
import MakeupClasses from './MakeupClasses';
import ExamMistakesButton from './class/ExamMistakes';
import StudentColumn from './class/TestScores';
import SpecialTests from './class/SpecialTests';
import { subscribeScheduleSessions, subscribeSessionHistory, resetSessionHistory } from '../services/teacherSessions';
import { CalendarPlus, Link, ListOrdered, MessageSquare } from 'lucide-react';
import WaitingList from './WaitingList';
import PageMenu from './PageMenu';
import LessonWorkspace from './LessonWorkspace';
import { readLessonResume } from '../utils/lessonResume';
import ErrorBoundary from './ErrorBoundary';
import ClassHomeworkModal from './ClassHomeworkModal';
import PaperMarkList from './class/PaperMarkList';
import ClassProgressCard from './ClassProgressCard';
import LessonBrief from './class/LessonBrief';
import { courseTopics } from '../utils/topicProgress';
import HomeworkRedo from './homework/HomeworkRedo';
import HomeworkSubmissionViewer from './homework/HomeworkSubmissionViewer';
import { useAuth } from '../context/AuthContext';
import { useAdminFeed } from '../context/AdminFeedContext';
import { useToast } from '../context/ToastContext';
import { mistakesForLesson, MISTAKES_REVIEWED_FIELD } from '../utils/lessonMistakes';
import '../utils/clayStyle';
import './class-page.css';

// Teacher's "Class" page: the lesson happening now (or next today) on one screen.
// - One student: who they are, course progress, last lesson, today's plan, homework, Daily Practice.
// - A group (several session docs sharing groupId + time): every student at a glance, the papers worked through in
//   class (saved on each member's session as `papersCovered`) and what the group did last time.
// - Notes: a notepad on every lesson, autosaved to class_notes/{lesson key} — admin-only by rules, because students
//   can read their own session docs (private notes must not live there).
// - A group is one of two types (`groupType` on its session docs): 'paper' (default, problem-solving class) or 'lesson'
//   (taught class: laid out like a one-student lesson, shared topics/homework, one card per student below).
// - Month calendar (one student or a lesson group): pick a day to see/change its lessons, or add one on an empty day, in a modal.
// Reads: a live listener on the next 8 days of sessions, one getDocs for the lesson's history, the live
// admin_daily_summary for today and the earlier days of this week (cached for the tab).

const UPCOMING_CACHE = 'class-upcoming:v1';
const historyCacheKey = (k) => `class-history:v1:${k}`;
const dateKey = (d) => d.toLocaleDateString('en-CA');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const parseClock = (value = '') => {
  const m = String(value).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const ap = (m[3] || '').toUpperCase();
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return h * 60 + Number(m[2]);
};
const byTime = (a, b) => (a.date || '').localeCompare(b.date || '') || (parseClock(a.startTime) ?? 0) - (parseClock(b.startTime) ?? 0);

const sessionStudentId = (s) => s?.studentId || s?.groupStudents?.[0]?.studentId || '';
const firstName = (n = '') => String(n).trim().split(/\s+/)[0] || 'Student';

// Same rule as the Schedule grid: only sessions created as one class (same groupId) are a group.
const unitKey = (s) => (s.groupId ? `${s.groupId}|${s.date}|${s.startTime}|${s.endTime}` : s.id);
// eslint-disable-next-line react-refresh/only-export-components -- shared with the group cards (class/GroupCards.jsx)
export const toUnits = (sessions) => {
  const map = new Map();
  sessions.forEach((s) => {
    const k = unitKey(s);
    if (!map.has(k)) map.set(k, { key: k, date: s.date, startTime: s.startTime, endTime: s.endTime, subject: s.subject, groupId: s.groupId || '', sessions: [] });
    map.get(k).sessions.push(s);
  });
  return [...map.values()].map((u) => ({ ...u, isGroup: u.sessions.length > 1 })).sort(byTime);
};

const LastNote = ({ lessonKey }) => {
  const note = useLessonNote(lessonKey);
  return note.text ? <p className="cls-note cls-note--mine">{note.text}</p> : null;
};

// eslint-disable-next-line react-refresh/only-export-components
export const shortDate = (key) => (key ? new Date(`${key}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : '');
const relative = (key) => {
  const n = Math.round((new Date(`${key}T12:00:00`) - new Date(`${dateKey(new Date())}T12:00:00`)) / 86400000);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n < 0 ? `${-n} days ago` : `in ${n} days`;
};

const topicText = (t) => (t?.code ? `${t.code}${t.title ? ` ${t.title}` : ''}` : (t?.label || t?.title || t?.id || ''));
const homeworkOpen = (s) => Boolean(String(s.homework || '').trim())
  && !['checked', 'excused', 'deleted'].includes(s.homeworkStatus) && s.isHomeworkCompleted !== true;

const pastSummaryCache = new Map();
const readPastSummary = async (key) => {
  if (pastSummaryCache.has(key)) return pastSummaryCache.get(key);
  const snap = await getDoc(doc(db, 'admin_daily_summary', key)).catch(() => null);
  const value = snap?.exists() ? snap.data().students || {} : {};
  pastSummaryCache.set(key, value);
  return value;
};

const dailyState = (item, calcEnabled) => {
  if (!item) return 'none';
  const dailyDone = item.dailyDone === true || item.dailyStatus === 'completed';
  const calcDone = item.calcDone === true || item.calcStatus === 'completed';
  if (dailyDone && (!calcEnabled || calcDone)) return 'done';
  if (dailyDone || calcDone || item.dailyEnded || item.calcEnded) return 'part';
  return 'none';
};

// Writes the same fields to every session doc of a lesson (one per student in a group).
// eslint-disable-next-line react-refresh/only-export-components
export const writeToUnit = (unit, fields) => {
  const batch = writeBatch(db);
  unit.sessions.forEach((s) => batch.update(doc(db, 'sessions', s.id), { ...fields, classUpdatedAt: serverTimestamp(), ...lessonChanged() }));
  return batch.commit();
};

function WeekDots({ week, small = false }) {
  return (
    <div className={`cls-week${small ? ' cls-week--sm' : ''}`}>
      {week.map((d) => (
        <span key={d.key} className={`cls-dot is-${d.state}`} title={`${shortDate(d.key)}: ${d.state}`}>
          {small ? '' : new Date(`${d.key}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'narrow' })}
        </span>
      ))}
    </div>
  );
}

// Local first: typing is kept on the device at once; Done (or leaving, or the connection coming back) sends it to
// Firebase in a single write. Nothing is written to Firebase while typing.
function NotePad({ unit, onClose }) {
  const note = useLessonNote(unit.key);
  const [draft, setDraft] = useState(null);
  const text = draft ?? note.text;
  const timer = useRef(0);
  const pending = useRef(null);
  const meta = useMemo(() => ({
    date: unit.date, startTime: unit.startTime || '', groupId: unit.groupId || '', studentIds: unit.sessions.map(sessionStudentId),
  }), [unit]);

  const [typing, setTyping] = useState(false);
  const commit = () => {
    window.clearTimeout(timer.current);
    if (pending.current !== null) { saveNoteLocal(unit.key, pending.current, meta); pending.current = null; }
  };
  const onChange = (e) => {
    const v = e.target.value;
    setDraft(v); setTyping(true); pending.current = v;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { commit(); setTyping(false); }, 400);
  };
  // Closing the pad any way (Done, switching lesson, leaving the page) keeps what was typed.
  useEffect(() => () => { commit(); flushNotes(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const done = () => { commit(); setTyping(false); flushNotes(); onClose(); };
  const remove = () => {
    if (!window.confirm('Delete this note? This cannot be undone.')) return;
    window.clearTimeout(timer.current); pending.current = null;
    deleteNoteLocal(unit.key, meta);
    flushNotes();
    onClose();
  };
  const status = typing ? '' : note.dirty ? 'Saved on this device' : 'Saved';

  return (
    <div className="cls-pad" role="dialog" aria-label="Lesson notes">
      <div className="cls-pad-head">
        <strong>Notes · {shortDate(unit.date)} {unit.startTime}</strong>
        <span className="cls-pad-state">{status}</span>
        {(text || note.exists) && <button type="button" className="cls-link cls-link--danger" onClick={remove}>Delete note</button>}
        <button type="button" className="cls-link" onClick={done}>Done</button>
      </div>
      <textarea autoFocus value={text} onChange={onChange} placeholder="Anything to remember about this lesson…" />
    </div>
  );
}

export function PapersEditor({ unit }) {
  if (papersDiffer(unit)) return <p className="cls-muted">Papers differ by student in this lesson. Change them in Students → this group’s card (tick per student).</p>;
  return <PapersEditorForm unit={unit} />;
}

function PapersEditorForm({ unit }) {
  const saved = unit.sessions[0]?.papersCovered;
  const savedJson = JSON.stringify(Array.isArray(saved) ? saved : []);
  const [rows, setRows] = useState(() => (Array.isArray(saved) && saved.length ? saved : [{ title: '', detail: '' }]));
  const [state, setState] = useState('idle');
  const clean = rows.map((r) => ({ title: String(r.title || '').trim(), detail: String(r.detail || '').trim() })).filter((r) => r.title);
  const dirty = JSON.stringify(clean) !== savedJson;

  const update = (i, field, value) => setRows((list) => list.map((r, j) => (j === i ? { ...r, [field]: value } : r)));
  const save = async () => {
    setState('saving');
    try {
      // Offline the server never answers: after 8 s say the truth (kept on this device, sent later).
      const write = writeToUnit(unit, { papersCovered: clean });
      const queued = await Promise.race([write.then(() => false), new Promise((r) => { window.setTimeout(() => r(true), 8000); })]);
      setState(queued ? 'queued' : 'saved');
      if (queued) write.then(() => setState('saved'), () => setState('error'));
    } catch { setState('error'); }
  };
  const done = !dirty && clean.length > 0 && state !== 'saving' && state !== 'error';
  const count = `${clean.length} ${clean.length === 1 ? 'paper' : 'papers'}`;
  const status = state === 'saving' ? 'Saving…'
    : state === 'error' ? 'Not saved — try again'
      : done ? (state === 'queued' ? `${count} saved on this device, will sync when online` : `${count} saved`)
        : dirty ? 'Not saved yet' : '';

  return (
    <div className="cls-papers">
      {rows.map((r, i) => (
        <div key={i} className="cls-paper-row">
          <input value={r.title} onChange={(e) => update(i, 'title', e.target.value)} placeholder="Paper (e.g. 2023 Trial, Ch 5 test)" aria-label="Paper" />
          <input value={r.detail} onChange={(e) => update(i, 'detail', e.target.value)} placeholder="Questions / notes" aria-label="Questions" />
          <button type="button" className="cls-x" aria-label="Remove paper" onClick={() => setRows((list) => (list.length > 1 ? list.filter((_, j) => j !== i) : [{ title: '', detail: '' }]))}>×</button>
        </div>
      ))}
      <div className="cls-paper-actions">
        <button type="button" className="cls-link" onClick={() => setRows((list) => [...list, { title: '', detail: '' }])}>+ Add paper</button>
        <span className="cls-muted cls-paper-status" role="status">{status}</span>
        <button type="button" className={`cls-save${done ? ' is-saved' : ''}`} disabled={(!dirty && state !== 'error') || state === 'saving'} onClick={save}>
          {state === 'saving' ? 'Saving…' : done ? '✓ Saved' : 'Save'}
        </button>
      </div>
    </div>
  );
}

const MistakeButtons = ({ mistakes, onCheck, showWho = false }) => (
  <>
    {mistakes.map((m) => {
      const count = Object.keys(m.item.marks || {}).length;
      const who = showWho ? ` · ${firstName(m.studentName)}` : '';
      const when = mistakes.filter((o) => o.studentId === m.studentId).length > 1 ? ` · ${shortDate(m.item.date)}` : '';
      return (
        <button key={m.item.sessionId} type="button" className="cls-act cls-act--mistake" onClick={() => onCheck(m)}>
          Check the mistake ({count}){who}{when}
        </button>
      );
    })}
  </>
);

// Reports and Review waiting for THIS student. Tapping goes to Reports & Review limited to the student.
function ReportsCard({ studentId, studentName, reports, reviews, onOpen }) {
  const go = (tab) => onOpen && onOpen({ id: studentId, name: firstName(studentName) }, tab);
  const total = reports + reviews;
  return (
    <article
      className={`cls-card${total > 0 ? ' cls-card--link' : ''}`}
      role={total > 0 ? 'button' : undefined}
      tabIndex={total > 0 ? 0 : undefined}
      onClick={() => total > 0 && go(reports > 0 ? 'reports' : 'grading')}
      onKeyDown={(e) => { if (total > 0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(reports > 0 ? 'reports' : 'grading'); } }}
    >
      <h3>Reports &amp; Review{total > 0 && <small>Open ›</small>}</h3>
      {total === 0 ? <p className="cls-muted">Nothing waiting.</p> : (
        <ul className="cls-hw-sum">
          {reports > 0 && <li className="is-flag"><button type="button" className="cls-link" onClick={(e) => { e.stopPropagation(); go('reports'); }}>{reports} {reports === 1 ? 'report' : 'reports'}</button></li>}
          {reviews > 0 && <li className="is-flag"><button type="button" className="cls-link" onClick={(e) => { e.stopPropagation(); go('grading'); }}>{reviews} to review</button></li>}
        </ul>
      )}
    </article>
  );
}

// Every paper the group has worked through in class, newest lesson first. Built from the history already loaded.
const PAPER_LESSONS_SHOWN = 5;
// eslint-disable-next-line react-refresh/only-export-components
export const papersOf = (u) => {
  // Union over the lesson's students (they can differ when papers were given per student from the Students tab).
  const seen = new Set();
  return u.sessions.flatMap((s) => (Array.isArray(s.papersCovered) ? s.papersCovered : [])).filter((p) => {
    const k = `${String(p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '')}|${p.detail || ''}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
};
// Papers differ between the students of this lesson: the one shared list cannot be edited without overwriting that.
// eslint-disable-next-line react-refresh/only-export-components
export const papersDiffer = (u) => {
  const sig = (s) => JSON.stringify((Array.isArray(s.papersCovered) ? s.papersCovered : []).map((p) => `${p.title}|${p.detail || ''}`).sort());
  return u.sessions.length > 1 && new Set(u.sessions.map(sig)).size > 1;
};

function PaperRecord({ lessons }) {
  const [all, setAll] = useState(false);
  const total = lessons.reduce((n, u) => n + papersOf(u).length, 0);
  return (
    <article className="cls-card">
      <h3>Paper record{total ? <small>{total} {total === 1 ? 'paper' : 'papers'} · {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}</small> : null}</h3>
      {!total ? <p className="cls-muted">Papers saved in earlier lessons will be listed here.</p> : (
        <ul className="cls-record">
          {(all ? lessons : lessons.slice(0, PAPER_LESSONS_SHOWN)).map((u) => (
            <li key={u.key}>
              <span className="cls-muted">{shortDate(u.date)}</span>
              <PaperList papers={papersOf(u)} />
            </li>
          ))}
        </ul>
      )}
      {lessons.length > PAPER_LESSONS_SHOWN && (
        <button type="button" className="cls-link" onClick={() => setAll((v) => !v)}>{all ? 'Show recent only' : `Show all ${lessons.length} lessons`}</button>
      )}
    </article>
  );
}

// Compact card: just whether there is homework / mistakes to go through. Tap it for the details (modal).
function HomeworkCard({ patchSessions, title, sessions, openList, mistakes, onAssign, onCheck, showWho = false }) {
  const [open, setOpen] = useState(false);
  const toggleKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true); } };
  return (
    <>
      <article className="cls-card cls-card--link" role="button" tabIndex={0} onClick={() => setOpen(true)} onKeyDown={toggleKey} aria-label="Homework details">
        <h3>Homework<small>Details ›</small></h3>
        {!sessions ? <p className="cls-muted">Loading…</p> : (
          <ul className="cls-hw-sum">
            <li>{openList.length ? `${openList.length} open homework` : 'Nothing outstanding'}</li>
            {mistakes.length > 0 && <li className="is-flag">{mistakes.length} to check together</li>}
          </ul>
        )}
        <button
          type="button"
          className="cls-act cls-hw-assign"
          onClick={(e) => { e.stopPropagation(); onAssign(); }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          Assign homework
        </button>
      </article>
      {open && createPortal(
        <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="cls-modal" role="dialog" aria-modal="true" aria-label="Homework">
            <div className="cls-modal-head">
              <h3>Homework</h3>
              <button type="button" className="cls-x" aria-label="Close" onClick={() => setOpen(false)}>×</button>
            </div>
            {title && <p className="cls-muted cls-modal-for">{title}</p>}
            <div className="cls-hw-actions">
              <button type="button" className="cls-act" onClick={() => { setOpen(false); onAssign(); }}>Assign homework</button>
            </div>
            <p className="cls-modal-label">Open homework</p>
            {openList.length === 0 ? <p className="cls-muted">Nothing outstanding.</p> : (
              <ul className="cls-hw">
                {openList.map((s) => (
                  <li key={s.id}>
                    <span className={`cls-hw-state${s.homeworkStatus === 'submitted' ? ' is-in' : ''}`}>{s.homeworkStatus === 'submitted' ? 'Submitted' : 'Not in'}</span>
                    <span className="cls-hw-text">{String(s.homework).split('\n')[0]}</span>
                    <span className="cls-muted">{shortDate(s.date)}</span>
                  </li>
                ))}
              </ul>
            )}
            <PaperMarkList sessions={sessions} patchSessions={patchSessions} showWho={showWho} />
            <p className="cls-modal-label">Mistakes to check together</p>
            {mistakes.length === 0 ? <p className="cls-muted">None.</p> : (
              <div className="cls-hw-actions">
                <MistakeButtons mistakes={mistakes} showWho={showWho} onCheck={(m) => { setOpen(false); onCheck(m); }} />
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

const PaperList = ({ papers }) => (
  <ul className="cls-topics">
    {papers.map((p, i) => <li key={i}>{p.title}{p.detail ? <span className="cls-muted"> · {p.detail}</span> : null}</li>)}
  </ul>
);

export default function ClassPage({ students = [], onSelectStudent, onOpenReports }) {
  const [now, setNow] = useState(() => new Date());
  const [makeupOpen, setMakeupOpen] = useState(false);
  const [waitingOpen, setWaitingOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false); // the default Meet link field under the header
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = window.setInterval(tick, 30000);
    // The iPad app is suspended in the background: catch up as soon as it is back on screen.
    const onVis = () => { if (document.visibilityState !== 'hidden') tick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  const today = dateKey(now);

  // Stale-while-revalidate: the last lesson list is on the device (localStorage), so the page paints at once and
  // the live listener replaces it when the server answers. If the server never answers the saved list stays up.
  const [upcoming, setUpcoming] = useState(() => {
    const c = localCache.get(UPCOMING_CACHE);
    return Array.isArray(c?.list) ? c.list.filter((s) => (s.date || '') >= dateKey(new Date())) : null;
  });
  const [liveUpcoming, setLiveUpcoming] = useState(false);
  useEffect(() => {
    const end = dateKey(addDays(new Date(`${today}T12:00:00`), 7));
    return subscribeScheduleSessions(({ docs, fresh }) => {
      const list = docs.filter((s) => (s.date || '') >= today && (s.date || '') <= end && sessionStudentId(s) && s.attendance !== 'cancelled');
      setUpcoming(list);
      setLiveUpcoming(fresh);
      if (fresh) localCache.set(UPCOMING_CACHE, { savedAt: Date.now(), list });
    }, () => setUpcoming((prev) => prev || []));
  }, [today]);

  const dayUnits = useMemo(() => {
    const units = toUnits(upcoming || []);
    const todays = units.filter((u) => u.date === today);
    if (todays.length) return todays;
    return units.length ? units.filter((u) => u.date === units[0].date) : [];
  }, [upcoming, today]);

  const autoPick = useMemo(() => {
    if (!dayUnits.length) return null;
    if (dayUnits[0].date !== today) return dayUnits[0];
    const mins = now.getHours() * 60 + now.getMinutes();
    // The lesson running now (end time is exclusive, so at 11:00 the 9–11 lesson is over and the 11:00 one is on);
    // between lessons, the next one; after the last, the last.
    const running = dayUnits.filter((u) => {
      const st = parseClock(u.startTime); const en = parseClock(u.endTime) ?? (st != null ? st + 90 : null);
      return st != null && mins >= st && mins < en;
    }).pop();
    return running || dayUnits.find((u) => (parseClock(u.startTime) ?? 0) > mins) || dayUnits[dayUnits.length - 1];
  }, [dayUnits, now, today]);

  // A manual pick holds only while the automatic choice stays the same; when the clock moves on to the next lesson
  // the page follows it again.
  const [picked, setPicked] = useState({ key: '', auto: '' });
  const unit = (picked.auto === autoPick?.key && dayUnits.find((u) => u.key === picked.key)) || autoPick;
  const [padOpen, setPadOpen] = useState(false);
  const [smsOpen, setSmsOpen] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  // A lesson that was open when the app reloaded comes straight back (also one opened from the Schedule).
  const [resume, setResume] = useState(readLessonResume);
  const [hwOpen, setHwOpen] = useState(false);
  const [mistakeReview, setMistakeReview] = useState(null);   // { item, studentId, studentName }
  const { user } = useAuth();
  const { openReports, pendingGrading } = useAdminFeed();
  const note = useLessonNote(unit?.key || '');
  useNoteFlush();

  // History: the group's lessons (groupId) or the student's lessons.
  const historyKey = unit ? (unit.isGroup ? `g:${unit.groupId}` : `s:${sessionStudentId(unit.sessions[0])}`) : '';
  const [history, setHistory] = useState({ key: '', list: null, fresh: false });
  const [historyTry, setHistoryTry] = useState(0);
  useEffect(() => {
    if (!historyKey) return undefined;
    const [kind, id] = [historyKey.slice(0, 1), historyKey.slice(2)];
    return subscribeSessionHistory(kind === 'g' ? 'groupId' : 'studentId', id, ({ docs: list, fresh }) => {
      if (fresh) localCache.set(historyCacheKey(historyKey), { savedAt: Date.now(), list });
      setHistory({ key: historyKey, list, fresh });
    }, () => setHistory((h) => (h.key === historyKey && h.list ? h : { key: historyKey, list: null, fresh: false, failed: true })));
  }, [historyKey, historyTry]);
  const savedHistory = useMemo(() => {
    const c = historyKey ? localCache.get(historyCacheKey(historyKey)) : null;
    return Array.isArray(c?.list) ? c.list : null;
  }, [historyKey]);
  const here = history.key === historyKey ? history : null;
  const sessions = here?.list || savedHistory || null;
  const historyFailed = Boolean(here?.failed) && !sessions;
  const historyFresh = Boolean(here?.fresh);

  // Daily Practice for the week.
  const todaySummary = useLiveDoc(['admin_daily_summary', today]);
  const weekKeys = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    const monday = addDays(d, -((d.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => dateKey(addDays(monday, i)));
  }, [today]);
  const [pastWeek, setPastWeek] = useState({});
  useEffect(() => {
    let cancelled = false;
    const keys = weekKeys.filter((k) => k < today);
    Promise.all(keys.map(readPastSummary)).then((vals) => {
      if (!cancelled) setPastWeek(Object.fromEntries(keys.map((k, i) => [k, vals[i]])));
    });
    return () => { cancelled = true; };
  }, [weekKeys, today]);
  // Changes when the student finishes (or the teacher resets) Daily Practice this week, and when a new week starts; null while loading.
  const practiceSignalOf = (studentId) => {
    if (todaySummary.status === 'loading' || weekKeys.some((k) => k < today && !pastWeek[k])) return null;
    return [weekKeys[0], ...weekKeys.filter((k) => k <= today).map((k) => {
      const d = (k === today ? todaySummary.data?.students : pastWeek[k])?.[studentId];
      return d?.dailyDone ? `${d.dailyScore ?? ''}/${d.dailyTotal ?? ''}` : '';
    })].join(',');
  };
  const weekFor = (studentId, calcEnabled) => weekKeys.map((k) => {
    const summary = k === today ? (todaySummary.data?.students || {}) : (pastWeek[k] || {});
    return { key: k, future: k > today, state: k > today ? 'future' : dailyState(summary[studentId], calcEnabled) };
  });

  if (resume) {
    return (
      <ErrorBoundary>
        <LessonWorkspace
          session={resume.session}
          sessions={sessions || upcoming || []}
          students={students}
          onClose={() => setResume(null)}
        />
      </ErrorBoundary>
    );
  }

  if (makeupOpen) return <MakeupClasses students={students} onBack={() => setMakeupOpen(false)} />;
  if (waitingOpen) return <WaitingList onBack={() => setWaitingOpen(false)} />;
  const listItems = [
    { label: 'Make-up classes', icon: CalendarPlus, onClick: () => setMakeupOpen(true) },
    { label: 'Waiting list', icon: ListOrdered, onClick: () => setWaitingOpen(true) },
  ];
  if (upcoming === null) return <div className="cls"><div className="cls-empty">Loading lessons…</div></div>;
  if (!unit) {
    return (
      <div className="cls">
        <header className="cls-top"><h2 className="cls-title">Class</h2><PageMenu items={listItems} /></header>
        <div className="cls-empty">No lessons in the next 7 days.</div>
      </div>
    );
  }

  const mins = now.getHours() * 60 + now.getMinutes();
  const st = parseClock(unit.startTime);
  const isNow = unit.date === today && st != null && mins >= st && mins <= (parseClock(unit.endTime) ?? st + 90);
  const findStudent = (id) => students.find((s) => s.id === id || s.uid === id) || null;
  const unitLabel = (u) => (u.isGroup ? `Group (${u.sessions.length})` : firstName(u.sessions[0].studentName));

  const patchSessions = (fn) => {
    if (!sessions) return;
    const list = fn(sessions);
    localCache.set(historyCacheKey(historyKey), { savedAt: Date.now(), list });
    setHistory({ key: historyKey, list, fresh: historyFresh });
  };
  const lessonNav = dayUnits.length > 1 && (
          <nav className="cls-day-list" aria-label="Lessons">
            {dayUnits.map((u) => (
              <button key={u.key} type="button" className={`cls-day-item${u.key === unit.key ? ' is-on' : ''}`} onClick={() => { setPicked({ key: u.key, auto: autoPick?.key || '' }); setPadOpen(false); }}>
                <span>{u.startTime}</span>{unitLabel(u)}
              </button>
            ))}
          </nav>
        );
  const openLesson = () => setLessonOpen(true);
  // Earlier homework's wrong (✗ / ½) questions, to go through together in this lesson ("Check the mistake").
  const mistakes = (() => {
    if (!sessions || !unit) return [];
    const ids = [...new Set(unit.sessions.map(sessionStudentId))].filter(Boolean);
    return ids.flatMap((id) => mistakesForLesson(sessions, { studentId: id, lessonDate: unit.date })
      .map((item) => ({ item, studentId: id, studentName: unit.sessions.find((x) => sessionStudentId(x) === id)?.studentName || '' })));
  })();
  const markMistakesDone = async ({ item }) => {
    try {
      const at = new Date().toISOString();
      await updateDoc(doc(db, 'sessions', item.sessionId), { [MISTAKES_REVIEWED_FIELD]: at, ...lessonChanged() });
      patchSessions((list) => list.map((x) => (x.id === item.sessionId ? { ...x, [MISTAKES_REVIEWED_FIELD]: at } : x)));
      setMistakeReview(null);
    } catch (err) {
      console.error(err);
      window.alert('Could not save. Try again.');
    }
  };
  const groupType = unit.isGroup && unit.sessions.some((s) => s.groupType === 'lesson') ? 'lesson' : 'paper';
  // The type belongs to the group, so it goes on every lesson of the series (all of them are in the loaded history).
  const setGroupType = async (type) => {
    if (type === groupType || !sessions || !historyFresh) return;
    const ids = [...new Set([...sessions, ...unit.sessions].map((s) => s.id))];
    try {
      const commits = [];
      for (let i = 0; i < ids.length; i += 400) {
        const batch = writeBatch(db);
        ids.slice(i, i + 400).forEach((id) => batch.update(doc(db, 'sessions', id), { groupType: type, ...lessonChanged() }));
        commits.push(batch.commit());
      }
      // The live listeners show the change at once; nothing to patch by hand.
      await Promise.all(commits);
    } catch (err) {
      console.error(err);
      window.alert('Could not save the group type. Try again.');
    }
  };
  const typeSwitch = unit.isGroup && (
    <div className="cls-type" role="group" aria-label="Group type">
      {[['paper', 'Problem solving'], ['lesson', 'Lesson']].map(([key, label]) => (
        <button key={key} type="button" className={groupType === key ? 'is-on' : ''} aria-pressed={groupType === key} disabled={!sessions || !historyFresh} onClick={() => setGroupType(key)}>{label}</button>
      ))}
    </div>
  );
  const shared = { typeSwitch, historyFresh, openReports, pendingGrading, onOpenReports, lessonNav, openLesson, mistakes, onCheckMistake: setMistakeReview, onAssignHomework: () => setHwOpen(true), unit, sessions, patchSessions, isNow, today, weekFor, practiceSignalOf, findStudent, onSelectStudent, offline: todaySummary.status === 'offline' };

  return (
    <div className="cls cls--clay">
      <header className="cls-top">
        <h2 className="cls-title">Class</h2>
        {unit.date !== today && <span className="cls-day">{shortDate(unit.date)}</span>}
        {historyFailed && (
          <span className="cls-sync" role="alert">
            Couldn’t load lessons.{' '}
            <button type="button" className="cls-link" onClick={() => { resetSessionHistory(historyKey.startsWith('g') ? 'groupId' : 'studentId', historyKey.slice(2)); setHistory({ key: '', list: null, fresh: false }); setHistoryTry((n) => n + 1); }}>Retry</button>
          </span>
        )}
        {!historyFailed && (!liveUpcoming || (historyKey && !historyFresh)) && (
          <span className="cls-sync" role="status">{todaySummary.status === 'offline' ? 'Offline – saved data' : 'Updating…'}</span>
        )}
        <button type="button" className={`cls-pad-btn${padOpen ? ' is-on' : ''}${note.exists ? ' has-notes' : ''}`} onClick={() => setPadOpen((v) => !v)}>
          Notes
        </button>
        <OnlineToggle unit={unit} teacherUid={user?.uid} accountOf={(s) => findStudent(sessionStudentId(s))} linkOpen={linkOpen} setLinkOpen={setLinkOpen} />
        <PageMenu items={[
          { label: 'Message', icon: MessageSquare, onClick: () => setSmsOpen(true) },
          ...listItems,
          { label: 'Meet link', icon: Link, onClick: () => setLinkOpen((v) => !v) },
        ]} />
      </header>

      {smsOpen && (
        <SmsModal students={students} preselected={unit.sessions.map(sessionStudentId)} onClose={() => setSmsOpen(false)} />
      )}
      {padOpen && <NotePad key={`pad:${unit.key}`} unit={unit} onClose={() => setPadOpen(false)} />}

      {unit.isGroup && groupType === 'paper' && (
        <ExamMistakesButton students={unit.sessions.map((x) => ({ id: findStudent(sessionStudentId(x))?.id, name: firstName(x.studentName) }))} />
      )}

      {!unit.isGroup ? <SoloView key={`view:${unit.key}`} {...shared} />
        : groupType === 'lesson' ? <LessonGroupView key={`view:${unit.key}`} {...shared} />
          : <GroupView key={`view:${unit.key}`} {...shared} />}

      {hwOpen && (
        <ClassHomeworkModal
          unit={unit}
          student={findStudent(sessionStudentId(unit.sessions[0]))}
          sessions={sessions || []}
          onSaved={patchSessions}
          onClose={() => setHwOpen(false)}
        />
      )}
      {mistakeReview && (
        <HomeworkRedo
          item={mistakeReview.item}
          user={user}
          teacher={{
            studentId: mistakeReview.studentId,
            studentName: mistakeReview.studentName,
            studentProfile: findStudent(mistakeReview.studentId),
            onDone: () => markMistakesDone(mistakeReview),
          }}
          onClose={() => setMistakeReview(null)}
        />
      )}
      {lessonOpen && unit?.sessions?.[0] && (
        <ErrorBoundary>
          <LessonWorkspace
            session={unit.isGroup ? { ...unit.sessions[0], isGroupedClass: true, groupStudents: unit.sessions } : unit.sessions[0]}
            sessions={sessions || upcoming || []}
            students={students}
            onClose={() => setLessonOpen(false)}
          />
        </ErrorBoundary>
      )}
    </div>
  );
}

function LessonTime({ unit, isNow }) {
  return (
    <div className="cls-student-time">
      {isNow && <span className="cls-live">In class</span>}
      <strong>{unit.startTime}{unit.endTime ? `–${unit.endTime}` : ''}</strong>
      {unit.subject && <span>{unit.subject}</span>}
    </div>
  );
}

function SoloView({ openReports, pendingGrading, onOpenReports, lessonNav, openLesson, mistakes, onCheckMistake, onAssignHomework, unit, sessions, patchSessions, isNow, today, weekFor, practiceSignalOf, findStudent, onSelectStudent, offline }) {
  const lesson = unit.sessions[0];
  const studentId = sessionStudentId(lesson);
  const student = findStudent(studentId);

  const past = useMemo(() => lessonsOnly(sessions).filter((s) => s.id !== lesson.id && (s.date || '') < (lesson.date || '') && s.attendance !== 'cancelled').sort(byTime), [sessions, lesson]);
  const lastLesson = past[past.length - 1] || null;
  const nextLesson = useMemo(() => lessonsOnly(sessions).filter((s) => s.id !== lesson.id && (s.date || '') > (lesson.date || '')).sort(byTime)[0] || null, [sessions, lesson]);
  const openHomework = useMemo(() => (sessions || []).filter((s) => s.id !== lesson.id && homeworkOpen(s)).sort((a, b) => (b.date || '').localeCompare(a.date || '')), [sessions, lesson]);
  // The Homework card lists everything still open, including what was just set in this lesson.
  const allOpenHomework = useMemo(() => (sessions || []).filter(homeworkOpen).sort((a, b) => (b.date || '').localeCompare(a.date || '')), [sessions]);

  const progress = (() => {
    const { year, topics } = courseTopics(student || {}, sessions || []);
    if (!topics.length || !sessions) return { year, topics, index: -1 };
    const at = new Map(topics.map((t, i) => [t.id, i]));
    let index = -1;
    lessonsOnly(sessions).forEach((s) => (s.learnedTopics || []).forEach((t) => { const i = at.get(t?.id); if (i !== undefined && i > index) index = i; }));
    return { year, topics, index };
  })();
  const suggested = progress.index >= 0 ? progress.topics[progress.index + 1] || null : null;

  const week = weekFor(studentId, student?.calculationEnabled !== false);
  const todayDaily = week.find((d) => d.key === today)?.state || 'none';
  const course = Array.isArray(student?.assignedCourse) ? student.assignedCourse[0] : student?.assignedCourse;
  const school = student?.school || student?.schoolName || '';
  // The student's actual school year (profile), not the curriculum year they are being taught.
  const rawGrade = student?.year || student?.level || progress.year || '';
  const grade = rawGrade && !/year/i.test(String(rawGrade)) ? `Year ${rawGrade}` : rawGrade;
  const studentName = student?.name || lesson.studentName || 'Student';

  return (
    <>
      <section className="cls-student">
        <div className="cls-student-main">
          <h1>{studentName}</h1>
          <p>{[grade, school || 'School not set', course].filter(Boolean).join(' · ')}</p>
        </div>
        <LessonTime unit={unit} isNow={isNow} />
        {onSelectStudent && student && <button type="button" className="cls-link" onClick={() => onSelectStudent(student.id)}>Open profile</button>}
      </section>

      {lessonNav}

      {student && <LessonBrief key={`brief:${studentId}`} student={student} sessions={sessions} date={lesson.date} practiceSignal={practiceSignalOf(studentId)} />}

      <ClassMonthCalendar
        studentId={studentId}
        student={student}
        studentName={studentName}
        lessons={lessonsOnly(sessions)}
        loading={!sessions}
        currentId={lesson.id}
        defaultDate={lesson.date}
        defaultSubject={lesson.subject}
        onChange={patchSessions}
      >
        <ClassProgressCard student={student} sessions={sessions} />
      </ClassMonthCalendar>

      <div className="cls-flow3">
          <article className="cls-card">
            <h3>Last lesson{lastLesson ? <small>{shortDate(lastLesson.date)} · {relative(lastLesson.date)}</small> : null}</h3>
            {!sessions ? <p className="cls-muted">Loading…</p> : !lastLesson ? <p className="cls-muted">No earlier lesson recorded.</p> : (
              <>
                {(lastLesson.learnedTopics || []).length > 0
                  ? <ul className="cls-topics">{lastLesson.learnedTopics.map((t) => <li key={t.id || topicText(t)}>{topicText(t)}</li>)}</ul>
                  : <p className="cls-muted">No topics recorded.</p>}
                {lastLesson.notes && <p className="cls-note">{lastLesson.notes}</p>}
                <LastNote lessonKey={unitKey(lastLesson)} />
                {lastLesson.attendance && lastLesson.attendance !== 'present' && <p className="cls-flag">Attendance: {lastLesson.attendance}</p>}
              </>
            )}
          </article>

          <article
            className="cls-card cls-card--today cls-card--link"
            role="button"
            tabIndex={0}
            onClick={openLesson}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLesson(); } }}
            aria-label="Open lesson"
          >
            <h3>{unit.date === today ? 'Today' : shortDate(unit.date)}<span className="cls-open-pill">Open lesson</span></h3>
            {(lesson.learnedTopics || []).length > 0 ? (
              <ul className="cls-topics">{lesson.learnedTopics.map((t) => <li key={t.id || topicText(t)}>{topicText(t)}</li>)}</ul>
            ) : suggested ? (
              <p className="cls-plan"><span>Next in course</span>{topicText(suggested)}<em>{suggested.chapterTitle}</em></p>
            ) : <p className="cls-muted">No topic planned yet.</p>}
            {lesson.notes && <p className="cls-note">{lesson.notes}</p>}
            {openHomework.length > 0 && <p className="cls-check">Check homework from {shortDate(openHomework[0].date)} first.</p>}
          </article>

          <article className="cls-card cls-card--quiet">
            <h3>Next lesson</h3>
            {!sessions ? <p className="cls-muted">Loading…</p> : nextLesson
              ? <p>{shortDate(nextLesson.date)} · {nextLesson.startTime} <span className="cls-muted">({relative(nextLesson.date)})</span></p>
              : <p className="cls-muted">Not scheduled.</p>}
          </article>
        </div>

        <aside className="cls-side cls-side--row">
          <ReportsCard
            student={student}
            studentId={studentId}
            studentName={studentName}
            reports={(openReports || []).filter((r) => r.studentId === studentId).length}
            reviews={(pendingGrading || []).filter((g) => g.userId === studentId).length}
            onOpen={onOpenReports}
          />

          <HomeworkCard
            patchSessions={patchSessions}
            title={studentName}
            sessions={sessions}
            openList={allOpenHomework}
            mistakes={mistakes}
            onAssign={onAssignHomework}
            onCheck={onCheckMistake}
          />

          <article className="cls-card">
            <h3>Daily Practice<small>{week.filter((d) => d.state === 'done').length}/{week.filter((d) => !d.future).length} this week</small></h3>
            <WeekDots week={week} />
            <p className="cls-muted">Today: {todayDaily === 'done' ? 'done' : todayDaily === 'part' ? 'started' : 'not yet'}{offline ? ' · offline' : ''}</p>
            <ExamMistakesButton students={[{ id: student?.id, name: firstName(lesson.studentName) }]} />
          </article>
        </aside>

        <SpecialTests key={`special:${studentId}`} student={student} name={studentName} />
    </>
  );
}

const STUDENT_COLOURS = ['#6f55c8', '#1f8f6a', '#c8701c', '#bd3d76'];

function GroupView({ typeSwitch, lessonNav, openLesson, mistakes, onCheckMistake, onAssignHomework, unit, sessions, patchSessions, isNow, today, weekFor, findStudent, onSelectStudent, offline }) {
  const members = unit.sessions.map((s) => {
    const id = sessionStudentId(s);
    const student = findStudent(id);
    return { id, session: s, student, name: student?.name || s.studentName || 'Student' };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Earlier lessons of this group, one entry per lesson.
  const earlier = useMemo(
    () => (sessions ? toUnits(sessions.filter((s) => (s.date || '') < unit.date && s.attendance !== 'cancelled')) : []),
    [sessions, unit.date],
  );
  const lastUnit = earlier[earlier.length - 1] || null;
  const paperLessons = [...earlier].reverse().filter((u) => papersOf(u).length);
  const lastPapers = lastUnit?.sessions.find((s) => Array.isArray(s.papersCovered) && s.papersCovered.length)?.papersCovered || [];
  const lastTopics = lastUnit?.sessions.find((s) => (s.learnedTopics || []).length)?.learnedTopics || [];
  const years = [...new Set(members.map((m) => m.student?.year || m.student?.level).filter(Boolean))];
  const groupOpenHomework = (sessions || []).filter((x) => homeworkOpen(x)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <>
      <section className="cls-student">
        <div className="cls-student-main">
          <h1>Group · {members.length} students</h1>
          <p>{[years.join(', '), unit.subject].filter(Boolean).join(' · ')}</p>
        </div>
        {typeSwitch}
        <LessonTime unit={unit} isNow={isNow} />
      </section>

      {lessonNav}

      <article className="cls-card cls-card--today">
        <h3>Papers covered {unit.date === today ? 'today' : `· ${shortDate(unit.date)}`}<button type="button" className="cls-open-pill" onClick={openLesson}>Open lesson</button></h3>
        <PapersEditor unit={unit} />
        {lastUnit && (
          <div className="cls-lasttime">
            <p className="cls-muted">
              Last time · {shortDate(lastUnit.date)}: {lastPapers.length ? lastPapers.map((p) => p.title).join(', ') : lastTopics.length ? lastTopics.map(topicText).join(', ') : 'no papers recorded'}
            </p>
            <LastNote lessonKey={lastUnit.key} />
          </div>
        )}
      </article>

      <div className="cls-cols">
        {members.map((m, i) => {
          const week = weekFor(m.id, m.student?.calculationEnabled !== false);
          const hw = (sessions || []).filter((s) => sessionStudentId(s) === m.id && s.id !== m.session.id && homeworkOpen(s)).length;
          return (
            <StudentColumn
              key={m.id}
              student={{ id: m.id, name: m.name }}
              color={STUDENT_COLOURS[i % STUDENT_COLOURS.length]}
              detail={m.student?.school || ''}
              onOpenProfile={() => onSelectStudent && m.student && onSelectStudent(m.student.id)}
            >
              <div className="cls-col-line"><span className="cls-muted">Daily</span><WeekDots week={week} small /></div>
              <div className="cls-col-line"><span className="cls-muted">Homework</span>{!sessions ? <span className="cls-muted">…</span> : hw ? <span className="cls-hw-state">{hw} open</span> : <span className="cls-muted">nothing outstanding</span>}</div>
              <SpecialTests student={m.student} name={m.name} compact />
            </StudentColumn>
          );
        })}
      </div>
      {offline && <p className="cls-muted">Offline — showing saved data.</p>}

      <div className="cls-grid">
        {sessions ? <PaperRecord key={unit.groupId} lessons={paperLessons} /> : <article className="cls-card"><p className="cls-muted">Loading…</p></article>}
        <HomeworkCard
          patchSessions={patchSessions}
          title={`Group · ${members.length} students`}
          sessions={sessions}
          openList={groupOpenHomework}
          mistakes={mistakes}
          onAssign={onAssignHomework}
          onCheck={onCheckMistake}
          showWho
        />
      </div>
    </>
  );
}

const groupMembers = (unit, findStudent) => unit.sessions.map((s) => {
  const id = sessionStudentId(s);
  const student = findStudent(id);
  return { id, session: s, student, name: student?.name || s.studentName || 'Student' };
}).sort((a, b) => a.name.localeCompare(b.name));

// A taught group: the one-student layout for what the group shares (calendar, last / today / next lesson, topics and
// homework go to everyone), then one card per student for what is personal. All from the group's loaded history.
function LessonGroupView({ typeSwitch, openReports, pendingGrading, onOpenReports, lessonNav, openLesson, onCheckMistake, mistakes, onAssignHomework, unit, sessions, patchSessions, isNow, today, weekFor, findStudent, onSelectStudent, offline }) {
  const members = groupMembers(unit, findStudent);
  const lesson = unit.sessions[0];
  // One entry per group lesson.
  const units = useMemo(() => toUnits(sessions || []), [sessions]);
  const past = units.filter((u) => (u.date || '') < unit.date && u.sessions.some((s) => s.attendance !== 'cancelled'));
  const lastUnit = past[past.length - 1] || null;
  const nextUnit = units.find((u) => (u.date || '') > unit.date && u.sessions.some((s) => s.attendance !== 'cancelled')) || null;
  const lastTopics = lastUnit?.sessions.find((s) => (s.learnedTopics || []).length)?.learnedTopics || [];
  const lastNotes = lastUnit?.sessions.find((s) => s.notes)?.notes || '';
  // The calendar lists a group lesson once.
  const calendarLessons = units.map((u) => u.sessions.find((s) => s.attendance !== 'cancelled') || u.sessions[0]);
  const currentId = units.find((u) => u.key === unit.key)?.sessions.find((s) => s.attendance !== 'cancelled')?.id || lesson.id;

  const lead = findStudent(sessionStudentId(lesson));
  const suggested = (() => {
    const { topics } = courseTopics(lead || {}, sessions || []);
    if (!topics.length || !sessions) return null;
    const at = new Map(topics.map((t, i) => [t.id, i]));
    let index = -1;
    sessions.forEach((s) => (s.learnedTopics || []).forEach((t) => { const i = at.get(t?.id); if (i !== undefined && i > index) index = i; }));
    return index >= 0 ? topics[index + 1] || null : null;
  })();
  const years = [...new Set(members.map((m) => m.student?.year || m.student?.level).filter(Boolean))];

  return (
    <>
      <section className="cls-student">
        <div className="cls-student-main">
          <h1>Group · {members.length} students</h1>
          <p>{[years.join(', '), unit.subject, members.map((m) => firstName(m.name)).join(', ')].filter(Boolean).join(' · ')}</p>
        </div>
        {typeSwitch}
        <LessonTime unit={unit} isNow={isNow} />
      </section>

      {lessonNav}

      <ClassMonthCalendar
        studentId={sessionStudentId(lesson)}
        student={lead}
        studentName={`Group · ${members.length} students`}
        group={{ groupId: unit.groupId, members }}
        lessons={calendarLessons}
        loading={!sessions}
        currentId={currentId}
        defaultDate={unit.date}
        defaultSubject={unit.subject}
        onChange={patchSessions}
      >
        <HomeworkCard
          patchSessions={patchSessions}
          title={`Group · ${members.length} students`}
          sessions={sessions}
          openList={(sessions || []).filter(homeworkOpen).sort((a, b) => (b.date || '').localeCompare(a.date || ''))}
          mistakes={mistakes}
          onAssign={onAssignHomework}
          onCheck={onCheckMistake}
          showWho
        />
      </ClassMonthCalendar>

      <div className="cls-flow3">
        <article className="cls-card">
          <h3>Last lesson{lastUnit ? <small>{shortDate(lastUnit.date)} · {relative(lastUnit.date)}</small> : null}</h3>
          {!sessions ? <p className="cls-muted">Loading…</p> : !lastUnit ? <p className="cls-muted">No earlier lesson recorded.</p> : (
            <>
              {lastTopics.length > 0
                ? <ul className="cls-topics">{lastTopics.map((t) => <li key={t.id || topicText(t)}>{topicText(t)}</li>)}</ul>
                : <p className="cls-muted">No topics recorded.</p>}
              {lastNotes && <p className="cls-note">{lastNotes}</p>}
              <LastNote lessonKey={lastUnit.key} />
            </>
          )}
        </article>

        <article
          className="cls-card cls-card--today cls-card--link"
          role="button"
          tabIndex={0}
          onClick={openLesson}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLesson(); } }}
          aria-label="Open lesson"
        >
          <h3>{unit.date === today ? 'Today' : shortDate(unit.date)}<span className="cls-open-pill">Open lesson</span></h3>
          {(lesson.learnedTopics || []).length > 0 ? (
            <ul className="cls-topics">{lesson.learnedTopics.map((t) => <li key={t.id || topicText(t)}>{topicText(t)}</li>)}</ul>
          ) : suggested ? (
            <p className="cls-plan"><span>Next in course</span>{topicText(suggested)}<em>{suggested.chapterTitle}</em></p>
          ) : <p className="cls-muted">No topic planned yet.</p>}
          {lesson.notes && <p className="cls-note">{lesson.notes}</p>}
        </article>

        <article className="cls-card cls-card--quiet">
          <h3>Next lesson</h3>
          {!sessions ? <p className="cls-muted">Loading…</p> : nextUnit
            ? <p>{shortDate(nextUnit.date)} · {nextUnit.startTime} <span className="cls-muted">({relative(nextUnit.date)})</span></p>
            : <p className="cls-muted">Not scheduled.</p>}
        </article>
      </div>

      <h2 className="cls-members-title">Students</h2>
      <div className="cls-members">
        {members.map((m) => (
          <MemberCard
            key={m.id}
            member={m}
            unit={unit}
            sessions={sessions}
            patchSessions={patchSessions}
            week={weekFor(m.id, m.student?.calculationEnabled !== false)}
            mistakes={mistakes.filter((x) => x.studentId === m.id)}
            onCheckMistake={onCheckMistake}
            reports={(openReports || []).filter((r) => r.studentId === m.id).length}
            reviews={(pendingGrading || []).filter((g) => g.userId === m.id).length}
            onOpenReports={onOpenReports}
            onSelectStudent={onSelectStudent}
          />
        ))}
      </div>
      {offline && <p className="cls-muted">Offline — showing saved data.</p>}
    </>
  );
}

// One student of a taught group: progress, homework check, mistakes, Daily Practice, reports and a private note.
function MemberCard({ member, unit, sessions, patchSessions, week, mistakes, onCheckMistake, reports, reviews, onOpenReports, onSelectStudent }) {
  const { id, student, session, name } = member;
  const { showToast } = useToast();
  const [viewId, setViewId] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const noteUnit = useMemo(() => ({ ...unit, key: session.id, sessions: [session] }), [unit, session]);
  const note = useLessonNote(session.id);
  const mine = useMemo(() => (sessions ? sessions.filter((s) => sessionStudentId(s) === id) : null), [sessions, id]);
  const open = (mine || []).filter(homeworkOpen).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const go = (tab) => onOpenReports && onOpenReports({ id, name: firstName(name) }, tab);

  const patchOne = (sessionId, fields) => patchSessions((list) => list.map((x) => (x.id === sessionId ? { ...x, ...fields } : x)));
  // Paper homework (nothing submitted online): the same fields the student page's "Mark as completed" writes.
  const markDone = async (s) => {
    const fields = { isHomeworkCompleted: true, homeworkCompletedAt: new Date().toISOString() };
    patchOne(s.id, fields);
    try {
      await updateDoc(doc(db, 'sessions', s.id), { ...fields, ...lessonChanged() });
      showToast(`${firstName(name)}: homework marked as completed.`, 'success');
    } catch (err) {
      console.error(err);
      patchOne(s.id, { isHomeworkCompleted: false, homeworkCompletedAt: null });
      showToast('Could not save. Try again.', 'error');
    }
  };

  return (
    <section className="cls-member" aria-label={name}>
      <header className="cls-member-head">
        <button type="button" className="cls-roster-name" onClick={() => onSelectStudent && student && onSelectStudent(student.id)}>
          {name}
          <span className="cls-muted">{[student?.year || student?.level, student?.school].filter(Boolean).join(' · ')}</span>
        </button>
        <button type="button" className="cls-link" onClick={() => setNoteOpen((v) => !v)}>{note.exists ? 'Note ●' : '+ Note'}</button>
      </header>
      {noteOpen && <NotePad key={`pad:${session.id}`} unit={noteUnit} onClose={() => setNoteOpen(false)} />}

      <p className="cls-modal-label">Homework to check</p>
      {!mine ? <p className="cls-muted">Loading…</p> : open.length === 0 ? <p className="cls-muted">Nothing outstanding.</p> : (
        <ul className="cls-hw">
          {open.map((s) => (
            <li key={s.id}>
              <span className={`cls-hw-state${s.homeworkStatus === 'submitted' ? ' is-in' : ''}`}>{s.homeworkStatus === 'submitted' ? 'Submitted' : 'Not in'}</span>
              <span className="cls-hw-text">{String(s.homework).split('\n')[0]}</span>
              <span className="cls-muted">{shortDate(s.date)}</span>
              {s.homeworkStatus === 'submitted'
                ? <button type="button" className="cls-link" onClick={() => setViewId(s.id)}>Check</button>
                : <button type="button" className="cls-link" onClick={() => markDone(s)}>Mark done</button>}
            </li>
          ))}
        </ul>
      )}
      {mistakes.length > 0 && <div className="cls-hw-actions"><MistakeButtons mistakes={mistakes} onCheck={onCheckMistake} /></div>}
      <PaperMarkList sessions={mine} patchSessions={patchSessions} />

      <ClassProgressCard student={student} sessions={mine} />

      <p className="cls-modal-label">Daily Practice · {week.filter((d) => d.state === 'done').length}/{week.filter((d) => !d.future).length} this week</p>
      <WeekDots week={week} small />
      <SpecialTests student={student} name={name} compact />
      <div className="cls-member-acts">
        {reports > 0 && <button type="button" className="cls-link" onClick={() => go('reports')}>{reports} {reports === 1 ? 'report' : 'reports'}</button>}
        {reviews > 0 && <button type="button" className="cls-link" onClick={() => go('grading')}>{reviews} to review</button>}
        <ExamMistakesButton students={[{ id: student?.id, name: firstName(name) }]} />
      </div>

      {viewId && createPortal(
        <HomeworkSubmissionViewer
          sessionId={viewId}
          mode="teacher"
          onClose={() => setViewId(null)}
          onChecked={(sid) => patchOne(sid, { homeworkStatus: 'checked', isHomeworkCompleted: true })}
          onReopened={(sid) => patchOne(sid, { homeworkStatus: '', isHomeworkCompleted: false })}
        />,
        document.body,
      )}
    </section>
  );
}
