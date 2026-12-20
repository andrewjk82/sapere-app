import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBodyScrollLock } from '../../utils/useBodyScrollLock';
import { createPortal } from 'react-dom';
import { ArrowLeft, ExternalLink, Send, FileText, PenLine, Loader2 } from 'lucide-react';
import WorkingOutCanvas from '../WorkingOutCanvas';
import PdfViewer from '../PdfViewer';
import { useSplitLayout } from '../../utils/useSplitLayout';
import { SplitPanes, SplitLayoutToggle } from '../SplitPanes';
import { loadHomeworkLocalChecked, saveHomeworkLocal, mergeHomeworkLocal, requestPersistentStorage } from '../../utils/homeworkLocalStore';
import { useWorksheetPdf } from '../../utils/useWorksheetPdf';
import { StudyTimerStartButton } from '../studyTimer/StudyTimerPill';
import HomeworkStorageWarning from './HomeworkStorageWarning';
import { submitHomework, studentDisplayName } from '../../services/homeworkService';
import { useTopicPdfMap } from '../../utils/useTopicPdfMap';
import WorksheetPlaceholder from './WorksheetPlaceholder';
import { toDriveOpenUrl, MAX_HOMEWORK_PAGES } from '../../utils/homework';

const waitForCanvasCommit = () => new Promise((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(resolve));
});
const SUBMIT_ERRORS = {
  empty: 'Write your working on the notepad before submitting.',
  'too-many-pages': `Homework can have at most ${MAX_HOMEWORK_PAGES} pages in total (all notebooks together). Remove or merge a few pages and submit again.`,
  'page-too-large': 'One page is too detailed to upload. Try splitting it across two pages.',
  'too-large': 'This homework is too large to upload. Try using fewer pages.',
  'already-checked': 'Your teacher has already checked this homework.',
  network: 'Couldn’t reach the server. Your work is saved on this device — check your internet connection, then press Submit again.',
};

