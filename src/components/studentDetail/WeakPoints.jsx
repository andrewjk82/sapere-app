import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
import { lessonChanged } from '../../utils/lessonChanged';
import { db } from '../../firebase/config';
import { getPastPaper } from '../../services/contentLoader';
import { sectionName } from '../../utils/pastPapers';
import { getAssignedCurriculumTopics } from '../../utils/curriculumTopicOptions';
import { baselineOf, examsSoon, homeworkLessons, kindInfo, markedPaperIds, MIN_QUESTIONS, studentWeakness, topicsSet, WATCH_BELOW, WEAK_BELOW, weaknessByChapter } from '../../utils/studentWeakness';
import useTopicHistory from '../../hooks/useTopicHistory';
import { withHistory } from '../../utils/topicHistory';
import { examGap, monthlyResults } from '../../utils/lessonBrief';
import { useToast } from '../../context/ToastContext';
import { ReviewPage } from '../class/ExamMistakes';
import ClassHomeworkModal from '../ClassHomeworkModal';

// Teacher only: one student's weak points from past papers, homework, Daily Practice and Exam Prep together.
// Lessons and practice results are already loaded by the page; opening this tab adds one Firestore read (Exam Prep), and
// the year's Daily Practice results per topic when the student has practised since they were last read on this device.
const TONE = { weak: 'r', watch: 'a', good: 'g', few: 'n' };
const LEVEL = { weak: 'Weak', watch: 'Watch', good: 'Good', few: 'Too few' };
const FOLLOW = { weak: ['r', 'Still weak'], better: ['a', 'Better'], waiting: ['n', 'Waiting'], fixed: ['g', 'Fixed'] };
const FOLLOW_NEXT = { weak: 'Teach it again before more practice.', better: 'One more set should do it.' };
const FILTERS = [['attention', 'Weak and watch'], ['gap', 'Good at home, weak in papers'], ['all', 'All topics']];
const COLUMNS = [['homework', 'Homework'], ['practice', 'Practice'], ['examPrep', 'Exam Prep'], ['paper', 'Papers']];
const tone = (pct) => (pct < WEAK_BELOW ? 'r' : pct < WATCH_BELOW ? 'a' : 'g');
const monthName = (key) => new Date(`${key}-15T12:00:00`).toLocaleDateString('en-AU', { month: 'short' });
const shortDate = (k) => (k ? new Date(`${k}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '');
const num = (n) => (Number.isInteger(n) ? n : n.toFixed(1));
const name = (t) => [t.code, t.title].filter(Boolean).join(' ');
const inDays = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
const EVIDENCE_SHOWN = 8;

// How one topic has gone, a bar a month. Only drawn when there are at least two months to compare.
function Months({ topic }) {
  const months = monthlyResults(topic);
  if (months.length < 2) return null;
  return (
    <ol className="sd-wp-months" aria-label="Right answers by month">
      {months.map((m) => (
        <li key={m.month} title={`${m.n} questions`}>
          <b>{m.pct}%</b>
          <span className="sd-wp-bar"><i className={`is-${tone(m.pct)}`} style={{ height: `${Math.max(4, m.pct)}%` }} /></span>
          <small>{monthName(m.month)}</small>
        </li>
      ))}
    </ol>
  );
}

function Evidence({ topic, onSolve, onOpenHomework }) {
  const [all, setAll] = useState(false);
  const rows = all ? topic.evidence : topic.evidence.slice(0, EVIDENCE_SHOWN);
  return (
    <div className="sd-wp-evidence">
      <ul>
        {rows.map((r, i) => (
          <li key={i}>
            <span className="sd-wp-date">{shortDate(r.date)}</span>
            <span className="sd-wp-what">
              <b>{r.title}</b>
              {r.skipped ? <small>Every question marked ✗, so it looks not done. Not counted.</small> : r.wrong?.length > 0 && <small>Lost marks on {r.wrong.map((w) => (r.source === 'paper' ? `Q${w.label}` : w.label)).join(', ')}</small>}
              {r.running && <small>total so far</small>}
            </span>
            <span className="sd-wp-score">{num(r.got)}/{num(r.total)}{r.unit === 'marks' ? ' marks' : ''}</span>
            {r.source === 'paper' && r.wrong.length > 0 && <button type="button" className="sd-ch-pill" onClick={() => onSolve(r)}>Solve together</button>}
            {r.source === 'homework' && r.wrong.length > 0 && <button type="button" className="sd-ch-pill" onClick={onOpenHomework}>Homework tab</button>}
          </li>
        ))}
      </ul>
      {topic.evidence.length > EVIDENCE_SHOWN && !all && <button type="button" className="sd-hw-toggle" onClick={() => setAll(true)}>Show all {topic.evidence.length}</button>}
    </div>
  );
}

// "Set homework" on a weak topic: the Class page's own homework window, with the topic ready and a choice of lesson.
function SetHomework({ topic, student, sessions, onClose }) {
  const [lessons] = useState(() => homeworkLessons(sessions));       // fixed while open, so a live update cannot move the choice
  const [id, setId] = useState(lessons[0]?.session.id || '');
  const lesson = lessons.find((l) => l.session.id === id)?.session;
  const option = useMemo(() => getAssignedCurriculumTopics(student || {}).find((t) => t.id === topic.topicId)
    || { id: topic.topicId, code: topic.code, title: topic.title, label: [topic.code, topic.title].filter(Boolean).join(' · '), chapterId: topic.chapterId, chapterTitle: topic.chapterTitle }, [student, topic]);
  if (!lesson) return null;
  return createPortal(
    <ClassHomeworkModal
      key={id}
      unit={{ sessions: [lesson] }}
      student={student}
      sessions={sessions}
      focus={{ topic: option, kind: topic.kind, baseline: { before: baselineOf(topic) } }}
      soloNote={lesson.groupId ? 'For this student only, not the whole group. If you save homework for the group later, it replaces this.' : ''}
      lessonPicker={(
        <div className="cls-pp-courses cls-hw-lessons" role="group" aria-label="Lesson this homework is set on">
          {lessons.map(({ session, due }) => (
            <button key={session.id} type="button" aria-pressed={session.id === id} onClick={() => setId(session.id)}>
              {shortDate(session.date)} lesson{due ? ` · due ${shortDate(due)}` : ''}
            </button>
          ))}
        </div>
      )}
      onSaved={() => {}}
      onClose={onClose}
    />,
    document.body,
  );
}

export default function WeakPoints({ student, accountUid, sessions, practice, calculation, onGoTab }) {
  const { showToast } = useToast();
  const [papers, setPapers] = useState({});
  const [paperProblem, setPaperProblem] = useState(false);
  const [examPrep, setExamPrep] = useState({ uid: '', state: null, failed: false });
  const [filter, setFilter] = useState('attention');
  const [open, setOpen] = useState('');
  const [review, setReview] = useState(null);
  const [setting, setSetting] = useState(null);

  const paperKey = markedPaperIds(sessions).join('|');
  useEffect(() => {
    if (!paperKey) return undefined;
    let cancelled = false;
    Promise.allSettled(paperKey.split('|').map(getPastPaper)).then((results) => {
      if (cancelled) return;
      setPaperProblem(results.some((r) => r.status === 'rejected' || !r.value));
      setPapers(Object.fromEntries(results.filter((r) => r.value).map((r) => [r.value.id, r.value])));
    });
    return () => { cancelled = true; };
  }, [paperKey]);

  useEffect(() => {
    if (!accountUid) return undefined;
    let cancelled = false;
    getDoc(doc(db, 'users', accountUid, 'examPrep', 'state'))
      .then((snap) => { if (!cancelled) setExamPrep({ uid: accountUid, state: snap.exists() ? snap.data() : null, failed: false }); })
      .catch(() => { if (!cancelled) setExamPrep({ uid: accountUid, state: null, failed: true }); });
    return () => { cancelled = true; };
  }, [accountUid]);

  // The recent results are live on this page: read the older ones again only when these change.
  const practiceSignal = useMemo(() => (practice || []).map((s) => `${s.id}:${s.score ?? ''}:${s.extraSummary?.rounds ?? ''}:${s.offlineSets?.length ?? ''}`).sort().join(','), [practice]);
  // No recent result: still loading, or none at all. Wait before believing it, or every visit would look like a change.
  const [waited, setWaited] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setWaited(true), 3000); return () => window.clearTimeout(t); }, []);
  const { days: olderDays } = useTopicHistory(accountUid, 'page', practiceSignal || waited ? practiceSignal : null);
  const allPractice = useMemo(() => withHistory(practice, olderDays), [practice, olderDays]);

  const exams = useMemo(() => examsSoon(student), [student]);
  const view = useMemo(() => studentWeakness({
    exams, sessions, papers, practice: allPractice, calculation, examPrep: examPrep.uid === accountUid ? examPrep.state : null,
  }), [exams, sessions, papers, allPractice, calculation, examPrep, accountUid]);
  const chapters = useMemo(() => weaknessByChapter(filter === 'all' ? view.topics : filter === 'gap' ? view.topics.filter(examGap) : view.topics.filter((t) => t.level === 'weak' || t.level === 'watch')), [view, filter]);

  const already = useMemo(() => topicsSet(sessions), [sessions]);
  const canSet = useMemo(() => homeworkLessons(sessions).length > 0, [sessions]);

  if (!sessions) return <p className="sd-muted">Loading…</p>;
  if (!view.topics.length) return <section className="sd-tile"><h3 className="sd-h">Weak points</h3><p className="sd-muted" style={{ margin: 0 }}>Nothing to go on yet. This fills in once homework or a past paper is marked, or the student does Daily Practice.</p></section>;

  const solve = (row) => setReview({
    sessionId: row.sessionId,
    paperId: row.paper.id,
    items: row.wrong.map((w) => ({ id: w.id, title: [`Q${w.label}`, w.token && sectionName(w.token)].filter(Boolean).join(' · '), when: row.title, who: [{ id: row.sessionId, name: 'this student' }] })),
  });
  const solved = async (item) => {
    const { sessionId, paperId } = review;
    try {
      await updateDoc(doc(db, 'sessions', sessionId), { [`paperMarks.${paperId}.reviewed`]: arrayUnion(item.id), ...lessonChanged() });
      setReview((cur) => (cur ? { ...cur, items: cur.items.filter((i) => i.id !== item.id) } : cur));
    } catch (err) {
      console.error(err);
      showToast('Could not save. Try again.', 'error');
    }
  };
  const show = (id) => {
    if (!view.topics.some((t) => t.topicId === id)) return;
    if (!view.topics.some((t) => t.topicId === id && (t.level === 'weak' || t.level === 'watch'))) setFilter('all');
    setOpen(id);
    setTimeout(() => document.getElementById(`wp-${id}`)?.scrollIntoView({ block: 'center' }), 0);
  };

  const setButton = (t) => (
    <button type="button" className="sd-btn sd-btn--soft sd-wp-set" disabled={!canSet} title={canSet ? undefined : 'Add a lesson first: homework is set on a lesson.'} onClick={() => setSetting(t)}>Set homework</button>
  );
  const setTag = (t) => already.has(t.topicId) && <small className="sd-wp-already">Homework set {shortDate(already.get(t.topicId))}</small>;

  return (
    <div className="sd-overview">
      {(paperProblem || examPrep.failed) && <p className="sd-error" role="alert">{[paperProblem && 'A past paper', examPrep.failed && 'Exam Prep'].filter(Boolean).join(' and ')} could not be loaded, so it is not counted here. Reload the page to try again.</p>}

      <section className="sd-tile">
        <h3 className="sd-h">Fix first <small>{view.counts.weak} weak · {view.counts.watch} to watch · {view.counts.good} good</small></h3>
        {exams.map((e) => (
          <p key={e.key} className="sd-wp-exam">
            <b>{e.label} {inDays(e.days)}.</b> {e.chapters.length ? 'Weak topics in its chapters come first.' : <>Its chapters are not chosen yet. <button type="button" className="sd-hw-toggle" onClick={() => onGoTab('hsc')}>Choose in Results</button></>}
          </p>
        ))}
        {view.fixFirst.length ? (
          <ol className="sd-wp-first">
            {view.fixFirst.map((t) => (
              <li key={t.topicId}>
                <span className="sd-tag sd-tag--r">{kindInfo(t.kind)?.label || 'Weak'}</span>
                <b>{name(t)}</b>
                <small>{t.year} · {t.chapterTitle}</small>
                {t.exam && <small className="sd-wp-inexam">In the {t.exam.label} {inDays(t.exam.days)}</small>}
                <p>{t.reason}</p>
                <p className="sd-wp-next">{kindInfo(t.kind)?.next}</p>
                {setTag(t)}
                <span className="sd-wp-acts">{setButton(t)}<button type="button" className="sd-hw-toggle" onClick={() => show(t.topicId)}>See why</button></span>
              </li>
            ))}
          </ol>
        ) : <p className="sd-muted" style={{ margin: 0 }}>No weak topic in what has been marked so far.</p>}
        {view.calculation && <p className="sd-wp-calc">Daily Calculation: <b>{view.calculation.pct}%</b> of the last {view.calculation.n} questions right.</p>}
      </section>

      {view.followUps.length > 0 && (
        <section className="sd-tile">
          <h3 className="sd-h">Did it work? <small>only questions answered after the homework was set</small></h3>
          {view.followUps.map((f) => (
            <div key={f.topicId} className="sd-ch">
              <button type="button" className="sd-wp-row" onClick={() => show(f.topicId)}>
                <span className={`sd-tag sd-tag--${FOLLOW[f.status][0]}`}>{FOLLOW[f.status][1]}</span>
                <span className="sd-wp-name">
                  <b>{name(f)}</b>
                  <small>Set {shortDate(f.setOn)}{f.note ? ` · ${f.note}` : ` · ${f.n} ${f.kind === 'exam' ? 'exam ' : ''}questions since. ${FOLLOW_NEXT[f.status] || ''}`}</small>
                </span>
                <span className="sd-wp-after">{f.before}%{f.status !== 'waiting' && <> → <b>{f.after}%</b></>}</span>
              </button>
            </div>
          ))}
        </section>
      )}

      <section className="sd-tile">
        <h3 className="sd-h">By topic
          <span className="sd-wp-filter" role="group" aria-label="Topics shown">
            {FILTERS.map(([key, label]) => <button key={key} type="button" className={`sd-ch-pill${filter === key ? ' is-active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
          </span>
        </h3>
        {!chapters.length && <p className="sd-muted" style={{ margin: 0 }}>{filter === 'gap' ? 'No topic like this. It needs at least two marked paper questions and five others on the same topic.' : 'Nothing weak or to watch.'}</p>}
        {chapters.length > 0 && <p className="sd-wp-heads" aria-hidden="true">{COLUMNS.map(([key, label]) => <span key={key}>{label}</span>)}<span>Overall</span></p>}
        {chapters.map((ch) => (
          <div key={ch.id}>
            <p className="sd-ch-group sd-wp-ch">{ch.year} · {ch.title}</p>
            {ch.topics.map((t) => (
              <div key={t.topicId} id={`wp-${t.topicId}`} className="sd-ch">
                <button type="button" className="sd-wp-row" aria-expanded={open === t.topicId} onClick={() => setOpen((cur) => (cur === t.topicId ? '' : t.topicId))}>
                  <span className={`sd-tag sd-tag--${TONE[t.level]}`}>{LEVEL[t.level]}</span>
                  <span className="sd-wp-name">
                    <b>{name(t)}</b>
                    {t.exam && <small>In the {t.exam.label}</small>}
                  </span>
                  {t.change !== null && Math.abs(t.change) >= 10 && <span className={`sd-wp-change ${t.change > 0 ? 'sd-up' : 'sd-down'}`} title="Last 30 days compared with before">{t.change > 0 ? '▲' : '▼'} {Math.abs(t.change)}</span>}
                  <span className="sd-wp-cells">
                    {COLUMNS.map(([key, label]) => {
                      const s = t.sources[key];
                      return s
                        ? <span key={key} className={`sd-wp-cell is-${tone(s.pct)}`}><em>{label} </em>{s.pct}%</span>
                        : <span key={key} className="sd-wp-cell is-none"><em>{label} </em>–</span>;
                    })}
                  </span>
                  <span className="sd-wp-mastery">{t.level === 'few' ? '—' : `${t.mastery}%`}</span>
                </button>
                {open === t.topicId && (
                  <>
                    {t.kind && <p className="sd-wp-why"><b>{kindInfo(t.kind).label}.</b> {t.reason} {kindInfo(t.kind).next}</p>}
                    {t.level === 'few' && <p className="sd-wp-why">{t.n === 0 ? 'No question' : `Only ${t.n} ${t.n === 1 ? 'question' : 'questions'}`} counted so far; {MIN_QUESTIONS} are needed to judge.</p>}
                    <Months topic={t} />
                    <p className="sd-wp-acts sd-wp-acts--row">{setButton(t)}{setTag(t)}</p>
                    <Evidence topic={t} onSolve={solve} onOpenHomework={() => onGoTab('homework')} />
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
        <p className="sd-muted sd-wp-foot">The % weighs past papers double and recent work more. Under 60% is weak, under 80% is to watch. Daily Practice includes extra rounds and goes back to December 2026.</p>
      </section>
      {setting && <SetHomework topic={setting} student={student} sessions={sessions} onClose={() => setSetting(null)} />}
      {review && <ReviewPage items={review.items} onDone={solved} onClose={() => setReview(null)} />}
    </div>
  );
}
