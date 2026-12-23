import { useMemo, useState } from 'react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../utils/lessonChanged';
import { db } from '../firebase/config';
import LessonTopicPicker from './schedule/LessonTopicPicker';
import { getAssignedCurriculumTopics, getStudentDisplayYear } from '../utils/curriculumTopicOptions';
import { findPreviousCoveredSession, findNextTopic, splitHomeworkExtra, composeHomework } from '../utils/lessonTopics';
import { toHistoryRow, topicHomeworkStates } from '../utils/homeworkTopicHistory';
import PastPaperPicker from './class/PastPaperPicker';
import TopicExamQuestions from './class/TopicExamQuestions';
import { lessonPapers, papersGiven, withPaperLines, withoutPaperLines } from '../utils/pastPapers';
import { useToast } from '../context/ToastContext';
import { notifyHomework } from '../utils/notifyHomework';
import { lessonsOnly } from '../utils/extraHomework';
import './class-page.css';

// "Assign homework" from the Class page: the same "Today covered" topic picker the Schedule lesson editor uses.
// The picked topics are the lesson's learnedTopics AND the homework (worksheet PDFs); the optional extra note is
// appended to the homework text. Past papers are a second tab: each is kept in `homeworkPapers` and as a line of the
// homework text, and does not count as a covered topic. One batched write to the lesson's session doc(s) — one per student in a group — and
// the same "New homework assigned" notice the Schedule sends.

//
// From a student's Weak points it opens with `focus` = { topic, kind, baseline }: the topic is already picked, or, for a topic that
// is weak in exams, exam questions on it are offered first. `lessonPicker` chooses the lesson; `soloNote` warns for a group.
//
// `extra`: homework set from the student's page without a lesson (utils/extraHomework.js). The unit then holds one homeworkOnly
// record; without an id it is new and is created on save, dated the day it is set. The teacher picks the due date.

const esc = (v = '') => String(v).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const todayKey = () => new Date().toLocaleDateString('en-CA');
const nextLessonDate = (sessions, studentId, after) => lessonsOnly(sessions)
  .filter((s) => s.studentId === studentId && (s.date || '') > (after || ''))
  .map((s) => s.date).sort()[0] || '';

