import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBodyScrollLock } from '../../utils/useBodyScrollLock';
import { createPortal } from 'react-dom';
import { ArrowLeft, CheckCircle2, FileText, Images, Loader2, PenLine, X } from 'lucide-react';
import WorkingOutCanvas from '../WorkingOutCanvas';
import PdfViewer from '../PdfViewer';
import ChallengeReviewView from '../challenge/ChallengeReviewView';
import { useSplitLayout } from '../../utils/useSplitLayout';
import { SplitPanes, SplitLayoutToggle } from '../SplitPanes';
import SubmittedPages from './SubmittedPages';
import { loadHomeworkLocalChecked, mergeHomeworkLocal, requestPersistentStorage } from '../../utils/homeworkLocalStore';
import HomeworkStorageWarning from './HomeworkStorageWarning';
import { useWorksheetPdf } from '../../utils/useWorksheetPdf';
import { StudyTimerStartButton } from '../studyTimer/StudyTimerPill';
import { fetchAnswerKeys } from '../../services/homeworkService';
import { useTopicPdfMap } from '../../utils/useTopicPdfMap';
import WorksheetPlaceholder from './WorksheetPlaceholder';
import { getHomeworkQuestionIndex, getQuestionsByIds } from '../../services/contentLoader';
import { resolveHomeworkQuestion } from '../../utils/homeworkQuestionLink';
import { isSafeImageDataUrl } from '../../utils/homework';
import { wrongQuestions, redoStoreUid, draftHasInk, redoState, redoSummary, shortTopicLabel, homeworkReferenceFor } from '../../utils/homeworkRedo';
import { groupMarksByTopic, markKey } from '../../utils/homeworkMarking';

const SPIN = { animation: 'spin 0.8s linear infinite' };
const GLYPH = { c: '✓', x: '✗', h: '½' };
const MARK_BG = { c: '#10b981', x: '#ef4444', h: '#f59e0b' };

// Local storage key: a separate "uid" so this never touches the real homework record.
// The teacher's copy in a lesson ("Check the mistake") is kept apart from anything of their own.
const storeUid = redoStoreUid;
const lessonStoreUid = (studentId) => `lesson-${studentId}`;

/**
 * Redo the questions the teacher marked wrong (✗ / ½). Worksheet on the left, the
 * wrong questions as thin boxes above a notepad on the right. After writing something
 * the student can look at the answer and say "Got it" / "Still wrong". Notes and
 * verdicts live only on this device (no Firestore writes), so the teacher can look at
 * them in class; the only read is the answer image, cached on the device.
 *
 * `teacher` ({ studentId, studentName, studentProfile, onDone }) opens the same screen for the
 * teacher in the student's next lesson ("Check the mistake"), to go through it together. The
 * teacher's notes stay on the teacher's device; "Done together" calls onDone.
 */
