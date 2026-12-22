import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import LessonTopicPicker from '../schedule/LessonTopicPicker';
import { getAssignedCurriculumTopics } from '../../utils/curriculumTopicOptions';
import { findPreviousCoveredSession, findNextTopic } from '../../utils/lessonTopics';
import { recordFields } from '../../utils/lessonRecords';
import { saveLessonRecord } from '../../services/homeworkService';
import { PAPER_LIBRARY } from '../../data/paperLibrary';
import { useToast } from '../../context/ToastContext';
import '../class-page.css';

const day = (key) => new Date(`${key}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
const namesOf = (lesson) => lesson.sessions.map((s) => s.studentName || 'Student').join(', ');

function RecordModal({ lesson, students, sessions, onSaved, onClose }) {
  const { showToast } = useToast();
  const first = lesson.sessions[0];
  const [topics, setTopics] = useState([]);
  const [papers, setPapers] = useState([]);
  const [paper, setPaper] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const student = students.find((s) => s.id === first.studentId || s.uid === first.studentId) || null;
  const options = useMemo(() => (student ? getAssignedCurriculumTopics(student) : []), [student]);
  const nextUp = useMemo(() => {
    const prev = findPreviousCoveredSession(sessions || [], first);
    return prev ? findNextTopic(options, prev.learnedTopics, new Set(topics.map((t) => t.id))) : null;
  }, [sessions, first, options, topics]);

  const typed = paper.trim();
  const allPapers = typed && !papers.includes(typed) ? [...papers, typed] : papers;   // a name typed but not added still counts
  const toggle = (t) => setTopics((cur) => (cur.some((x) => x.id === t.id) ? cur.filter((x) => x.id !== t.id) : [...cur, t]));

  const save = async (fieldsFor, message) => {
    setBusy(true); setError('');
    try {
      const patches = new Map(lesson.sessions.map((s) => [s.id, fieldsFor(s)]));
      await saveLessonRecord(patches);
      onSaved(patches);
      showToast(message, 'success');
      onClose();
    } catch (err) {
      console.warn('[lesson records] save failed:', err?.code || err?.message || err);
      setError('Could not save. Check the connection and try again.');
      setBusy(false);
    }
  };

  return (
    <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label="Record lesson">
        <div className="cls-modal-head">
          <h3>Record lesson</h3>
          <button type="button" className="cls-x" aria-label="Close" disabled={busy} onClick={onClose}>×</button>
        </div>
        <p className="cls-muted cls-modal-for">{namesOf(lesson)} · {day(lesson.date)} {lesson.startTime}</p>

        <p className="cls-modal-label">Topics covered</p>
        <LessonTopicPicker options={options} selected={topics} onToggle={toggle} nextUp={nextUp} emptyText="No assigned curriculum found for this student." />

        <p className="cls-modal-label">Papers covered</p>
        {papers.length > 0 && (
          <div className="tdash-papers">
            {papers.map((p) => <button key={p} type="button" aria-label={`Remove ${p}`} onClick={() => setPapers((cur) => cur.filter((x) => x !== p))}>{p} ×</button>)}
          </div>
        )}
        <div className="tdash-paper-add">
          <input className="cls-modal-text" list="record-papers" value={paper} aria-label="Paper name" placeholder="Paper name" onChange={(e) => setPaper(e.target.value)} />
          <button type="button" className="cls-link" disabled={!typed} onClick={() => { setPapers(allPapers); setPaper(''); }}>Add another</button>
        </div>
        <datalist id="record-papers">{PAPER_LIBRARY.map((p) => <option key={p} value={p} />)}</datalist>

        <p className="cls-muted">This only records the lesson. No homework is set and the student is not notified.</p>
        {error && <p className="cls-flag" role="alert">{error}</p>}
        <div className="cls-edit-actions cls-modal-actions tdash-record-acts">
          <button type="button" className="cls-link" disabled={busy} onClick={() => save(() => ({ attendance: 'cancelled' }), 'Lesson marked as cancelled.')}>Lesson didn’t happen</button>
          <button type="button" className="cls-link" disabled={busy} onClick={() => save(() => ({ recordSkipped: true }), 'Removed from the list.')}>Nothing to record</button>
          <button type="button" className="cls-save" disabled={busy || (!topics.length && !allPapers.length)} onClick={() => save((s) => recordFields(s, { topics, papers: allPapers }), 'Lesson recorded.')}>{busy ? 'Saving…' : 'Save record'}</button>
        </div>
      </div>
    </div>
  );
}

// Opened from the teacher Dashboard's "Lessons to record" button: past lessons with nothing written down.
export default function LessonRecordsPage({ lessons, sessions, students, failed, onSaved, onBack }) {
  const [open, setOpen] = useState(null);
  const topRef = useRef(null);
  useEffect(() => { topRef.current?.scrollIntoView({ block: 'start' }); }, []);
  const days = useMemo(() => {
    const map = new Map();
    (lessons || []).forEach((l) => map.set(l.date, [...(map.get(l.date) || []), l]));
    return [...map];
  }, [lessons]);

  return (
    <>
      <div className="tdash tdash--page" ref={topRef}>
        <header className="tdash-top">
          <button type="button" className="tdash-btn" onClick={onBack}><ArrowLeft size={18} /> Dashboard</button>
          <h2>Lessons to record <em>{lessons?.length ?? ''}</em></h2>
        </header>
        <p className="tdash-empty">Lessons from the last 4 weeks with no topics, papers or homework. Parents get the week’s report on Monday at 8 am.</p>
        {lessons === null && <p className="tdash-empty">Loading lessons…</p>}
        {failed && <p className="tdash-empty" role="alert">Couldn’t load the lessons. Refresh the page to try again.</p>}
        {lessons?.length === 0 && !failed && <p className="tdash-empty">Every lesson has a record.</p>}
        <div className="tdash-groups">
          {days.map(([date, list]) => (
            <section key={date} className="tdash-card">
              <h3>{day(date)}</h3>
              {list.map((l) => (
                <button key={l.key} type="button" className="tdash-row" onClick={() => setOpen(l)}>
                  <span><b>{namesOf(l)}</b><small>{[l.startTime, l.subject].filter(Boolean).join(' · ')}</small></span>
                  <span className="tdash-go">Record</span>
                </button>
              ))}
            </section>
          ))}
        </div>
      </div>
      {open && <RecordModal lesson={open} students={students} sessions={sessions} onSaved={onSaved} onClose={() => setOpen(null)} />}
    </>
  );
}