export default function ClassHomeworkModal({ unit, student, sessions, onSaved, onClose, focus = null, lessonPicker = null, soloNote = '', extra: isExtra = false }) {
  const { showToast } = useToast();
  const lesson = unit.sessions[0];
  const studentId = lesson.studentId || lesson.groupStudents?.[0]?.studentId || '';
  const examFocus = focus?.kind === 'exam';
  const [selected, setSelected] = useState(() => {
    const had = Array.isArray(lesson.learnedTopics) ? lesson.learnedTopics : [];
    return !focus || examFocus || had.some((t) => t?.id === focus.topic.id) ? had : [...had, focus.topic];
  });
  const [papers, setPapers] = useState(() => lessonPapers(lesson));
  const [tab, setTab] = useState(examFocus ? 'papers' : 'topics');
  const [extra, setExtra] = useState(() => {
    const note = withoutPaperLines(splitHomeworkExtra(lesson.homework, Array.isArray(lesson.learnedTopics) ? lesson.learnedTopics : []), lessonPapers(lesson));
    return focus?.kind === 'forgotten' ? [note, `${focus.topic.code || focus.topic.title}: a short review, about 10 questions`].filter(Boolean).join('\n') : note;
  });
  const [due, setDue] = useState(() => (lesson.id ? lesson.homeworkDueDate || '' : nextLessonDate(sessions, studentId, lesson.date)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const options = useMemo(() => (student ? getAssignedCurriculumTopics(student) : []), [student]);
  const nextUp = useMemo(() => {
    const prev = findPreviousCoveredSession(sessions || [], lesson);
    return prev ? findNextTopic(options, prev.learnedTopics, new Set(selected.map((t) => t.id))) : null;
  }, [sessions, lesson, options, selected]);
  const hwStates = useMemo(
    () => topicHomeworkStates((sessions || []).filter((s) => s.studentId === studentId).map(toHistoryRow), { excludeSessionId: lesson.id, today: todayKey() }),
    [sessions, studentId, lesson.id],
  );

  const toggle = (topic) => setSelected((cur) => (cur.some((t) => t.id === topic.id) ? cur.filter((t) => t.id !== topic.id) : [...cur, topic]));

  // Papers any student of this lesson has had before, so the same one is not set twice by accident.
  const given = useMemo(() => {
    const who = new Set(unit.sessions.map((s) => s.studentId || studentId));
    return papersGiven((sessions || []).filter((s) => who.has(s.studentId)), { excludeIds: unit.sessions.map((s) => s.id) });
  }, [sessions, unit.sessions, studentId]);
  const studentYears = useMemo(() => [].concat(student?.assignedYear || student?.year || []).map((y) => Number(String(y).replace(/\D/g, ''))).filter(Boolean), [student]);
  const togglePaper = (paper) => setPapers((cur) => (cur.some((p) => p.id === paper.id) ? cur.filter((p) => p.id !== paper.id) : [...cur, paper]));

  const save = async () => {
    const homework = composeHomework(selected, withPaperLines(extra, papers));
    if (isExtra && !homework) { setError('Pick a topic or a past paper, or write a note.'); return; }
    setBusy(true); setError('');
    try {
      const stamp = new Date().toISOString();
      const patches = new Map();
      // What the weak topic was at when its homework was set, so Weak points can tell later whether it worked.
      const focusKept = focus?.baseline && (selected.some((t) => t.id === focus.topic.id) || papers.some((p) => p.topicId === focus.topic.id));
      const batch = writeBatch(db);
      const newRef = isExtra && !lesson.id ? doc(collection(db, 'sessions')) : null;
      unit.sessions.forEach((s) => {
        const sid = s.studentId || studentId;
        const fields = {
          learnedTopics: selected, homeworkPapers: papers, homework, reminderSent: false, updatedAt: stamp,
          homeworkDueDate: isExtra ? due : homework ? nextLessonDate(sessions, sid, lesson.date) : '',
          // Setting homework on a lesson whose homework was withdrawn (or that was only recorded late) gives it out again.
          ...(homework && s.homeworkStatus === 'deleted' ? { homeworkStatus: '' } : {}),
          ...(focusKept ? { homeworkFocus: [...(s.homeworkFocus || []).filter((f) => f.topicId !== focus.topic.id), { topicId: focus.topic.id, kind: focus.kind || '', before: focus.baseline.before, setOn: todayKey() }] } : {}),
        };
        if (!s.id) {
          batch.set(newRef, { ...s, ...fields, createdAt: serverTimestamp(), ...lessonChanged() });
          return;
        }
        patches.set(s.id, fields);
        batch.update(doc(db, 'sessions', s.id), { ...fields, ...lessonChanged() });
      });
      // A slow server ack must not leave the button on "Saving…": the write stays queued on the device.
      const queued = await Promise.race([batch.commit().then(() => false), new Promise((r) => { window.setTimeout(() => r(true), 10000); })]);
      onSaved((list) => list.map((x) => (patches.has(x.id) ? { ...x, ...patches.get(x.id) } : x)));

      const hadHomework = unit.sessions.some((s) => Boolean(s.homework));
      const changed = unit.sessions.some((s) => (s.homework || '') !== homework);
      if (homework && changed) {
        const title = hadHomework ? 'Homework updated' : 'New homework assigned';
        const subject = lesson.subject || 'lesson';
        const intro = isExtra ? `${title}.` : `${title} for your ${subject} session.`;
        const when = isExtra ? `Assigned: ${lesson.date}${due ? `\nDue: ${due}` : ''}` : `Date: ${lesson.date}\nTime: ${lesson.startTime} - ${lesson.endTime}`;
        // Not awaited: email can take seconds, and the toast outlives this modal.
        notifyHomework(unit.sessions.map((s) => ({
          name: s.studentName || 'Student',
          payload: {
            studentId: s.studentId, email: s.studentEmail || '', subject: title,
            text: `${intro}\n\n${when}\n\nHomework:\n${homework}`,
            html: `<p>${isExtra ? esc(intro) : `${esc(title)} for your <strong>${esc(subject)}</strong> session.`}</p><p>${isExtra ? esc(when).replace('\n', '<br>') : `${esc(lesson.date)} · ${esc(lesson.startTime)} - ${esc(lesson.endTime)}`}</p><h3 style="margin:18px 0 8px; color:#1e1b4b;">Homework</h3><p style="white-space:pre-wrap; margin:0;">${esc(homework)}</p>`,
            metadata: { type: hadHomework ? 'homework_updated' : 'homework_assigned', sessionId: s.id || newRef?.id || '', date: lesson.date, learnedTopics: selected, homework },
          },
        })), showToast);
      }
      if (queued) setError('');
      onClose();
    } catch (err) {
      console.error('Assign homework failed:', err);
      setError('Could not save. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  return (
    <div className="cls-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="cls-modal cls-modal--wide" role="dialog" aria-modal="true" aria-label={isExtra ? 'Extra homework' : 'Assign homework'}>
        <div className="cls-modal-head">
          <h3>{isExtra ? 'Extra homework' : 'Assign homework'}</h3>
          <button type="button" className="cls-x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <p className="cls-muted cls-modal-for">
          {unit.sessions.length > 1 ? `Group · ${unit.sessions.length} students` : (lesson.studentName || student?.name || 'Student')} · {isExtra ? `assigned ${lesson.date}` : `${lesson.date} ${lesson.startTime}`}
        </p>
        {lessonPicker}
        {soloNote && <p className="cls-muted cls-modal-for">{soloNote}</p>}
        <div className="cls-hw-tabs" role="tablist" aria-label="Homework type">
          <button type="button" role="tab" aria-selected={tab === 'topics'} onClick={() => setTab('topics')}>Topics{selected.length ? ` (${selected.length})` : ''}</button>
          <button type="button" role="tab" aria-selected={tab === 'papers'} onClick={() => setTab('papers')}>Past papers{papers.length ? ` (${papers.length})` : ''}</button>
        </div>
        {tab === 'topics' ? (
          <>
            <p className="cls-modal-label">{isExtra ? 'Topics to do' : 'Today covered — these become the homework'}</p>
            <LessonTopicPicker
              key={`${lesson.id}:${options.length > 0}`}
              options={options}
              selected={selected}
              onToggle={toggle}
              nextUp={nextUp}
              homeworkStates={hwStates}
              emptyText={`No assigned curriculum found${student ? ` for ${getStudentDisplayYear(student)}` : ''}.`}
            />
          </>
        ) : (
          <>
          {focus && <TopicExamQuestions topic={focus.topic} selected={papers} onToggle={togglePaper} sessions={(sessions || []).filter((s) => s.studentId === studentId)} currentId={lesson.id} />}
          <PastPaperPicker selected={papers} onToggle={togglePaper} given={given} studentYears={studentYears} />
          </>
        )}
        <p className="cls-modal-label">Extra note (optional)</p>
        <textarea className="cls-modal-text" rows={2} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. Exercise 5C Q1–10" />
        {isExtra && (
          <label className="cls-modal-label cls-hw-due">Due date
            <input type="date" value={due} min={lesson.date} onChange={(e) => setDue(e.target.value)} />
          </label>
        )}
        {error && <p className="cls-flag" role="alert">{error}</p>}
        <div className="cls-edit-actions cls-modal-actions">
          <button type="button" className="cls-link" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="cls-save" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save homework'}</button>
        </div>
      </div>
    </div>
  );
}