const HomeworkWorkspace = ({ session, profile, user, status, onClose, onSubmitted }) => {
  useBodyScrollLock();
  const canvasRef = useRef(null);
  const draftLoadedRef = useRef(false);
  const saveTimerRef = useRef(0);
  const exportingRef = useRef(false);
  const topicDraftsRef = useRef({});
  const earlierDraftRef = useRef(null);
  const activeNotebookRef = useRef('');
  const topics = useMemo(() => (session?.learnedTopics || []).filter((t) => t?.id), [session?.learnedTopics]);
  const firstTopicId = topics[0]?.id || '';

  const topicIds = useMemo(() => topics.map((t) => t.id), [topics]);
  const worksheets = useTopicPdfMap(profile, topicIds);
  const pdfMap = worksheets.map;
  const [topicIdx, setTopicIdx] = useState(0);
  const [activeNotebook, setActiveNotebook] = useState(topics[0]?.id || '');
  const [hasEarlierNotes, setHasEarlierNotes] = useState(false);
  const [loadedSessionKey, setLoadedSessionKey] = useState('');
  const currentSessionKey = `${user?.uid || ''}:${session?.id || ''}`;
  const notebooksLoaded = loadedSessionKey === currentSessionKey;
  // Side by side or worksheet on top (the student's pick, per orientation); tabs on a phone.
  const { layout, canChoose, setLayoutChoice, split, setSplit } = useSplitLayout();
  const isWide = layout !== 'tabs';
  const [pane, setPane] = useState('pdf');
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total } while a long homework uploads
  const [error, setError] = useState('');
  // The saved work on this device could not be read: writing still works but is NOT saved (saving would
  // overwrite the real notebooks with this visit's blank ones). `loadAttempt` re-runs the load.
  const [storageError, setStorageError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  // Every notebook in memory → the device store (merged, never wiping). Used when the app is hidden / closed
  // and when this screen goes away, so writing done just before that is never lost to the autosave delay.
  const flushDraftRefs = (uid, sessionId) => {
    const change = { maps: { topicDrafts: topicDraftsRef.current } };
    if (earlierDraftRef.current) change.fields = { earlierCombinedDraft: earlierDraftRef.current };
    return mergeHomeworkLocal(uid, sessionId, change);
  };

  useEffect(() => {
    let cancelled = false;
    draftLoadedRef.current = false;
    const uid = user?.uid;
    const sessionId = session?.id;
    requestPersistentStorage();
    loadHomeworkLocalChecked(uid, sessionId)
      .then(({ ok, record }) => {
        if (cancelled) return;
        if (!ok) {
          setStorageError(true);
          setLoadedSessionKey(currentSessionKey);   // the pad is usable, but nothing is saved (draftLoadedRef stays false)
          return;
        }
        setStorageError(false);
        topicDraftsRef.current = record?.topicDrafts || {};
        earlierDraftRef.current = record?.earlierCombinedDraft || null;
        setHasEarlierNotes(Boolean(earlierDraftRef.current));
        const initialNotebook = firstTopicId || (earlierDraftRef.current ? '__earlier__' : '');
        activeNotebookRef.current = initialNotebook;
        setActiveNotebook(initialNotebook);
        setLoadedSessionKey(currentSessionKey);
        const initialDraft = initialNotebook === '__earlier__'
          ? earlierDraftRef.current
          : topicDraftsRef.current[initialNotebook];
        if (initialDraft) canvasRef.current?.loadPagesData(initialDraft);
        else canvasRef.current?.clear();
        draftLoadedRef.current = true;     // restored: autosave from here on
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      window.clearTimeout(saveTimerRef.current);
      // Leaving this homework (another tab, closed, account switch) before the debounced autosave ran:
      // the refs already hold the latest ink (handleInkChange), so save them now — the canvas may be gone.
      if (draftLoadedRef.current) flushDraftRefs(uid, sessionId);
    };
  }, [currentSessionKey, firstTopicId, user?.uid, session?.id, loadAttempt]);

  // Saves only the notebook that changed (merged into the stored record), so a save can never drop another
  // topic's notes.
  const persistDrafts = useCallback((key, data) => {
    if (!key || !data || !draftLoadedRef.current) return Promise.resolve(false);
    if (key === '__earlier__') earlierDraftRef.current = data;
    else topicDraftsRef.current = { ...topicDraftsRef.current, [key]: data };
    setHasEarlierNotes(Boolean(earlierDraftRef.current));
    return mergeHomeworkLocal(user?.uid, session?.id, key === '__earlier__'
      ? { fields: { earlierCombinedDraft: data } }
      : { maps: { topicDrafts: { [key]: data } } });
  }, [user?.uid, session?.id]);

  const switchNotebook = useCallback((nextKey) => {
    if (!nextKey || nextKey === activeNotebookRef.current) return;
    if (nextKey !== '__earlier__') {
      const nextTopicIdx = topics.findIndex((topic) => topic.id === nextKey);
      if (nextTopicIdx >= 0) setTopicIdx(nextTopicIdx);
    }
    window.clearTimeout(saveTimerRef.current);
    if (draftLoadedRef.current) {
      const currentData = canvasRef.current?.getPagesData();
      const currentKey = activeNotebookRef.current;
      if (currentData) persistDrafts(currentKey, currentData);
    }
    activeNotebookRef.current = nextKey;
    setActiveNotebook(nextKey);
    const nextData = nextKey === '__earlier__' ? earlierDraftRef.current : topicDraftsRef.current[nextKey];
    if (nextData) canvasRef.current?.loadPagesData(nextData);
    else canvasRef.current?.clear();
  }, [persistDrafts, topics]);

  const saveDraftNow = useCallback(() => {
    window.clearTimeout(saveTimerRef.current);
    if (!draftLoadedRef.current) return Promise.resolve(false);
    const draft = canvasRef.current?.getPagesData();
    return draft ? persistDrafts(activeNotebookRef.current, draft) : Promise.resolve(false);
  }, [persistDrafts]);

  const handleInkChange = useCallback(() => {
    if (exportingRef.current) return;
    if (!draftLoadedRef.current) return; // don't overwrite a draft before it's restored
    window.clearTimeout(saveTimerRef.current);
    const notebookKey = activeNotebookRef.current;
    const draft = canvasRef.current?.getPagesData();
    if (draft) {
      if (notebookKey === '__earlier__') earlierDraftRef.current = draft;
      else topicDraftsRef.current = { ...topicDraftsRef.current, [notebookKey]: draft };
    }
    saveTimerRef.current = window.setTimeout(() => {
      if (activeNotebookRef.current !== notebookKey) return;
      const latestDraft = canvasRef.current?.getPagesData();
      if (latestDraft) persistDrafts(notebookKey, latestDraft);
    }, 1200);
  }, [persistDrafts]);

  // The app going to the background or being closed: save now instead of after the autosave delay.
  const flushOnHideRef = useRef(() => {});
  useEffect(() => {
    flushOnHideRef.current = () => {
      if (!draftLoadedRef.current || exportingRef.current) return;
      window.clearTimeout(saveTimerRef.current);
      const latest = canvasRef.current?.getPagesData();
      const key = activeNotebookRef.current;
      if (latest && key) {
        if (key === '__earlier__') earlierDraftRef.current = latest;
        else topicDraftsRef.current = { ...topicDraftsRef.current, [key]: latest };
      }
      flushDraftRefs(user?.uid, session?.id);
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

  // Flush the pending (debounced) autosave before leaving, while the canvas ref
  // is still attached — an unmount cleanup would run after it's detached.
  const handleClose = () => {
    saveDraftNow();
    onClose?.();
  };

  const handleSubmit = async () => {
    setConfirming(false);
    setError('');
    setSubmitting(true);
    try {
      await saveDraftNow();
      exportingRef.current = true;
      const pageRecords = [];
      const activeKey = activeNotebookRef.current;
      const activeDraft = canvasRef.current?.getPagesData();
      try {
        // Which notebook the canvas currently shows. Exporting another topic replaces it, so the
        // student's own (active) notebook must be loaded back before it is exported — otherwise it
        // is exported as a copy of whatever topic was loaded just before it.
        let onCanvas = activeKey;
        for (const topic of topics) {
          const draft = topic.id === activeKey ? activeDraft : topicDraftsRef.current[topic.id];
          if (!draft) continue;
          if (onCanvas !== topic.id) {
            canvasRef.current?.loadPagesData(draft);
            await waitForCanvasCommit();
            onCanvas = topic.id;
          }
          // No `force`: returns every non-empty page for this notebook.
          const images = (await canvasRef.current?.exportPageImages()) || [];
          images.forEach((image) => pageRecords.push({ image, topicId: topic.id, topicLabel: topic.label || topic.title || topic.id }));
        }
        if (earlierDraftRef.current) {
          if (onCanvas !== '__earlier__') {
            canvasRef.current?.loadPagesData(earlierDraftRef.current);
            await waitForCanvasCommit();
            onCanvas = '__earlier__';
          }
          const images = (await canvasRef.current?.exportPageImages()) || [];
          images.forEach((image) => pageRecords.push({ image, topicId: null, topicLabel: 'Earlier combined notes' }));
        }
      } finally {
        // Exporting other notebooks temporarily replaces the canvas state. Put
        // the student's selected notebook back before re-enabling interaction.
        if (activeDraft) {
          canvasRef.current?.loadPagesData(activeDraft);
          await waitForCanvasCommit();
        }
        exportingRef.current = false;
      }
      const { originals, submittedPages } = await submitHomework({
        uid: user.uid,
        studentName: studentDisplayName(profile, user),
        session,
        pageRecords,
        onProgress: setUploadProgress,
      });
      await saveHomeworkLocal(user.uid, session.id, { submittedImages: originals, submittedPages });
      onSubmitted?.();
    } catch (err) {
      setError(SUBMIT_ERRORS[err?.message] || 'Submission failed — your work is saved on this device. Try again.');
    } finally {
      exportingRef.current = false;
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const activeTopic = topics[topicIdx];
  const rawPdf = activeTopic ? pdfMap[activeTopic.id] : '';
  const worksheet = useWorksheetPdf(rawPdf);


  const pdfPane = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {topics.length > 1 && (
        <div style={{ display: 'flex', gap: 6, padding: '8px 10px', overflowX: 'auto', borderBottom: '1px solid #e2e8f0', background: '#fff' }}>
          {topics.map((t, i) => (
            <button
              key={t.id}
              type="button"
              disabled={submitting}
              onClick={() => { setTopicIdx(i); switchNotebook(t.id); }}
              style={{
                whiteSpace: 'nowrap', padding: '6px 12px', borderRadius: 999, border: '1px solid',
                borderColor: i === topicIdx ? '#7c3aed' : '#e2e8f0',
                background: i === topicIdx ? '#f5f3ff' : '#fff',
                color: i === topicIdx ? '#6d28d9' : '#475569', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
              }}
            >
              {t.label || t.title || t.id}
            </button>
          ))}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, position: 'relative', background: '#f1f5f9' }}>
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
      </div>
      {rawPdf && (
        <a
          href={toDriveOpenUrl(rawPdf)}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', padding: '8px', fontSize: '0.78rem', fontWeight: 700, color: '#6d28d9', background: '#fff', borderTop: '1px solid #e2e8f0' }}
        >
          <ExternalLink size={14} /> Open in Google Drive
        </a>
      )}
    </div>
  );

  const notesPane = (
    <div style={{ height: '100%', minHeight: 0, padding: 8, display: 'flex', flexDirection: 'column' }}>
      {storageError && <HomeworkStorageWarning onRetry={() => setLoadAttempt((n) => n + 1)} />}
      {(topics.length > 1 || hasEarlierNotes) && (
        <div style={{ display: 'flex', gap: 6, padding: '0 0 8px', overflowX: 'auto', flexShrink: 0 }}>
          {topics.map((topic) => (
            <button key={topic.id} type="button" disabled={!notebooksLoaded || submitting} onClick={() => switchNotebook(topic.id)} style={{ whiteSpace: 'nowrap', padding: '6px 12px', borderRadius: 999, border: '1px solid', borderColor: activeNotebook === topic.id ? '#7c3aed' : '#e2e8f0', background: activeNotebook === topic.id ? '#f5f3ff' : '#fff', color: activeNotebook === topic.id ? '#6d28d9' : '#475569', fontWeight: 700, fontSize: '0.78rem' }}>
              {topic.label || topic.title || topic.id} notes
            </button>
          ))}
          {hasEarlierNotes && (
            <button type="button" disabled={!notebooksLoaded || submitting} onClick={() => switchNotebook('__earlier__')} style={{ whiteSpace: 'nowrap', padding: '6px 12px', borderRadius: 999, border: '1px solid', borderColor: activeNotebook === '__earlier__' ? '#7c3aed' : '#e2e8f0', background: activeNotebook === '__earlier__' ? '#f5f3ff' : '#fff', color: activeNotebook === '__earlier__' ? '#6d28d9' : '#475569', fontWeight: 700, fontSize: '0.78rem' }}>
              Earlier notes
            </button>
          )}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div style={{ flex: 1, minHeight: 0, display: 'flex', pointerEvents: notebooksLoaded && !submitting ? 'auto' : 'none' }}>
          <WorkingOutCanvas ref={canvasRef} isSubmitted={false} hideTitle maxPages={MAX_HOMEWORK_PAGES} onInkChange={handleInkChange} />
        </div>
      </div>
    </div>
  );

  // SplitPanes keeps one stable element tree for every layout, so rotating or switching layout never
  // remounts the notepad (and its ink).

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
        <button type="button" onClick={handleClose} aria-label="Back" style={{ border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', padding: 6 }}>
          <ArrowLeft size={20} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: '#1e1b4b' }}>Homework</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {session?.date} · {topics.map((t) => t.label || t.title || t.id).join(', ')}
          </div>
        </div>
        <StudyTimerStartButton />
        {canChoose && <SplitLayoutToggle layout={layout} onChange={setLayoutChoice} />}
        <button
          type="button"
          disabled={submitting}
          onClick={() => setConfirming(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 12, border: 0, background: 'linear-gradient(135deg, #a78bfa, #7c3aed)', color: '#fff', fontWeight: 800, cursor: submitting ? 'wait' : 'pointer', opacity: submitting ? 0.8 : 1 }}
        >
          {/* `spin` keyframes are defined globally in src/index.css; there is no `.spin` class. */}
          {submitting ? <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Send size={16} />}
          {submitting ? (uploadProgress && uploadProgress.total > 1 ? `Uploading ${Math.min(uploadProgress.done + 1, uploadProgress.total)}/${uploadProgress.total}…` : 'Submitting…') : status === 'submitted' ? 'Resubmit' : 'Submit'}
        </button>
      </div>

      {status === 'submitted' && (
        <div style={{ padding: '8px 14px', background: '#f5f3ff', color: '#6d28d9', fontSize: '0.8rem', fontWeight: 700 }}>
          Submitted — you can keep editing and resubmit until your teacher checks it.
        </div>
      )}
      {error && (
        <div role="alert" style={{ padding: '8px 14px', background: '#fef2f2', color: '#b91c1c', fontSize: '0.82rem', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {!isWide && (
        <div style={{ display: 'flex', gap: 6, padding: 8, background: '#fff', borderBottom: '1px solid #e2e8f0' }}>
          {[['pdf', 'Worksheet', FileText], ['notes', 'Notes', PenLine]].map(([key, label, Icon]) => (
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

      <SplitPanes layout={layout} split={split} onSplitChange={setSplit} first={pdfPane} second={notesPane} activePane={pane === 'pdf' ? 'first' : 'second'} />

      {confirming && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'grid', placeItems: 'center', zIndex: 10001 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 24, maxWidth: 360, width: 'calc(100% - 32px)' }}>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1e1b4b' }}>Submit your homework?</div>
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Your teacher will be notified and can see every page you wrote.</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setConfirming(false)} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700 }}>Cancel</button>
              <button type="button" onClick={handleSubmit} style={{ padding: '8px 14px', borderRadius: 10, border: 0, background: '#7c3aed', color: '#fff', fontWeight: 800 }}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
};

export default HomeworkWorkspace;
