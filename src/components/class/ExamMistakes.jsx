import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { collection, documentId, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { subscribeLive } from '../../services/liveQueries';
import { getQuestionsByIds } from '../../services/contentLoader';
import { examMistakes, markReviewed, readReviewed, reviewedWith } from '../../utils/examMistakes';
import { pushExamReviewed, flushExamReviewed, syncOldExamReviewed } from '../../services/examReviewService';
import { useSplitLayout } from '../../utils/useSplitLayout';
import { SplitPanes, SplitLayoutToggle } from '../SplitPanes';
import WorkingOutCanvas from '../WorkingOutCanvas';
import { QuestionBody } from '../ScholarshipTest';
import HighlightLayer from './HighlightLayer';
import './exam-mistakes.css';

// Scales text AND boxes together. CSS `zoom` left rem-sized text unchanged in some browsers (only the boxes grew), so the
// content is laid out at 1/scale of the width and scaled with a transform; the outer box takes the scaled height.
function ScaledBox({ scale, children }) {
  const inner = useRef(null);
  const [height, setHeight] = useState(null);
  useEffect(() => {
    const el = inner.current;
    if (!el) return undefined;
    const measure = () => setHeight(Math.ceil(el.offsetHeight * scale));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scale]);
  return (
    <div style={{ height: height ?? 'auto', overflow: 'hidden' }}>
      <div ref={inner} style={{ width: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}

const EXAM_NAME = { 'sch-oc': 'OC', 'sch-selective': 'Selective', 'sch-acer': 'Scholarship' };
const ZOOM_KEY = 'sapere:exmZoom';
const ZOOM_MIN = 0.85;
const ZOOM_MAX = 2.2;
const readZoom = () => { try { const v = Number(localStorage.getItem(ZOOM_KEY)); return v >= ZOOM_MIN && v <= ZOOM_MAX ? v : 1.3; } catch { return 1.3; } };
const weekText = (w) => new Date(`${w}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

// Items: { id: questionId, who: [{ id, name }] } plus examId + weekId (exam mistakes) or title + when (past papers).
// Full screen: one missed question at a time, question on the left, notepad on the right.
export function ReviewPage({ items, onDone, onClose, readOnly = false }) {
  const { layout, canChoose, setLayoutChoice, split, setSplit } = useSplitLayout();
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [pane, setPane] = useState('question');
  const [loaded, setLoaded] = useState({ id: '', question: null });
  const [highlighting, setHighlighting] = useState(false);
  const [zoom, setZoom] = useState(readZoom);
  // Highlights are pixel positions, so a size change clears them (they would no longer sit on the words).
  const changeZoom = (step) => { setMarks({}); setZoom((z) => {
    const next = Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z + step)) * 100) / 100;
    try { localStorage.setItem(ZOOM_KEY, String(next)); } catch { /* not saved */ }
    return next;
  }); };
  const [marks, setMarks] = useState({}); // { questionId: strokes } — kept only while this page is open
  const item = items[Math.min(index, items.length - 1)];
  const strokes = (item && marks[item.id]) || [];
  const setStrokes = (next) => setMarks((cur) => ({ ...cur, [item.id]: next }));

  useEffect(() => {
    if (!item) return undefined;
    let cancelled = false;
    getQuestionsByIds([item.id]).then(({ docs }) => { if (!cancelled) setLoaded({ id: item.id, question: docs[0] || null }); });
    return () => { cancelled = true; };
  }, [item]);

  const go = (step) => { setShowAnswer(false); setPane('question'); setIndex((i) => Math.max(0, Math.min(items.length - 1, i + step))); };
  const ready = item && loaded.id === item.id;

  const questionPane = (
    <div className="exm-question">
      {!ready ? <p className="exm-muted">Loading…</p> : loaded.question ? (
        <HighlightLayer key={item.id} active={highlighting} strokes={strokes} onChange={setStrokes}>
          <ScaledBox scale={zoom}>
            <QuestionBody key={`${item.id}:${showAnswer}`} q={loaded.question} review={showAnswer} />
          </ScaledBox>
        </HighlightLayer>
      ) : <p className="exm-muted">This question is no longer in the question bank ({item.id}).</p>}
    </div>
  );
  const notePane = (
    <div className="exm-note">
      {item && <WorkingOutCanvas key={item.id} isSubmitted={false} hideTitle />}
    </div>
  );

  return createPortal(
    <div className="exm" role="dialog" aria-modal="true" aria-label={item?.title ? 'Past paper mistakes' : 'Exam mistakes'}>
      <header className="exm-top">
        <button type="button" className="exm-btn" onClick={onClose}>Back</button>
        {item && (
          <div className="exm-title">
            <b>{Math.min(index, items.length - 1) + 1} / {items.length} · {item.title || EXAM_NAME[item.examId] || item.examId}</b>
            <span>{readOnly ? 'Missed' : `Missed by ${item.who.map((w) => w.name).join(', ')}`} · {item.when || `week of ${weekText(item.weekId)}`}</span>
          </div>
        )}
        {canChoose && <SplitLayoutToggle layout={layout} onChange={setLayoutChoice} />}
        {layout === 'tabs' && <button type="button" className="exm-btn" onClick={() => setPane(pane === 'question' ? 'note' : 'question')}>{pane === 'question' ? 'Notes' : 'Question'}</button>}
        {item && (
          <>
            <button type="button" className="exm-btn" aria-label="Smaller text" disabled={zoom <= ZOOM_MIN} onClick={() => changeZoom(-0.15)}>A−</button>
            <button type="button" className="exm-btn" aria-label="Larger text" disabled={zoom >= ZOOM_MAX} onClick={() => changeZoom(0.15)}>A+</button>
            <button type="button" className={`exm-btn${highlighting ? ' exm-btn--hl' : ''}`} aria-pressed={highlighting} onClick={() => setHighlighting((v) => !v)}>🖍 Highlight</button>
            {strokes.length > 0 && <button type="button" className="exm-btn" onClick={() => setStrokes(strokes.slice(0, -1))}>Undo</button>}
            {strokes.length > 0 && <button type="button" className="exm-btn" onClick={() => setStrokes([])}>Clear</button>}
            <button type="button" className="exm-btn" disabled={index === 0} onClick={() => go(-1)}>‹ Prev</button>
            <button type="button" className="exm-btn" disabled={index >= items.length - 1} onClick={() => go(1)}>Next ›</button>
            <button type="button" className="exm-btn exm-btn--primary" onClick={() => setShowAnswer((v) => !v)}>{showAnswer ? 'Hide answer' : 'Show answer'}</button>
            {!readOnly && <button type="button" className="exm-btn exm-btn--done" onClick={() => { onDone(item); setShowAnswer(false); }}>✓ Reviewed</button>}
          </>
        )}
      </header>
      <div className="exm-body">
        {item ? (
          <SplitPanes layout={layout} split={split} onSplitChange={setSplit} first={questionPane} second={notePane} activePane={pane === 'question' ? 'first' : 'second'} />
        ) : <p className="exm-muted exm-empty">All reviewed. 🎉</p>}
      </div>
    </div>,
    document.body,
  );
}

// Button for the Class page: shows only when the lesson's students have missed exam questions.
// students: [{ id, name }] — profile ids. Their profiles are listened to (shared listener, one document each).
export default function ExamMistakesButton({ students }) {
  const ids = students.map((s) => s.id).filter(Boolean).join(',');
  const [profiles, setProfiles] = useState({});
  const [open, setOpen] = useState(false);
  const [reviewedTick, setReviewedTick] = useState(0);

  useEffect(() => {
    const stop = ids.split(',').filter(Boolean).map((id) => subscribeLive(
      `user:${id}`,
      () => query(collection(db, 'users'), where(documentId(), '==', id)),
      ({ docs }) => setProfiles((cur) => ({ ...cur, [id]: docs[0] || null })),
    ));
    return () => stop.forEach((fn) => fn());
  }, [ids]);

  const items = useMemo(
    () => examMistakes(students.map((s) => ({ id: s.id, name: s.name, specialWeekly: profiles[s.id]?.specialWeekly })), (id) => reviewedWith(id, profiles[id])),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ids stands for students; reviewedTick re-reads this device's list
    [ids, profiles, reviewedTick],
  );
  const done = (item) => {
    item.who.forEach((w) => { markReviewed(w.id, item.id); pushExamReviewed(w.id, [item.id]); });
    setReviewedTick((n) => n + 1);
  };
  // Marks made on this device before they were shared with students: copy them to the profiles once.
  useEffect(() => {
    ids.split(',').filter(Boolean).forEach((id) => {
      if (profiles[id] === undefined) return;
      syncOldExamReviewed(id, readReviewed(id), profiles[id]?.examReviewed);
    });
  }, [ids, profiles]);

  if (!items.length && !open) return null;
  return (
    <>
      <button type="button" className="exm-open" onClick={() => setOpen(true)}>Review exam mistakes ({items.length})</button>
      {open && <ReviewPage items={items} onDone={done} onClose={() => { setOpen(false); flushExamReviewed(); }} />}
    </>
  );
}