const HomeworkRedo = ({ item, user, profile, onClose, teacher = null }) => {
  useBodyScrollLock();
  const storeKey = teacher ? lessonStoreUid(teacher.studentId) : storeUid(user?.uid);
  const pdfProfile = teacher ? teacher.studentProfile : profile;
  const canvasRef = useRef(null);
  const draftsRef = useRef({});
  const statusRef = useRef({});
  const loadedRef = useRef(false);
  const saveTimerRef = useRef(0);
  const activeKeyRef = useRef('');

  const questions = useMemo(() => wrongQuestions(item?.marks, item?.topics), [item?.marks, item?.topics]);
  const topicById = useMemo(() => new Map((item?.topics || []).map((t) => [t.id, t])), [item?.topics]);
  const [activeKey, setActiveKey] = useState(questions[0]?.key || '');
  const [inkMap, setInkMap] = useState({});
  const [statusMap, setStatusMap] = useState({});
  const [ready, setReady] = useState(false);
  const topicIds = useMemo(() => (item?.topics || []).map((t) => t?.id).filter(Boolean), [item?.topics]);
  const worksheets = useTopicPdfMap(pdfProfile, topicIds);
  const pdfMap = worksheets.map;
  const [questionIndex, setQuestionIndex] = useState({});
  const [linkedQuestion, setLinkedQuestion] = useState(null);
  // Side by side or worksheet on top (the student's pick, per orientation); tabs on a phone.
  const { layout, canChoose, setLayoutChoice, split, setSplit } = useSplitLayout();
  const isWide = layout !== 'tabs';
  const [pane, setPane] = useState('notes');
  const [sheet, setSheet] = useState(null); // { loading } | { error } | { images }
  const [showSubmitted, setShowSubmitted] = useState(false); // the pages handed in, in place of the new notes

  const sessionId = item?.sessionId;
  const active = questions.find((q) => q.key === activeKey) || null;
  const sourceMatch = useMemo(() => active
    ? resolveHomeworkQuestion(homeworkReferenceFor(active), questionIndex)
    : { status: 'missing' }, [active, questionIndex]);

  useEffect(() => {
    let cancelled = false;
    getHomeworkQuestionIndex().then((index) => { if (!cancelled) setQuestionIndex(index); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Saved redo work could not be read: writing works but is not saved (see HomeworkStorageWarning).
  const [storageError, setStorageError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadedRef.current = false;
    const uid = storeKey;
    requestPersistentStorage();
    loadHomeworkLocalChecked(uid, sessionId)
      .then(({ ok, record }) => {
        if (cancelled) return;
        if (!ok) { setStorageError(true); setReady(true); return; }   // usable, not saved (loadedRef stays false)
        setStorageError(false);
        draftsRef.current = record?.redoDrafts || {};
        statusRef.current = record?.redoStatus || {};
        setStatusMap({ ...statusRef.current });
        setInkMap(Object.fromEntries(Object.entries(draftsRef.current).map(([k, d]) => [k, draftHasInk(d)])));
        const first = questions[0]?.key || '';
        activeKeyRef.current = first;
        setActiveKey(first);
        if (draftsRef.current[first]) canvasRef.current?.loadPagesData(draftsRef.current[first]);
        else canvasRef.current?.clear();
        loadedRef.current = true;
        setReady(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      window.clearTimeout(saveTimerRef.current);
      // Leaving before the debounced autosave ran: draftsRef already holds the latest ink (captureActive).
      if (loadedRef.current) mergeHomeworkLocal(uid, sessionId, { maps: { redoDrafts: draftsRef.current, redoStatus: statusRef.current } });
    };
  }, [storeKey, sessionId, questions, loadAttempt]);

  // Merged into the stored record (per question), so a save never drops other questions' work.
  const persist = useCallback(() => {
    if (!loadedRef.current) return Promise.resolve(false);
    return mergeHomeworkLocal(storeKey, sessionId, {
      maps: { redoDrafts: draftsRef.current, redoStatus: statusRef.current },
    });
  }, [storeKey, sessionId]);


  const captureActive = useCallback(() => {
    const key = activeKeyRef.current;
    const data = canvasRef.current?.getPagesData();
    if (!key || !data) return;
    draftsRef.current = { ...draftsRef.current, [key]: data };
    setInkMap((prev) => ({ ...prev, [key]: draftHasInk(data) }));
  }, []);

  const handleInkChange = useCallback(() => {
    if (!loadedRef.current) return; // don't overwrite a saved draft before it is restored
    window.clearTimeout(saveTimerRef.current);
    captureActive();
    saveTimerRef.current = window.setTimeout(() => { captureActive(); persist(); }, 1200);
  }, [captureActive, persist]);

  // The app going to the background or being closed: save now instead of after the autosave delay.
  const flushOnHideRef = useRef(() => {});
  useEffect(() => {
    flushOnHideRef.current = () => {
      if (!loadedRef.current) return;
      window.clearTimeout(saveTimerRef.current);
      captureActive();
      persist();
    };
  });
  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState === 'hidden') flushOnHideRef.current(); };
    const onPageHide = () => flushOnHideRef.current();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  const openLinkedQuestion = async (redoQuestion) => {
    const match = resolveHomeworkQuestion(homeworkReferenceFor(redoQuestion), questionIndex);
    if (match.status !== 'matched') return;
    const { docs } = await getQuestionsByIds([match.questionId]);
    const question = docs.find((q) => q.id === match.questionId);
    if (question) setLinkedQuestion(question);
  };

  const selectQuestion = (nextQuestion) => {
    const key = typeof nextQuestion === 'string' ? nextQuestion : nextQuestion?.key;
    if (!key) return;
    if (key === activeKeyRef.current) {
      if (typeof nextQuestion === 'object') openLinkedQuestion(nextQuestion);
      return;
    }
    window.clearTimeout(saveTimerRef.current);
    if (loadedRef.current) { captureActive(); persist(); }
    activeKeyRef.current = key;
    setActiveKey(key);
    setSheet(null);
    const next = draftsRef.current[key];
    if (next) canvasRef.current?.loadPagesData(next);
    else canvasRef.current?.clear();
    if (typeof nextQuestion === 'object') openLinkedQuestion(nextQuestion);
  };

  const handleClose = () => {
    window.clearTimeout(saveTimerRef.current);
    if (loadedRef.current) { captureActive(); persist(); }
    onClose?.();
  };

  const checkAnswer = async () => {
    if (!active) return;
    if (layout === 'tabs') setPane('pdf');   // the answer opens over the worksheet
    setSheet({ loading: true });
    const topicId = active.topicId;
    const keys = await fetchAnswerKeys([topicId]);
    if (activeKeyRef.current !== active.key) return; // moved on while loading
    const entry = keys[topicId];
    if (entry?.error) { setSheet({ error: 'Couldn’t load the answer. Check your connection and try again.' }); return; }
    if (!entry) { setSheet({ error: 'There is no answer for this topic yet.' }); return; }
    const own = (entry.sections || []).filter((s) => s.key === active.section);
    const images = (own.length ? own : entry.sections || []).flatMap((s) => s.images || []).filter(isSafeImageDataUrl);
    setSheet(images.length ? { images } : { error: 'There is no answer for this topic yet.' });
  };

  const practiseInSapere = async () => {
    if (active) openLinkedQuestion(active);
  };

  const verdict = (state) => {
    if (!active) return;
    statusRef.current = { ...statusRef.current, [active.key]: state };
    setStatusMap({ ...statusRef.current });
    persist();
    setSheet(null);
    if (layout === 'tabs') setPane('notes');
  };

  const store = { ink: inkMap, status: statusMap };
  const summary = redoSummary(questions, store);
  const rawPdf = active ? pdfMap[active.topicId] : '';
  const worksheet = useWorksheetPdf(rawPdf);
  const activeInk = Boolean(inkMap[activeKey]);

  const pdfPane = (
    <div style={{ height: '100%', minHeight: 0, position: 'relative', background: '#f1f5f9' }}>
      {rawPdf ? (
        <PdfViewer
          src={worksheet.src}
          loading={worksheet.loading}
          fallback={worksheet.fallback} storageKey={worksheet.fileId}
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <WorksheetPlaceholder status={worksheets.status} error={worksheets.error} onRetry={worksheets.retry} />
      )}
      {sheet && (
        <div style={{ position: 'absolute', inset: 8, background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', boxShadow: '0 12px 32px rgba(15,23,42,0.22)', display: 'flex', flexDirection: 'column', zIndex: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderBottom: '1px solid #eef2f7' }}>
            <strong style={{ flex: 1, color: '#1e1b4b', fontSize: '0.9rem' }}>Answer · question {active?.label}</strong>
            <button type="button" aria-label="Close answer" onClick={() => { setSheet(null); if (layout === 'tabs') setPane('notes'); }} style={{ border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', padding: 4 }}><X size={18} /></button>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 10 }}>
            {sheet.loading && <Loader2 size={22} style={{ ...SPIN, display: 'block', margin: '30px auto', color: '#94a3b8' }} />}
            {sheet.error && <div role="alert" style={{ color: '#b91c1c', fontWeight: 700, textAlign: 'center', padding: 24 }}>{sheet.error}</div>}
            {sheet.images?.map((src, i) => (
              <img key={i} src={src} alt="Answers" style={{ display: 'block', width: '100%', height: 'auto' }} />
            ))}
          </div>
          {sheet.images && (
            <div style={{ display: 'flex', gap: 8, padding: 10, borderTop: '1px solid #eef2f7' }}>
              <button type="button" onClick={() => verdict('again')} style={{ flex: 1, padding: '10px', borderRadius: 12, border: '1.5px solid #fdba74', background: '#fff7ed', color: '#c2410c', fontWeight: 800, cursor: 'pointer' }}>Still wrong</button>
              <button type="button" onClick={() => verdict('got')} style={{ flex: 1, padding: '10px', borderRadius: 12, border: 0, background: '#10b981', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>Got it</button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // The ✗ / ½ the teacher gave, above the worksheet and the notes, so the student sees what was
  // wrong while redoing it (the score in the header covers the ✓). A chip picks that question for the notepad.
  const marksByTopic = Object.fromEntries(Object.entries(groupMarksByTopic(item?.marks))
    .map(([topicId, sections]) => [topicId, sections
      .map(({ section, items }) => ({ section, items: items.filter(({ mark }) => mark !== 'c') }))
      .filter(({ items }) => items.length > 0)])
    .filter(([, sections]) => sections.length > 0));
  const topicOrder = [...(item?.topics || []).map((t) => t.id), ...Object.keys(marksByTopic)]
    .filter((id, i, all) => marksByTopic[id] && all.indexOf(id) === i);
  const marksStrip = topicOrder.length > 0 && (
    <div style={isWide
      ? { background: '#fff', borderRight: '1px solid #e2e8f0', padding: '6px 8px 10px', width: 112, overflowY: 'auto', flexShrink: 0 }
      : { background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '6px 12px 8px', maxHeight: '24vh', overflowY: 'auto', flexShrink: 0 }}>
      {topicOrder.map((topicId) => marksByTopic[topicId].map(({ section, items }) => (
        <div key={`${topicId}|${section}`} style={isWide
          ? { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 4, marginTop: 8 }
          : { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 4 }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#94a3b8', marginRight: 4, lineHeight: 1.2 }}>
            {[shortTopicLabel(topicById.get(topicId)) || topicId, section].filter((v, i, all) => v && all.indexOf(v) === i).join(' · ')}
          </span>
          {items.map(({ label, mark }) => {
            const key = markKey(topicId, section, label);
            const wrong = mark !== 'c';
            const state = wrong ? redoState(key, store) : null;
            const selected = key === activeKey;
            return (
              <button
                key={label}
                type="button"
                disabled={!wrong}
                onClick={() => selectQuestion({ key, topicId, section, label })}
                aria-pressed={wrong ? selected : undefined}
                aria-label={`Question ${label}: ${mark === 'c' ? 'correct' : mark === 'x' ? 'incorrect' : 'half marks'}`}
                style={{ padding: isWide ? '6px 8px' : '3px 8px', textAlign: isWide ? 'left' : 'center', borderRadius: 8, border: 0, background: MARK_BG[mark], color: '#fff', fontWeight: 800, fontSize: '0.74rem', whiteSpace: 'nowrap', cursor: wrong ? 'pointer' : 'default', opacity: wrong || !activeKey ? 1 : 0.75, boxShadow: selected ? '0 0 0 2px #fff, 0 0 0 4px #4f46e5' : 'none' }}
              >
                {label} {GLYPH[mark]}{state === 'got' ? ' · got it' : state === 'again' ? ' · again' : state === 'writing' ? ' ·…' : ''}
              </button>
            );
          })}
        </div>
      )))}
    </div>
  );

  const notesPane = (
    <div style={{ height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative', padding: 8, gap: 8 }}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 8, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: '0.78rem', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {active ? `Question ${active.label}` : 'No wrong questions'}
          {!activeInk && active && ' — write your working first'}
        </div>
        <button
          type="button"
          disabled={!active || !activeInk || !ready}
          onClick={checkAnswer}
          style={{ padding: '7px 14px', borderRadius: 10, border: 0, background: activeInk ? '#7c3aed' : '#e2e8f0', color: activeInk ? '#fff' : '#94a3b8', fontWeight: 800, fontSize: '0.8rem', cursor: activeInk ? 'pointer' : 'not-allowed' }}
        >
          Check answer
        </button>
        {sourceMatch.status === 'matched' && (
          <button
            type="button"
            onClick={practiseInSapere}
            style={{ padding: '7px 14px', borderRadius: 10, border: '1.5px solid #c4b5fd', background: '#faf5ff', color: '#6d28d9', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
          >
            Practise in Sapere
          </button>
        )}
      </div>

      {storageError && <HomeworkStorageWarning onRetry={() => setLoadAttempt((n) => n + 1)} />}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', pointerEvents: ready ? 'auto' : 'none' }}>
        <WorkingOutCanvas ref={canvasRef} isSubmitted={false} hideTitle onInkChange={handleInkChange} />
      </div>
      {/* Covers the new notes without unmounting the pad, so nothing written is lost. */}
      {showSubmitted && (
        <div style={{ position: 'absolute', inset: 0, background: '#f8fafc', zIndex: 4 }}>
          <SubmittedPages uid={teacher ? teacher.studentId : user?.uid} sessionId={sessionId} topicId={active?.topicId} />
        </div>
      )}
      </div>

    </div>
  );

  // Same trick as HomeworkWorkspace: one stable tree for both layouts so the canvas is never remounted,
  // and the hidden narrow pane keeps its size (visibility, not display:none).

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
        <button type="button" onClick={handleClose} aria-label="Back" style={{ border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', padding: 6 }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: '#1e1b4b' }}>
            {teacher ? `Check the mistakes${teacher.studentName ? ` · ${teacher.studentName}` : ''}` : 'Redo wrong questions'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {[item?.mark, item?.date, (item?.topics || []).map((t) => t.label).join(', ')].filter(Boolean).join(' · ')}
          </div>
          {item?.comment && (
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4f46e5', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>“{item.comment}”</div>
          )}
        </div>
        {!teacher && <StudyTimerStartButton />}
        {canChoose && questions.length > 0 && <SplitLayoutToggle layout={layout} onChange={setLayoutChoice} />}
        {questions.length > 0 && (
          <button
            type="button"
            aria-pressed={showSubmitted}
            onClick={() => { setShowSubmitted((v) => !v); setPane('notes'); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1.5px solid', borderColor: showSubmitted ? '#7c3aed' : '#e2e8f0', background: showSubmitted ? '#7c3aed' : '#fff', color: showSubmitted ? '#fff' : '#475569', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            {showSubmitted ? <PenLine size={15} /> : <Images size={15} />} {showSubmitted ? 'New notes' : teacher ? 'Their submission' : 'My submission'}
          </button>
        )}
        <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 800, color: summary.got === summary.total && summary.total > 0 ? '#047857' : '#64748b', fontSize: '0.85rem' }}>
          <CheckCircle2 size={16} /> {summary.got}/{summary.total}
        </span>
        {teacher?.onDone && (
          <button
            type="button"
            onClick={() => {
              if (!window.confirm('Mark these mistakes as checked together? They will stop showing on the next lessons.')) return;
              window.clearTimeout(saveTimerRef.current);
              if (loadedRef.current) { captureActive(); persist(); }
              teacher.onDone();
            }}
            style={{ padding: '8px 12px', borderRadius: 10, border: 0, background: '#10b981', color: '#fff', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            Done together
          </button>
        )}
      </div>

      {!isWide && marksStrip}

      {!isWide && (
        <div style={{ display: 'flex', gap: 6, padding: 8, background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
          {[['notes', 'Notes', PenLine], ['pdf', 'Worksheet', FileText]].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPane(key)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px', borderRadius: 10, border: 0, background: pane === key ? '#ede9fe' : '#f8fafc', color: pane === key ? '#6d28d9' : '#64748b', fontWeight: 800 }}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      )}

      {questions.length === 0 ? (
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: '#64748b', fontWeight: 700 }}>Nothing to redo — every marked question was correct.</div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          {isWide && marksStrip}
          <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <SplitPanes layout={layout} split={split} onSplitChange={setSplit} first={pdfPane} second={notesPane} activePane={pane === 'pdf' ? 'first' : 'second'} />
          </div>
        </div>
      )}
      {linkedQuestion && (
        <ChallengeReviewView
          questions={[linkedQuestion]}
          userAnswers={['']}
          answerResults={[{ correct: false }]}
          onClose={() => setLinkedQuestion(null)}
          disableReport
        />
      )}
    </div>,
    document.body,
  );
};

export default HomeworkRedo;
