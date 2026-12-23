import { packReport } from '../utils/packReport';
import { syncSpecialWeekly } from '../services/specialWeeklyService';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { playAnswerResult } from '../utils/answerSound';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Flag, ChevronLeft, ChevronRight,
  Trophy, AlertTriangle, Check, Lightbulb, MessageSquare, PenLine,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db, wantsForcedLongPolling, requestForcedLongPolling, resetFirestoreCacheOncePerDay } from '../firebase/config';
import {
  doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, updateDoc, serverTimestamp, writeBatch, increment, deleteField,
} from 'firebase/firestore';
import { writeWithMedia } from '../utils/submissionMedia';
import { localCache } from '../services/localCacheService';
import { generateCalculationSet } from '../services/calculationGenerator';
import { generateLearningRecommendations } from '../utils/analyticsUtils';
import MathView, { toDisplayText } from './MathView';
import {
  fetchOrCreateDailyAssignment,
  prepareNextDailyAssignment,
  buildExtraRound,
  queueDailyAssignmentCompleted,
  markDailyAssignmentStarted,
  getAssignedChapters,
  fetchQuestionsByIds,
} from '../services/dailyAssignmentService';
import { applyLiveContent, liveLookupIds } from '../utils/liveQuestionContent';
import { updatePoolAfterQuiz } from '../services/practicePoolService';
import { flushExtraRounds } from '../services/extraRoundService';
import { addPendingRound, buildRound, loadRunningTotals, newestTotals, pendingXp } from '../utils/extraRoundStore';
import ExtraRoundsPanel from './challenge/ExtraRoundsPanel';
import {
  ensureCalcProgress,
  evaluateWeeklyProgress,
  getAutoModeStepIds,
  recordCalcSession,
  aggregateGroupResults,
} from '../services/calcProgressService';
import { notifyTeacherCalcStuck } from '../utils/challengeUtils';
import { resizeDataUrlImages, resizeDataUrlImage } from '../utils/imageResize';

// Sub-components
import ChallengeStartView from './challenge/ChallengeStartView';
import ChallengeQuizView from './challenge/ChallengeQuizView';
import ChallengeResultView from './challenge/ChallengeResultView';
import ChallengeReviewView from './challenge/ChallengeReviewView';
import SecretNoteView from './challenge/SecretNoteView';
import ReportModal from './challenge/ReportModal';
import {
  applyModeTimeScale,
  getModeBonusXp,
  getChallengeMode,
  isTimedSession,
} from '../constants/challengeModes';

// Custom hooks
import { useKeyboardActivity } from '../hooks/useKeyboardActivity';
import { useAntiCheat } from '../hooks/useAntiCheat';
import { useChallengeStatus } from '../hooks/useChallengeStatus';
import { useChallengeHistory } from '../hooks/useChallengeHistory';

// Secret Notebook (local-only mistake review)
import {
  FIRST_TRY, HINT_TRY, PRACTICE, usesAnswerAttempts, extraRoundXp, nextAttempt, pointsForAttempt, applyPartResults, pointsForParts, sessionScore,
} from '../utils/answerAttempts';
import { addMistakes, canGrade, getSyncSnapshot, getNoteCount, getDueCount, getNextDueAt } from '../utils/secretNote';
import { markLocalChallengeCompleted } from '../services/secretNoteBonusService';

// Answer matching (shared with ExamPrep)
import { answersMatch } from '../utils/answerMatching';
import {
  prepareShuffledMcOptions,
  gradeMcSelection,
} from '../utils/mcOptionShuffle';
import { parseHintSteps } from '../utils/hintSteps';
import { takePlanStart } from '../utils/planStart';
import { buildRecentPracticePatch } from '../utils/recentPractice';
import { queueWriteGroups } from '../utils/queueWriteGroups';
import { encodeTopics } from '../utils/topicHistory';
import { saveTopicHistory } from '../services/topicHistoryService';
import LoadingScreen from './LoadingScreen';
import { reporterName } from '../utils/avatarUtils';
import { slimResultsForDraft, storeDraftImages, hydrateDraftResults, clearDraftImages } from '../utils/quizDraftImages';

// FlameBuddy's hint bubble wants one plain string. `hint` is not always a
// string in the bank (some seeds store an array of step objects), and
// String(array) rendered "[object Object],[object Object]" in the bubble —
// go through the shared parser instead.
const hintTextOf = (q) => parseHintSteps(q?.hint).join('\n').trim();

// Utilities
import {
  CHALLENGE_YEAR,
  CHALLENGE_BLUEPRINT,
  CHALLENGE_CHAPTER_ID,
  CALC_ENGINE_VERSION,
  getChallengeBootCacheKey,
  getManualQuestionCacheKey,
  applyChallengeStatus,
  getChallengeStatusState,
  writeChallengeStatusMeta,
  queueChallengeStatusMeta,
  mergeChallengeBootCache,
  summarizeResults,
  summarizeByKey,
  adjustDifficultyMix,
  notifyTeacherChallengeCompleted,
  notifyTeacherPendingReview,
  updateAdminDailySummary,
  queueAdminDailySummary,
  pruneOldChallengeStats,
  createSessionSeed,
  correctQuestionAnswer,
  getEarnedXp,
  getChallengeMaxXp,
  getWorkingOutPages,
  normalizeMix,
  formatHistoryDate,
  getOptions,
  getOptionText,
  getChallengeBootMetaId,
} from '../utils/challengeUtils';

// A sub-question the teacher must check by hand — no machine-checkable
// answer exists (ChallengeQuizView renders no input for these; the student
// writes on the shared sketch board instead). Matches the same check used
// for top-level questions (`isGraphSketch` below).
const subNeedsTeacher = (sq) =>
  sq?.type === 'teacher_review' || sq?.type === 'graph_sketch' || sq?.requiresManualGrading === true;

const DailyChallenge = ({ onBack, setIsLocked, onOpenFeedback }) => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  // ── Quiz flow state ──
  const [step, setStep_] = useState('start');
  const setStep = (s) => { stepRef.current = s; setStep_(s); };
  const [currentIdx, setCurrentIdx] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [shuffledOptions, setShuffledOptions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const [answerResults, setAnswerResults] = useState([]);
  const [subAnswers, setSubAnswers] = useState({});
  const [questionComments, setQuestionComments] = useState([]);
  const [showHint, setShowHint] = useState(false);
  const [autoTransitionTimer, setAutoTransitionTimer] = useState(null);
  // 'correct' | 'wrong' | 'pending' | null — brief pastel flash right after grading
  const [flash, setFlash] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(null);
  // Daily Practice: which go this is on the current question, and which parts of a multi-part question are already right.
  const [attempt, setAttempt] = useState(FIRST_TRY);
  const [solvedParts, setSolvedParts] = useState({});
  // Duration (seconds) the countdown effect should run for from questionStartTime.
  // Normally the question's full (mode-scaled) timeLimit, but on draft-resume this
  // must be the fast-forwarded remaining time — see resumeDurationRef usage below.
  const resumeDurationRef = useRef(null);

  // ── Quiz session metadata ──
  const [challengeType, setChallengeType] = useState('daily');
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [calcSessionMeta, setCalcSessionMeta] = useState(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const isFinishingRef = useRef(false);
  // Briefly blocks taps after moving on, so a second tap on Next can't act on the new question.
  const [tapShield, setTapShield] = useState(false);
  const tapShieldTimerRef = useRef(null);
  useEffect(() => () => clearTimeout(tapShieldTimerRef.current), []);
  const [loading, setLoading] = useState(false);
  const [loadStage, setLoadStage] = useState('');
  const [challengeMode, setChallengeMode] = useState('normal');
  const challengeModeRef = useRef('normal');

  // ── Post-quiz state ──
  const [elapsedSeconds, setElapsedSeconds] = useState(null);
  const [analyticsRecs, setAnalyticsRecs] = useState(null);
  // Result screen: session XP + total count-up (set in finishQuiz before write).
  const [resultXpSnapshot, setResultXpSnapshot] = useState(null);

  // ── UI state ──
  const [viewMode, setViewMode] = useState('challenge');
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [workingOutByIdx, setWorkingOutByIdx] = useState({});
  const [workingOutPreview, setWorkingOutPreview] = useState(null);
  const [warnings, setWarnings] = useState(0);
  const [secretNoteKind, setSecretNoteKind] = useState(null);

  // ── Report modal state ──
  const [isReporting, setIsReporting] = useState(false);
  const [reportedQuestion, setReportedQuestion] = useState(null);
  // ref에도 저장 — submit 시 렌더링 타이밍과 무관하게 항상 정확한 문제를 참조
  const reportedQuestionRef = useRef(null);
  const [reportMessage, setReportMessage] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [isSubmittingCanvas, setIsSubmittingCanvas] = useState(false);

  // ── Refs ──
  const canvasRef = useRef(null);
  const answerInputRef = useRef(null);
  const quizStartTimeRef = useRef(null);
  // Always-current ref so useAntiCheat never captures a stale finishQuiz closure
  const finishQuizRef = useRef(null);
  const handleAnswerRef = useRef(null);
  const stepRef = useRef('idle'); // mirrors `step` so timer interval can read it without stale closure
  const sessionReviewCountRef = useRef(0);
  const sessionReportCountRef = useRef(0);
  // Auto-mode calc progress snapshot for the active session (so finishQuiz can
  // aggregate per-group results without an extra Firestore read).
  const calcAutoProgressRef = useRef(null);

  // ── Custom hooks ──
  const { markKeyboardActivity, markViewportKeyboardActivity, hasRecentKeyboardActivity } = useKeyboardActivity();

  const {
    todayCompleted, setTodayCompleted,
    abandonedToday, setAbandonedToday,
    calcCompletedToday, setCalcCompletedToday,
    calcAbandonedToday, setCalcAbandonedToday,
    todayStatusReady,
    studentProfile, setStudentProfile,
    chapterProgress, setChapterProgress,
    refreshStudentProfile,
  } = useChallengeStatus(user?.uid);

  const {
    history, dailyStats, fetchHistory,
  } = useChallengeHistory(user?.uid, {
    setTodayCompleted, setAbandonedToday, setCalcCompletedToday, setCalcAbandonedToday,
  });

  useAntiCheat({
    step,
    isAdmin,
    isReporting,
    showToast,
    hasRecentKeyboardActivity,
    markKeyboardActivity,
    markViewportKeyboardActivity,
    onFocusLost: () => setWarnings(w => w + 1),
    finishQuizRef,
  });

  // ── Quiz draft persistence — a timed session's clock keeps running even when the window is closed ──
  const draftKey = user?.uid ? `quiz_draft_${user.uid}` : null;
  const today = new Date().toLocaleDateString('en-CA');

  // Save draft on every meaningful state change while quiz is running.
  // We record savedAt so on return we can compute elapsed time precisely.
  // Working-out images go to IndexedDB once per answer (utils/quizDraftImages); the draft below only carries
  // them until IndexedDB has confirmed it holds them.
  const draftImagesStoredRef = useRef({});
  const [draftImagesTick, setDraftImagesTick] = useState(0);
  useEffect(() => {
    if (step !== 'quiz' || !user?.uid) return;
    let cancelled = false;
    storeDraftImages(user.uid, today, answerResults, draftImagesStoredRef.current).then((done) => {
      if (cancelled || Object.keys(done).length === 0) return;
      draftImagesStoredRef.current = { ...draftImagesStoredRef.current, ...done };
      setDraftImagesTick((n) => n + 1);
    });
    return () => { cancelled = true; };
  }, [step, answerResults, user?.uid, today]);

  useEffect(() => {
    if (step !== 'quiz' || !draftKey || questions.length === 0) return;
    const draft = {
      date: today,
      challengeType,
      currentSessionId,
      calcSessionMeta,
      questions,
      currentIdx,
      score,
      userAnswers,
      answerResults: slimResultsForDraft(answerResults, draftImagesStoredRef.current),
      shuffledOptions,
      subAnswers,
      timeLeft,
      attempt,
      solvedParts,
      savedAt: Date.now(),
    };
    try { localStorage.setItem(draftKey, JSON.stringify(draft)); } catch {}
  }, [step, currentIdx, score, userAnswers, answerResults, shuffledOptions, subAnswers, timeLeft, attempt, solvedParts, draftImagesTick]);

  // Clear draft when quiz finishes (normally or abandoned).
  const clearDraft = () => {
    if (draftKey) try { localStorage.removeItem(draftKey); } catch {}
    draftImagesStoredRef.current = {};
    clearDraftImages(user?.uid);
  };

  // On mount: check for an in-progress draft from today.
  // Fast-forward the timer: each question that would have timed out while the
  // window was closed is marked as wrong (0 points). If ALL questions expired,
  // auto-submit the quiz right away. Otherwise resume at the right question
  // with the correct remaining time.
  const [restoredDraft, setRestoredDraft] = useState(null);
  useEffect(() => {
    if (!draftKey) return;
    let cancelled = false;
    (async () => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.date !== today) { localStorage.removeItem(draftKey); clearDraftImages(user?.uid); return; }
      // Working-out images are kept in IndexedDB, not in the draft: put them back before anything uses the results.
      const hydrated = await hydrateDraftResults(user?.uid, draft.date, draft.answerResults);
      if (cancelled) return;
      draft.answerResults = hydrated.results;
      draftImagesStoredRef.current = hydrated.stored;

      // No clock, nothing to burn: an untimed session resumes exactly where the student left it.
      if (!isTimedSession(draft.challengeType)) {
        setRestoredDraft({ ...draft, allExpired: false });
        return;
      }

      // How many seconds elapsed since the window was closed?
      let elapsed = Math.max(0, (Date.now() - (draft.savedAt || Date.now())) / 1000);

      // Fast-forward: burn through questions whose time has expired.
      let idx = draft.currentIdx;
      let qTimeLeft = draft.timeLeft || 0;
      const ua = [...(draft.userAnswers || [])];
      const ar = [...(draft.answerResults || [])];

      while (elapsed > 0 && idx < draft.questions.length) {
        if (elapsed >= qTimeLeft) {
          // This question timed out while away — mark wrong if not yet answered.
          if (ua[idx] === null || ua[idx] === undefined) {
            ua[idx] = '__timeout__';
            ar[idx] = { correct: false, pointsEarned: 0, timedOut: true };
          }
          elapsed -= qTimeLeft;
          idx++;
          // Next question gets its full time limit.
          qTimeLeft = draft.questions[idx]?.timeLimit || 30;
        } else {
          qTimeLeft -= elapsed;
          elapsed = 0;
        }
      }

      const allExpired = idx >= draft.questions.length;
      setRestoredDraft({ ...draft, currentIdx: idx, userAnswers: ua, answerResults: ar, timeLeft: Math.floor(qTimeLeft), allExpired });
    } catch {}
    })();
    return () => { cancelled = true; };
  }, [draftKey]);

  // ── Convenience helpers ──
  const resetSessionAttentionCounts = () => {
    sessionReviewCountRef.current = 0;
    sessionReportCountRef.current = 0;
  };
  const markSessionReviewRequested  = () => { sessionReviewCountRef.current += 1; };
  const markSessionReportSubmitted  = () => { sessionReportCountRef.current += 1; };

  // window.innerWidth is read on every render — no React dep exists for resize.
  // Memoizing with [] would freeze at mount time.
  const viewportWidth = window.innerWidth;
  const isMobile = viewportWidth < 768;
  const isTabletCanvasLayout = viewportWidth >= 768 && viewportWidth < 1100;

  const currentQuestion = useMemo(() => questions[currentIdx] || null, [questions, currentIdx]);

  const assignedYears = useMemo(
    () => Array.isArray(studentProfile?.assignedYear)
      ? studentProfile.assignedYear
      : [studentProfile?.assignedYear || studentProfile?.year || CHALLENGE_YEAR],
    [studentProfile?.assignedYear, studentProfile?.year]
  );
  const assignedYear = assignedYears[0];

  const isGraphSketchQuestion = currentQuestion?.type === 'graph_sketch' || currentQuestion?.type === 'teacher_review' || currentQuestion?.requiresManualGrading === true;
  // The working-out sketch board now shows for ALL year levels:
  //  - graph_sketch questions always (even on mobile) so the image can be graded
  //  - Basic Calculation challenges always (even on mobile) so students can work out
  //  - every other question on non-mobile devices (split-screen layout)
  const showSplitScreen = Boolean(currentQuestion) && (
    isGraphSketchQuestion ||
    challengeType === 'calc' ||
    !isMobile
  );
  const showSideCanvas = showSplitScreen && !isTabletCanvasLayout && !isMobile;

  const getQuestionCount = (type) => type === 'calc' ? (studentProfile?.calcQuestionCount || 10) : (studentProfile?.dailyQuestionCount || 10);
  const TOTAL_QUESTIONS = questions.length || getQuestionCount(challengeType);

  // Memoize: each sub-question is worth 1 point; regular questions are worth 1 point
  const totalPossibleScore = useMemo(() => {
    const sum = questions.reduce((acc, q) => {
      const subCount = Array.isArray(q?.subQuestions) ? q.subQuestions.length : 0;
      return acc + (subCount > 0 ? subCount : 1);
    }, 0);
    return sum || TOTAL_QUESTIONS;
  }, [questions, TOTAL_QUESTIONS]);

  const hasCalculationTest = studentProfile?.calculationEnabled !== false;

  const FEEDBACK_SEEN_KEY = 'sapere:feedback:seenAt';
  const newFeedbackCount = useMemo(() => {
    try {
      const seenAt = localStorage.getItem(FEEDBACK_SEEN_KEY);
      const seenDate = seenAt ? new Date(seenAt) : null;
      let count = 0;
      for (const stat of history) {
        for (const r of stat.answerResults || []) {
          if (!r?.teacherFeedback) continue;
          if (!seenDate || (r.gradedAt && new Date(r.gradedAt) > seenDate)) count++;
        }
      }
      return count;
    } catch { return 0; }
  }, [history]);

  const handleViewFeedback = () => {
    try { localStorage.setItem(FEEDBACK_SEEN_KEY, new Date().toISOString()); } catch { /* */ }
    // Clear the dashboard "new comments" badge once the student opens feedback.
    if (user?.uid) updateDoc(doc(db, 'users', user.uid), { unreadFeedbackCount: 0 }).catch(() => {});
    setViewMode('history');
  };

  // Question-based correct count for display (a multi-part question counts as
  // correct only when every part is right). Keeps the headline/denominator in
  // terms of assigned questions while XP stays point-based.
  const resultQuestionsCorrect = useMemo(() => sessionScore(answerResults), [answerResults]);

  const learningInsights = useMemo(() => {
    if (dailyStats.length === 0) return [];

    const topicMistakes = {};
    const topicTotals = {};
    const topicLabels = {};

    dailyStats.forEach(stat => {
      // Prefer topicStats (always present in the main doc) over answerResults
      // which may only exist in the detail_snapshot subcollection for older records.
      if (stat.topicStats && Object.keys(stat.topicStats).length > 0) {
        Object.entries(stat.topicStats).forEach(([topicKey, data]) => {
          if (!topicKey || topicKey === 'undefined') return;
          topicLabels[topicKey] = data.label || topicKey.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          topicTotals[topicKey] = (topicTotals[topicKey] || 0) + (data.total || 0);
          topicMistakes[topicKey] = (topicMistakes[topicKey] || 0) + ((data.total || 0) - (data.correct || 0));
        });
      } else {
        // Fallback: use slim answerResults saved on the stat doc (new records only)
        const results = stat.answerResults || [];
        results.forEach((result, idx) => {
          const question = stat.questions?.[idx] || {};
          const topicKey = result.topicId || question.topicId || result.type || question.type || 'general';
          const topicLabel = result.topicTitle || question.topicTitle || topicKey.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          topicLabels[topicKey] = result.topicCode ? `${result.topicCode} ${topicLabel}` : topicLabel;
          topicTotals[topicKey] = (topicTotals[topicKey] || 0) + 1;
          if (!result.correct) topicMistakes[topicKey] = (topicMistakes[topicKey] || 0) + 1;
        });
      }
    });

    const insights = Object.keys(topicTotals)
      .filter(topic => topicTotals[topic] > 0)
      .map(topic => ({
        type: topicLabels[topic] || topic,
        errorRate: (topicMistakes[topic] || 0) / topicTotals[topic] * 100,
      }))
      .filter(insight => insight.errorRate > 30) // Only show if error rate > 30%
      .sort((a, b) => b.errorRate - a.errorRate)
      .slice(0, 3); // Top 3 problem areas

    return insights;
  }, [dailyStats]);



  // ── Load history when entering start/history screens ──
  // finishQuiz triggers its own refresh after writing.
  useEffect(() => {
    if (!user?.uid) return;
    if (viewMode === 'history' || step === 'start') {
      fetchHistory({ deriveStatus: step !== 'result' });
    }
  }, [user?.uid, viewMode, step, fetchHistory]);

  // Flame coach CTA on the result screen → open Review for missed questions.
  useEffect(() => {
    if (!user?.uid) return undefined;
    const onOpenReview = (e) => {
      if (e.detail?.uid && e.detail.uid !== user.uid) return;
      if (step !== 'result') return;
      setStep('review');
    };
    window.addEventListener('sapere:flame-open-review', onOpenReview);
    return () => window.removeEventListener('sapere:flame-open-review', onOpenReview);
  }, [user?.uid, step]);

  // ── Lazy-load detailed snapshots for lightweight calculation records ──
  // The calc parent doc keeps only summary fields; questions, selected answers
  // and per-question result metadata are fetched only when the detail modal opens.
  useEffect(() => {
    if (!selectedChallenge || !user?.uid) return;
    if (!selectedChallenge.hasDetailSnapshot || selectedChallenge.detailSnapshotLoaded) return;
    if (Array.isArray(selectedChallenge.questions) && selectedChallenge.questions.length > 0) return;

    const dateId = selectedChallenge.id || (selectedChallenge.timestamp && new Date(selectedChallenge.timestamp).toLocaleDateString('en-CA'));
    if (!dateId) return;
    const statColName = selectedChallenge.statCollection
      || (selectedChallenge.challengeType === 'calc' ? 'calc_stats' : 'daily_stats');

    let cancelled = false;
    (async () => {
      // Always resolve the loading state so the modal never spins forever
      // when the detail snapshot is missing or the read fails.
      const markLoaded = () => setSelectedChallenge(prev =>
        prev && prev.id === selectedChallenge.id ? { ...prev, detailSnapshotLoaded: true } : prev);
      try {
        const snapshotRef = doc(db, 'users', user.uid, statColName, dateId, 'detail_snapshot', 'main');
        const snap = await getDoc(snapshotRef);
        if (cancelled) return;
        if (!snap.exists()) {
          markLoaded();
          return;
        }
        const data = snap.data();
        
        // The bank's current solution (content CDN; Firestore only for ids it doesn't serve).
        // Options stay as answered: the stored answers and key refer to that order.
        let liveDocs = [];
        try { liveDocs = await fetchQuestionsByIds(liveLookupIds(data.questions)); } catch (err) { console.warn("Failed to fetch live questions:", err); }
        if (cancelled) return;
        const liveQuestions = applyLiveContent(data.questions || [], liveDocs, ['solution', 'solutionSteps', 'hint', 'graphData', 'subQuestions']);

        setSelectedChallenge(prev => {
          if (!prev || prev.id !== selectedChallenge.id) return prev;
          return {
            ...prev,
            questions: liveQuestions,
            userAnswers: data.userAnswers || [],
            answerResults: data.answerResults || [],
            detailSnapshotLoaded: true,
            detailSnapshotSavedAt: data.savedAt || null,
          };
        });
      } catch (e) {
        console.warn('detail snapshot fetch failed (non-fatal):', e?.code || e);
        if (!cancelled) markLoaded();
      }
    })();

    return () => { cancelled = true; };
  }, [selectedChallenge, user?.uid]);

  // ── Listen for forced resets (from teacher) ──
  useEffect(() => {
    const handleReset = () => {
      // Clear local storage draft immediately so it doesn't get restored
      clearDraft();
      
      // Abort active quiz/review and return to start
      setStep('start');
      setCurrentIdx(0);
      setUserAnswers([]);
      setAnswerResults([]);
      setSubAnswers({});
      setIsFinishing(false);
      setElapsedSeconds(null);
      setSelectedChallenge(null);
      showToast('Challenge was reset by your teacher. Starting over...', 'info');
    };
    window.addEventListener('sapere-challenge-reset-applied', handleReset);
    return () => window.removeEventListener('sapere-challenge-reset-applied', handleReset);
  }, [draftKey]);

  // ── Lazy-load working-out images for the open detail view ──
  // Heavy base64 canvas exports live in a sibling subcollection
  // (users/{uid}/{stat_collection}/{date}/working_out/{idx}) so the parent
  // record can stay under Firestore's 1 MB limit. We fetch them on-demand
  // when the user opens a challenge for review.
  useEffect(() => {
    setWorkingOutByIdx({});
    if (!selectedChallenge || !user?.uid) return;
    const results = Array.isArray(selectedChallenge.answerResults) ? selectedChallenge.answerResults : [];
    const indicesNeedingFetch = results
      .map((r, idx) => ({ r, idx }))
      .filter(({ r }) => r && r.hasWorkingOut && !r.workingOut && !(Array.isArray(r.workingOutPages) && r.workingOutPages.length > 0));
    if (!indicesNeedingFetch.length) return;

    const dateId = selectedChallenge.id || (selectedChallenge.timestamp && new Date(selectedChallenge.timestamp).toLocaleDateString('en-CA'));
    if (!dateId) return;
    const statColName = selectedChallenge.statCollection
      || (selectedChallenge.challengeType === 'calc' ? 'calc_stats' : 'daily_stats');

    let cancelled = false;
    (async () => {
      await Promise.allSettled(
        indicesNeedingFetch.map(async ({ idx }) => {
          try {
            const snap = await getDoc(doc(db, 'users', user.uid, statColName, dateId, 'working_out', String(idx)));
            if (!cancelled && snap.exists()) {
              const data = snap.data();
              setWorkingOutByIdx(prev => ({
                ...prev,
                [idx]: { workingOut: data.workingOut || null, workingOutPages: data.workingOutPages || [] },
              }));
            }
          } catch (e) {
            console.warn(`working_out[${idx}] fetch failed (non-fatal):`, e?.code || e);
          }
        })
      );
    })();
    return () => { cancelled = true; };
  }, [selectedChallenge, user?.uid]);

  // ── Shared quiz initialisation ──
  // Both calc and daily write an "abandoned" start record to Firestore before
  // any questions are shown — this is the crash-safety lock. On a normal
  // completion, finishQuiz overwrites it with completed:true.
  const initQuizState = (combinedQs) => {
    setQuestions(combinedQs);
    setUserAnswers(new Array(combinedQs.length).fill(null));
    setAnswerResults(new Array(combinedQs.length).fill(null));
    setCurrentIdx(0);
    setScore(0);
    resetSessionAttentionCounts();
  };

  const beginQuiz = (combinedQs) => {
    quizStartTimeRef.current = Date.now();
    setElapsedSeconds(null);
    setStep('quiz');
    setupQuestion(combinedQs[0], 0);
    if (setIsLocked) setIsLocked(true);
    setLoading(false);
    // FlameBuddy: setupQuestion() above already dispatched phase 'question' for Q0,
    // which is the working-out reminder. No separate quiz-start briefing.
  };

  const startCalculationQuiz = async (modeId = 'normal') => {
    const today = new Date().toLocaleDateString('en-CA');
    if (calcCompletedToday || calcAbandonedToday) {
      showToast("Today's Daily Calculation has already been used. Please try again tomorrow.", 'info');
      return;
    }

    const mode = getChallengeMode(modeId);
    challengeModeRef.current = mode.id;
    setChallengeMode(mode.id);
    setChallengeType('calc');
    const qCount = getQuestionCount('calc');

    // Resolve which calc topics to draw from.
    // Auto Mode: each group's current step (auto-adjusted weekly).
    // Manual Mode: the teacher's hand-picked assignedChapters (legacy behaviour).
    let calcTopics;
    calcAutoProgressRef.current = null;
    if (studentProfile?.calcAutoMode === true && user?.uid) {
      try {
        let progress = await ensureCalcProgress(user.uid);
        // On Mondays, evaluate last week and adjust steps before generating.
        const evalResult = await evaluateWeeklyProgress(user.uid, (alert) =>
          notifyTeacherCalcStuck({
            studentId: user.uid,
            studentName: studentProfile?.name || studentProfile?.firstName || 'A student',
            ...alert,
          }), progress);
        progress = evalResult.data || progress;
        calcAutoProgressRef.current = progress;
        calcTopics = getAutoModeStepIds(progress);
      } catch (e) {
        console.warn('Auto mode resolution failed, falling back to manual topics:', e);
        calcTopics = null;
      }
    }
    if (!calcTopics || calcTopics.length === 0) {
      calcTopics = (Array.isArray(studentProfile?.assignedChapters) ? studentProfile.assignedChapters : [])
        .filter(id => id.startsWith('calc-') || id.startsWith('clock-'));
    }
    const rawQs = generateCalculationSet(calcTopics, qCount, assignedYear, studentProfile?.calcTimeLimit || 30);
    const combinedQs = applyModeTimeScale(rawQs, mode.id);

    const sessionMeta = {
      engineVersion: CALC_ENGINE_VERSION,
      generationMode: 'local-random',
      seed: createSessionSeed(),
      startedAt: new Date().toISOString(),
      challengeMode: mode.id,
      modeBonusPercent: mode.bonusPercent,
      modeTimeScale: mode.timeScale,
    };
    setCurrentSessionId(today);
    setCalcSessionMeta(sessionMeta);
    initQuizState(combinedQs);
    // Lock immediately so auto-update can't reload the page during Firebase writes.
    if (setIsLocked) setIsLocked(true);

    // Enter the quiz immediately. The crash-safety lock writes below run in the
    // background (fire-and-forget) — awaiting them risked an infinite spinner,
    // since Firestore setDoc only resolves on backend ack and never rejects when
    // the connection is stalled (offline / quota).
    beginQuiz(combinedQs);
    setCalcAbandonedToday(true);
    mergeChallengeBootCache(user?.uid, { date: today, calcStatus: 'abandoned', calcCompletedToday: false, calcAbandonedToday: true, savedAt: Date.now() });

    // Firebase start-record (crash-safety lock) — non-blocking
    if (user?.uid) {
      const now = new Date();
      setDoc(doc(db, 'users', user.uid, 'calc_stats', today), {
        completed: false, abandoned: true, score: 0, total: qCount,
        challengeType: 'calc',
        challengeMode: mode.id,
        modeBonusPercent: mode.bonusPercent,
        timestamp: now.toISOString(), date: today,
        dateLabel: now.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }),
        questionCount: qCount,
        engineVersion: sessionMeta.engineVersion,
        generationMode: sessionMeta.generationMode,
        seed: sessionMeta.seed,
      }, { merge: true }).catch(e => console.warn('Calc start-lock write failed (non-fatal):', e?.code || e));
      writeChallengeStatusMeta(user.uid, today, 'calc', 'abandoned')
        .catch(e => console.warn('Calc status-meta write failed (non-fatal):', e?.code || e));
      updateAdminDailySummary({ userId: user.uid, date: today, challengeType: 'calc', score: 0, total: qCount, studentProfile, user })
        .catch(e => console.warn('Admin summary pre-write failed:', e));
    }
  };

  const startDailyQuiz = async (modeId = 'normal') => {
    let stage = 'setup'; // which step failed, shown in the error so a screenshot is enough to diagnose
    try {
      const mode = getChallengeMode(modeId);
      challengeModeRef.current = mode.id;
      setChallengeMode(mode.id);
      setChallengeType('daily');
      const qCount = getQuestionCount('daily');
      setLoading(true);
      const today = new Date().toLocaleDateString('en-CA');

      // Timeout guard: a Firestore write inside fetchOrCreateDailyAssignment
      // (new-assignment create / prep stamp) only resolves on backend ack, so a
      // stalled connection could hang here forever. Surface an error instead.
      // 12s was too tight for a first-of-the-day generation (pool read + select
      // + fetch + up to 4 top-up rounds, all sequential round trips) under
      // normal evening-peak latency — real, legitimate requests were losing
      // the race and surfacing as "Assignment load timed out" for students who
      // weren't actually stuck. 20s keeps the crash-safety guard but stops
      // penalising slow-but-succeeding requests.
      //
      // 2026-09-03: bumped 20s → 45s. A bulk write to the questions collection
      // ("dedupe-q2-sub-stems") bumped sync_meta/questions.membershipVersion
      // GLOBALLY, invalidating every student's practice_pool + next_prep. The
      // first Daily Practice of the day then rebuilds the pool from scratch —
      // for a Year 11 Advanced student that spans ~13 chapters (one with 1000+
      // indexed questions), and at after-school peak the sequential round trips
      // legitimately exceed 20s. The rebuild is a one-time cost per student per
      // signature change; 45s lets it finish instead of hard-failing with
      // "Failed to start challenge (Assignment load timed out)".
      stage = 'load';
      setLoadStage('Getting today’s questions');
      const assignment = await Promise.race([
        fetchOrCreateDailyAssignment({
          uid: user?.uid,
          studentProfile: { ...(studentProfile || {}), difficultyMix: chapterProgress?.difficultyMix },
          dateKey: today,
          questionCount: qCount,
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Assignment load timed out')), 45000)),
      ]);
      stage = 'prepare';
      setLoadStage('Preparing the quiz');
      const rawQs = (assignment.questions || []).map(correctQuestionAnswer);
      if (rawQs.length === 0) throw new Error('No daily assignment questions were generated.');
      const combinedQs = applyModeTimeScale(rawQs, mode.id);

      initQuizState(combinedQs);
      // Lock immediately so auto-update can't reload the page during Firebase writes.
      if (setIsLocked) setIsLocked(true);

      // Enter the quiz immediately. The crash-safety lock writes below run in the
      // background (fire-and-forget). Awaiting them risked an infinite spinner:
      // Firestore setDoc promises only resolve on backend acknowledgement, so an
      // offline/quota-stalled connection leaves the write pending forever — never
      // rejecting, so the catch never fires and `loading` never clears.
      stage = 'begin';
      beginQuiz(combinedQs);
      setAbandonedToday(true);
      mergeChallengeBootCache(user?.uid, { date: today, dailyStatus: 'abandoned', todayCompleted: false, abandonedToday: true, savedAt: Date.now() });

      // Firebase start-record (crash-safety lock) — non-blocking
      if (user?.uid) {
        const now = new Date();
        setDoc(doc(db, 'users', user.uid, 'daily_stats', today), {
          completed: false, abandoned: true, score: 0, total: combinedQs.length,
          challengeType: 'daily',
          challengeMode: mode.id,
          modeBonusPercent: mode.bonusPercent,
          timestamp: now.toISOString(), date: today,
          dateLabel: now.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }),
          questionCount: combinedQs.length,
          assignmentVersion: assignment.version || null,
        }, { merge: true }).catch(e => console.warn('Daily start-lock write failed (non-fatal):', e?.code || e));
        writeChallengeStatusMeta(user.uid, today, 'daily', 'abandoned')
          .catch(e => console.warn('Daily status-meta write failed (non-fatal):', e?.code || e));
        markDailyAssignmentStarted(user.uid, today).catch(() => {});
        updateAdminDailySummary({ userId: user.uid, date: today, challengeType: 'daily', score: 0, total: combinedQs.length, studentProfile, user })
          .catch(e => console.warn('Admin summary pre-write failed:', e));
      }
    } catch (error) {
      console.error('Critical error in startDailyQuiz:', error);
      // The load stalled (no answer from Firestore): switch this device to long polling, which gets through networks
      // that swallow the normal connection, and reload once so the setting applies.
      const detail = error?.message || error?.code || (error ? String(error) : '') || 'no details';
      if ((stage === 'load' && (!error?.message || /timed out|timeout/i.test(error.message))) && !wantsForcedLongPolling()) {
        requestForcedLongPolling();
        showToast('The connection is slow. Reconnecting in a safer mode…', 'info');
        setTimeout(() => window.location.reload(), 1500);
        return;
      }
      // Already in long-polling mode and still no answer: the copy of the data kept on this device is the likely culprit
      // (an iPad whose phone works fine). Clear it once and reload; the next start rebuilds it from the server.
      if (stage === 'load' && (!error?.message || /timed out|timeout/i.test(error.message)) && wantsForcedLongPolling()) {
        if (await resetFirestoreCacheOncePerDay()) {
          showToast('Refreshing this device’s saved data…', 'info');
          setTimeout(() => window.location.reload(), 1200);
          return;
        }
      }
      showToast(`Failed to start challenge (${stage}: ${detail}). Please check your assigned curriculum or try again later.`, 'error');
      if (setIsLocked) setIsLocked(false);
      setLoading(false);
    }
  };

  const requestStartDaily = () => {
    if (todayCompleted || abandonedToday) {
      showToast("Today's Daily Practice has already been used. Please try again tomorrow.", 'info');
      return;
    }
    startDailyQuiz();
  };

  // Extra rounds, open once today's Daily Practice is done. Nothing is written when one starts, and leaving part-way
  // costs nothing: only a finished round touches Firestore (see finishExtraRound).
  const [extraRoundBusy, setExtraRoundBusy] = useState(false);
  const extraRoundIdsRef = useRef([]);
  const knownXpRef = useRef(0);
  // The student has stopped: send what is waiting. Backing out to the start screen and leaving this page both count;
  // sending the app to the background and reopening it are handled in ProfileContext.
  const profileForFlushRef = useRef(null);
  profileForFlushRef.current = studentProfile;
  useEffect(() => {
    if (step === 'start' && user?.uid) flushExtraRounds({ uid: user.uid, profile: profileForFlushRef.current });
  }, [step, user?.uid]);
  useEffect(() => () => {
    if (user?.uid) flushExtraRounds({ uid: user.uid, profile: profileForFlushRef.current });
  }, [user?.uid]);

  const startExtraRound = async () => {
    if (!todayCompleted || extraRoundBusy || !user?.uid) return;
    setExtraRoundBusy(true);
    try {
      const qs = await buildExtraRound({
        uid: user.uid,
        studentProfile,
        questionCount: getQuestionCount('daily'),
        sessionIds: extraRoundIdsRef.current,
      });
      if (qs.length === 0) {
        showToast('No more questions are available right now. Please try again tomorrow.', 'info');
        return;
      }
      extraRoundIdsRef.current = [...extraRoundIdsRef.current, ...qs.map((q) => String(q.id))];
      challengeModeRef.current = 'normal';
      setChallengeMode('normal');
      setChallengeType('extra');
      setCurrentSessionId(null);
      setCalcSessionMeta(null);
      setResultXpSnapshot(null);
      initQuizState(qs);
      beginQuiz(qs);
    } catch (err) {
      console.error('Extra round failed to start:', err);
      showToast('Could not start an extra round. Please check your connection and try again.', 'error');
    } finally {
      setExtraRoundBusy(false);
    }
  };

  const requestStartCalc = () => {
    if (calcCompletedToday || calcAbandonedToday) {
      showToast("Today's Daily Calculation has already been used. Please try again tomorrow.", 'info');
      return;
    }
    startCalculationQuiz();
  };


  // "Today's plan" on the dashboard sends the student here with the session to start. Taken on first render so a stale
  // request can never fire later; acted on once the day's status is known and there is no half-finished quiz to resume.
  const [planStart] = useState(() => takePlanStart(['daily', 'calc']));
  const planStartHandledRef = useRef(false);
  useEffect(() => {
    if (!planStart || planStartHandledRef.current || step !== 'start' || !todayStatusReady) return;
    planStartHandledRef.current = true;
    if (restoredDraft) return;                 // a quiz is waiting to be resumed — let the student choose
    if (planStart === 'daily') requestStartDaily(); else requestStartCalc();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per request; the start functions read current state
  }, [planStart, step, todayStatusReady, restoredDraft]);

  const setupQuestion = (q, idx = currentIdx) => {
    setTimeLeft(q.timeLimit || 30);
    setQuestionStartTime(Date.now());
    setAttempt(FIRST_TRY);
    setSolvedParts({});
    setSelectedOption(null);
    setSelectedOptionIdx(null);
    setIsCorrect(null);
    setShowHint(false);
    // Clear the canvas for the new question if it exists
    if (canvasRef.current) {
      try { canvasRef.current.clear(); } catch(e) {}
    }
    // New question in an active quiz → working-out mode again (midtime tip resets per Q).
    try {
      if (user?.uid) {
        window.dispatchEvent(new CustomEvent('sapere:quiz-session', {
          detail: {
            uid: user.uid,
            phase: 'question',
            challengeType,
            questionIndex: idx,
            hasHint: Boolean(hintTextOf(q)),
            hintText: hintTextOf(q),
            timeLimit: Number(q?.timeLimit) || 30,
          },
        }));
      }
    } catch { /* ignore */ }

    // Shuffle MC options via shared helper (see src/utils/mcOptionShuffle.js).
    // Never re-implement shuffle + index remapping here — dual-green regressions.
    const opts = getOptions(q);
    if (opts.length > 1 && q.type !== 'short_answer' && q.type !== 'graph_sketch' && !q.subQuestions?.length) {
      const rawKey = q.answer ?? q.a;
      if (q.answer === undefined || q.answer === null || q.answer === '') {
        q.answer = rawKey !== undefined && rawKey !== null ? rawKey : q.answer;
      }
      setShuffledOptions(prepareShuffledMcOptions(q));
    } else {
      setShuffledOptions(opts);
      if (q) {
        q._shuffledAnswer = undefined;
        q._shuffledAnswerIndex = undefined;
      }
    }
  };

  // Timer logic
  // Keep a ref so the timer can read the latest answered state without
  // re-creating the interval on every keystroke (selectedOption changes each
  // time the user types, but the timer only needs the final snapshot).
  const selectedOptionRef = useRef(selectedOption);
  const selectedOptionIdxRef = useRef(selectedOptionIdx);
  // One mid-timer FlameBuddy hint per question index (when hint exists).
  const midtimeHintFiredRef = useRef(new Set());
  useEffect(() => { selectedOptionRef.current = selectedOption; }, [selectedOption]);
  useEffect(() => { selectedOptionIdxRef.current = selectedOptionIdx; }, [selectedOptionIdx]);

  // ~50% time remaining → FlameBuddy hint nudge (if this question has a hint).
  useEffect(() => {
    // Daily Practice gives hints only after a wrong answer.
    if (step !== 'quiz' || !user?.uid || usesAnswerAttempts(challengeType)) return;
    const q = questions[currentIdx];
    if (!q) return;
    const limit = Number(q.timeLimit) || 30;
    const half = Math.max(1, Math.ceil(limit / 2));
    if (!(timeLeft > 0 && timeLeft <= half)) return;
    const hintText = hintTextOf(q);
    if (!hintText) return;
    const key = `${currentIdx}`;
    if (midtimeHintFiredRef.current.has(key)) return;
    midtimeHintFiredRef.current.add(key);
    try {
      window.dispatchEvent(new CustomEvent('sapere:quiz-session', {
        detail: {
          uid: user.uid,
          phase: 'midtime',
          challengeType,
          questionIndex: currentIdx,
          hasHint: true,
          hintText,
          timeLeft,
          timeLimit: limit,
        },
      }));
    } catch { /* ignore */ }
  }, [timeLeft, step, currentIdx, questions, user?.uid, challengeType]);

  // Clear midtime keys when a fresh quiz starts.
  useEffect(() => {
    if (step === 'quiz' && currentIdx === 0 && timeLeft > 0) {
      // Don't wipe on every tick — only when beginning a session (idx 0 + full-ish timer).
      const limit = Number(questions[0]?.timeLimit) || 30;
      if (timeLeft >= limit - 1) midtimeHintFiredRef.current = new Set();
    }
    if (step === 'start' || step === 'result') {
      midtimeHintFiredRef.current = new Set();
    }
  }, [step, currentIdx, timeLeft, questions]);

  useEffect(() => {
    if (step !== 'quiz' || !questionStartTime || !isTimedSession(challengeType)) return;

    // Use the fast-forwarded remaining duration on draft-resume (if set); otherwise
    // this is a fresh question and the full mode-scaled timeLimit applies.
    const overrideSeconds = resumeDurationRef.current;
    resumeDurationRef.current = null;
    const timeLimit = (overrideSeconds != null ? overrideSeconds : (questions[currentIdx]?.timeLimit || 30)) * 1000;
    const endTime = questionStartTime + timeLimit;

    const tick = () => {
      // Skip if already in feedback/result (question answered or timer already fired)
      if (stepRef.current !== 'quiz') return;
      // Skip if MC already answered (both text + idx set)
      if (selectedOptionRef.current !== null && selectedOptionIdxRef.current !== null) return;
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((endTime - now) / 1000));

      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        if (stepRef.current === 'quiz') {
          // Pass whatever the student has typed so far — avoids "No answer recorded"
          // when the timer runs out while a student is mid-entry.
          const typed = selectedOptionRef.current ?? answerInputRef.current?.value ?? null;
          handleAnswerRef.current?.(typed, null);
        }
      }
    };

    const timer = setInterval(tick, 100); // Check more frequently for smooth UI

    // Mobile browsers throttle/suspend setInterval while the screen is off
    // or the tab is backgrounded — the interval can go silent for the whole
    // duration and only catch up on its next natural 100ms tick once the
    // screen is back on, which students perceive as "the timer stopped".
    // Force an immediate resync from wall-clock time the moment the page
    // becomes visible again, instead of waiting for that next tick.
    const handleVisibility = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [step, questionStartTime, currentIdx, challengeType]);

  // Keep the screen awake during a question so the OS doesn't
  // auto-sleep the display mid-countdown in the first place.
  useEffect(() => {
    if (step !== 'quiz' || !('wakeLock' in navigator)) return undefined;
    let cancelled = false;
    let lock = null;
    navigator.wakeLock.request('screen').then((l) => {
      if (cancelled) { l.release().catch(() => {}); return; }
      lock = l;
    }).catch(() => {});
    return () => {
      cancelled = true;
      lock?.release?.().catch(() => {});
    };
  }, [step]);

  // Anti-cheat (focus-loss warnings, beforeunload, termination) is handled by useAntiCheat hook above.

  const handleReportSubmit = async () => {
    if (!reportMessage.trim()) return;
    setIsSubmittingReport(true);
    try {
      // ref를 우선 사용 — state보다 안정적으로 클릭 시점의 문제를 가리킴
      const currentQ = reportedQuestionRef.current || reportedQuestion || questions[currentIdx];
      const reportedIndex = reportedQuestion
        ? questions.findIndex(q => String(q?.id || '') === String(reportedQuestion?.id || ''))
        : currentIdx;
      const answerIndex = reportedIndex >= 0 ? reportedIndex : currentIdx;
      const answerResult = answerResults[answerIndex] || null;

      // History-mode report carries pre-saved answer + sketch from the ref;
      // quiz-mode falls back to live state + canvas capture.
      const hasPreSaved = currentQ?._studentAnswer !== undefined || currentQ?._sketchDataUrl !== undefined;
      const studentAnswer = hasPreSaved
        ? (currentQ._studentAnswer ?? '')
        : (userAnswers[answerIndex] ?? selectedOption ?? '');

      let sketchDataUrl = currentQ?._sketchDataUrl || null;
      if (!hasPreSaved) {
        // Capture canvas sketch at the moment of report (quiz mode only)
        try { sketchDataUrl = await canvasRef.current?.exportImage?.({ force: false }) || null; } catch { /* ignore */ }
      }

      await writeWithMedia('reports', doc(collection(db, 'reports')), await packReport({
        studentId: user.uid,
        studentName: reporterName(user, studentProfile),
        questionId: currentQ?.id || '',
        questionIndex: answerIndex,
        studentAnswer,
        answerResult,
        sketchDataUrl,
        hasSketch: Boolean(sketchDataUrl),
        source: challengeType === 'extra' ? 'extra' : challengeType === 'calc' ? 'calc' : 'daily',
        // Direct pointers so Restore Credit never needs to scan all stat docs. Extra rounds have no stat record of
        // their own: pointing at today's challenge would restore credit on an unrelated question.
        ...(challengeType === 'extra' ? {} : {
          statRoot: 'users',
          statCollection: challengeType === 'calc' ? 'calc_stats' : 'daily_stats',
          statId: today,
        }),
        questionData: {
          id: currentQ?.id || '',
          question: currentQ?.question || currentQ?.text || '',
          answer: String(currentQ?.answer ?? ''),
          type: currentQ?.type || '',
          chapterId: currentQ?.chapterId || '',
          chapterTitle: currentQ?.chapterTitle || '',
          topicId: currentQ?.topicId || '',
          topicCode: currentQ?.topicCode || '',
          topicTitle: currentQ?.topicTitle || '',
          isManual: true,
          options: (getOptions(currentQ)).map(opt =>
            typeof opt === 'object' ? { text: String(opt.text || '') } : String(opt ?? '')
          )
        },
        message: reportMessage,
        status: 'open',
        createdAt: serverTimestamp()
      }));
      markSessionReportSubmitted();
      setIsReporting(false);
      setReportedQuestion(null);
      reportedQuestionRef.current = null;
      setReportMessage('');
      showToast("Report submitted! We will review it.", 'success');
    } catch (error) {
      console.error("Report error:", error);
      showToast("Failed to submit report.", 'error');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const closeReportModal = useCallback(() => {
    setIsReporting(false);
    setReportedQuestion(null);
    setReportMessage('');
  }, []);

  // Ready for another go: nothing selected, MC options reshuffled, right parts of a multi-part question left in place.
  const resetAnswerForRetry = (q, partResults) => {
    setSelectedOption(null);
    setSelectedOptionIdx(null);
    setIsCorrect(null);
    if (answerInputRef.current && 'value' in answerInputRef.current) answerInputRef.current.value = '';
    if (partResults) {
      setSubAnswers((prev) => {
        const next = { ...prev };
        partResults.forEach((r) => { if (!r.correct && !r.pending) delete next[r.id]; });
        return next;
      });
    } else if (getOptions(q).length > 1 && q.type !== 'short_answer') {
      setShuffledOptions(prepareShuffledMcOptions(q));
    }
  };

  const handleAnswer = async (optionText, optIdx = null) => {
    if (step === 'feedback' || isSubmittingCanvas) return;

    const currentQ = questions[currentIdx];
    const inPractice = usesAnswerAttempts(challengeType) && attempt === PRACTICE;
    const isShortAnswer = currentQ?.type === 'short_answer';
    const isGraphSketch = currentQ?.type === 'graph_sketch' || currentQ?.type === 'teacher_review' || currentQ?.requiresManualGrading === true;
    
    let correct = false;
    let partResults = null;
    let canvasDataUrl = null;
    let canvasPageImages = [];

    // Helper: canvas export with a 4-second timeout so a hanging canvas never freezes the quiz
    const canvasExportWithTimeout = (fn, ms = 4000) =>
      Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('canvas export timeout')), ms))]);

    // Ink level (empty/light/substantial) — used for FlameBuddy + Gemini quota gate.
    let submitInkLevel = null;
    let submitInkStats = null;
    try {
      submitInkStats = canvasRef.current?.getInkStats?.() || null;
      submitInkLevel = submitInkStats?.level
        || (canvasRef.current?.hasContent?.() ? 'light' : 'empty');
    } catch {
      submitInkLevel = canvasRef.current?.hasContent?.() ? 'light' : 'empty';
    }

    // Capture canvas for graph_sketch always, or for any question if split screen is active (Senior Students)
    if (!inPractice && canvasRef.current && (isGraphSketch || (showSplitScreen && canvasRef.current?.hasContent?.()))) {
      try {
        canvasPageImages = await canvasExportWithTimeout(() => Promise.resolve(canvasRef.current.exportPageImages?.() || []));
        canvasDataUrl = canvasPageImages[0] || await canvasExportWithTimeout(() => Promise.resolve(canvasRef.current.exportImage()));
      } catch (err) {
        console.error("Failed to export working out image", err);
      }
    }

    if (isGraphSketch) {
      setIsSubmittingCanvas(true);
      // force: true 재시도 — hasContent()가 true인 경우에만.
      // hasContent가 false인데 force=true 하면 배경선만 있는 빈 흰 캔버스가
      // 저장되어 선생님이 빈 화면을 보게 됨.
      const hasInk = canvasRef.current?.hasContent?.() ?? false;
      if (!canvasDataUrl && canvasRef.current && hasInk) {
        try {
          canvasPageImages = await canvasExportWithTimeout(() => Promise.resolve(canvasRef.current.exportPageImages?.({ force: true }) || []));
          canvasDataUrl = canvasPageImages[0] || await canvasExportWithTimeout(() => Promise.resolve(canvasRef.current.exportImage?.({ force: true })));
        } catch (err) {
          console.error("Failed to export graph answer image", err);
        }
      }
      // Shrink PNGs → JPEG before Firestore + Gemini (token/cost saver).
      try {
        if (canvasPageImages?.length) {
          canvasPageImages = await resizeDataUrlImages(canvasPageImages);
          canvasDataUrl = canvasPageImages[0] || canvasDataUrl;
        } else if (canvasDataUrl) {
          canvasDataUrl = await resizeDataUrlImage(canvasDataUrl);
        }
      } catch (err) {
        console.warn('Sketch resize failed (using original):', err?.message || err);
      }
      correct = false; // Pending review
    } else if (currentQ?.subQuestions?.length > 0) {
      // Handle sub-questions
      const subResults = currentQ.subQuestions.map((sq, idx) => {
        const key = sq.id || idx;
        const userAnswer = (optionText && typeof optionText === 'object') ? optionText[key] : '';
        // Teacher-review subs have no answer box (see ChallengeQuizView) and
        // no machine-checkable answer — never auto-graded right/wrong, and
        // excluded from the "all correct" / points denominator below, so a
        // pending part can't permanently block the gradable parts from
        // counting or being marked complete.
        if (subNeedsTeacher(sq)) return { id: key, pending: true, answer: userAnswer };
        // MC subs must go through the shared resolver, same as
        // TopicPracticeSession's sub-grading — `sq.answer` is a 0-based INDEX
        // string (chapterSeeder), but ChallengeQuizView stores the picked
        // option's TEXT in subAnswers. Comparing text to an index string via
        // answersMatch never matches, silently failing every MC sub.
        const subCorrect = sq.type === 'multiple_choice'
          ? gradeMcSelection(sq, userAnswer, null, sq.options || [])
          : answersMatch(userAnswer, sq.answer);
        return { id: key, correct: subCorrect, answer: userAnswer };
      });
      const gradableResults = subResults.filter((r) => !r.pending);

      correct = gradableResults.length === 0 || gradableResults.every(r => r.correct);
      const pointsEarned = gradableResults.filter(r => r.correct).length;
      partResults = subResults;

      // Store sub-results in result object for history view (Daily Practice: the first go is what review shows)
      if (!usesAnswerAttempts(challengeType) || attempt === FIRST_TRY) {
        currentQ.lastSubResults = subResults;
        currentQ.pointsEarned = pointsEarned;
        currentQ.totalPoints = gradableResults.length;
      }

      if (pointsEarned > 0 && !usesAnswerAttempts(challengeType)) {
        setScore(prev => prev + pointsEarned);
      }
    } else if (isShortAnswer) {
      correct = answersMatch(optionText, currentQ.answer);
      if (correct && !usesAnswerAttempts(challengeType)) setScore(prev => prev + 1);
    } else if (currentQ?.type === 'fill_blank') {
      // Per-blank grading: every blank must match its expected answer.
      // `optionText` arrives as an array of user-entered strings.
      const blanks = Array.isArray(currentQ.blanks) ? currentQ.blanks : [];
      const userArr = Array.isArray(optionText) ? optionText : [];
      const perBlank = blanks.map((b, i) => answersMatch(userArr[i] || '', b.answer || ''));
      correct = blanks.length > 0 && perBlank.every(Boolean);
      currentQ.lastBlankResults = perBlank;
      currentQ.pointsEarned = perBlank.filter(Boolean).length;
      currentQ.totalPoints = blanks.length;
      if (correct && !usesAnswerAttempts(challengeType)) setScore(prev => prev + 1);
    } else if (currentQ?.type === 'interactive_grid') {
      correct = Array.isArray(optionText) && optionText.length === parseInt(currentQ.answer, 10);
      if (correct && !usesAnswerAttempts(challengeType)) setScore(prev => prev + 1);
    } else {
      // Shared MC grading — handles index seeds + post-shuffle remapping.
      const displayOpts = (shuffledOptions?.length ? shuffledOptions : getOptions(currentQ));
      correct = gradeMcSelection(currentQ, optionText, optIdx, displayOpts);
      if (correct && !usesAnswerAttempts(challengeType)) setScore(prev => prev + 1);
    }

    // Practice after the solution: tell the student how it went. The result is already settled at no points.
    if (inPractice) {
      playAnswerResult(correct);
      setFlash(correct ? 'correct' : 'wrong');
      if (correct) {
        setSelectedOption(optionText);
        setSelectedOptionIdx(optIdx);
        setIsCorrect(true);
        setStep('feedback');
      } else {
        resetAnswerForRetry(currentQ, partResults);
      }
      return;
    }

    if (isGraphSketch) {
      try {
        const gradingEntry = {
          userId: user.uid,
          userName: studentProfile?.name || studentProfile?.displayName || user?.displayName || 'Student',
          userEmail: studentProfile?.email || user?.email || '',
          date: new Date().toLocaleDateString('en-CA'), // Explicit local date for stat lookup
          questionId: currentQ?.id || null,
          questionText: currentQ?.question || currentQ?.text || '',
          questionImage: currentQ?.questionImage || null,
          questionType: currentQ?.type || 'short_answer',
          options: Array.isArray(currentQ?.options) ? currentQ.options.map(opt =>
            typeof opt === 'string' ? opt : (opt?.text || String(opt))
          ) : [],
          graphData: currentQ?.graphData || null,
          // One copy only when page images exist: every reader uses answerImages first (the admin feed downloads this doc in full).
          answerImage: (canvasPageImages || []).some(url => url && url.length > 100) ? null : (canvasDataUrl || null),
          // Filter out empty/falsy pages so the grading view doesn't render blank image slots
          answerImages: (canvasPageImages || []).filter(url => url && url.length > 100),
          // Always save typed text — shown alongside or instead of the drawing
          answerText: typeof optionText === 'string' && optionText.trim() ? optionText.trim() : null,
          hasDrawing: Boolean(canvasDataUrl),
          inkLevel: submitInkLevel,
          inkStrokeCount: submitInkStats?.strokeCount ?? null,
          inkPathLength: submitInkStats?.pathLength ?? null,
          status: 'pending',
          submittedAt: serverTimestamp(),
          year: currentQ?.year || CHALLENGE_YEAR,
          chapterTitle: currentQ?.chapterTitle || '',
          topicTitle: currentQ?.topicTitle || '',
          challengeType: challengeType,
          totalQuestions: TOTAL_QUESTIONS,
          correctAnswer: currentQ?.answer || '',
          solution: currentQ?.solution || '',
          // Persist multi-part prompts so the grading queue can show each
          // sub-question + its answer/solution without an extra live fetch.
          subQuestions: Array.isArray(currentQ?.subQuestions)
            ? currentQ.subQuestions.map((sq, i) => ({
                id: sq.id ?? i,
                question: sq.question || sq.text || '',
                answer: sq.answer ?? '',
                solution: sq.solution || '',
                solutionSteps: Array.isArray(sq.solutionSteps) ? sq.solutionSteps : null,
                graphData: sq.graphData || null,
              }))
            : [],
          requiresManualGrading: currentQ?.requiresManualGrading || true,
        };
        // Never await the write: addDoc resolves only once the server acks it, so on a stalled
        // connection the student sat on a disabled "Saving Graph..." button (2026-11-02, Jihwan — three
        // submits all reached the server in the same second). Firestore queues the write offline and
        // flushes it later; the id is client-generated, so auto-grade just waits for the commit.
        const gradingDocRef = doc(collection(db, 'grading_queue'));
        const gradingWrite = writeWithMedia('grading_queue', gradingDocRef, gradingEntry);
        gradingWrite.catch((err) => console.error('Failed to submit for review', err));
        // Skip AI grading when:
        //  - nothing submitted (empty board + no typed answer), or
        //  - drawing exists but ink is not "substantial" (dots/blank waste Gemini quota).
        // Typed-only answers still get auto-grade. Teacher re-grade can pass force:true.
        const hasSubmittedContent = gradingEntry.hasDrawing
          || (gradingEntry.answerImages && gradingEntry.answerImages.length > 0)
          || Boolean(gradingEntry.answerText);
        const typedOnly = !gradingEntry.hasDrawing && Boolean(gradingEntry.answerText);
        const inkOk = submitInkLevel === 'substantial' || typedOnly;
        if (hasSubmittedContent && inkOk) {
          // Fire-and-forget: ask Gemini to pre-grade so the teacher sees an AI assessment
          gradingWrite.then(() => fetch('/api/auto-grade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gradingItemId: gradingDocRef.id }),
          }).then(async (r) => {
            const body = await r.json().catch(() => ({}));
            if (!body.success) console.warn('[auto-grade] failed:', body.message || body.error || r.status);
            else console.log('[auto-grade] ok:', gradingDocRef.id);
          })).catch((err) => console.warn('[auto-grade] network error:', err?.message));
        } else {
          console.log(
            '[auto-grade] skipped —',
            !hasSubmittedContent ? 'empty submission' : `inkLevel=${submitInkLevel}`,
            gradingDocRef.id,
          );
        }
        markSessionReviewRequested();
        notifyTeacherPendingReview({
          studentId: user.uid,
          studentName: gradingEntry.userName,
          studentEmail: gradingEntry.userEmail,
          questionText: gradingEntry.questionText,
          challengeType: gradingEntry.challengeType,
          topicTitle: gradingEntry.topicTitle,
          chapterTitle: gradingEntry.chapterTitle,
        }).catch(() => {});
      } catch (err) {
        console.error("Failed to submit for review", err);
      } finally {
        setIsSubmittingCanvas(false);
      }
    }

    setSelectedOption(optionText);
    setSelectedOptionIdx(optIdx);
    setIsCorrect(correct);
    if (!isGraphSketch) playAnswerResult(correct);
    
    // Scoring is now handled in the logic above based on sub-questions or individual results
    
    const attemptFlow = usesAnswerAttempts(challengeType) && !isGraphSketch
      && !(partResults && partResults.every((r) => r.pending));
    const parts = attemptFlow && partResults ? applyPartResults(solvedParts, partResults, attempt) : null;
    const allPartsSolved = parts ? partResults.every((r) => r.pending || parts[r.id] !== undefined) : false;
    const solved = parts ? allPartsSolved : correct;
    const attemptPoints = parts ? pointsForParts(parts) : (correct ? pointsForAttempt(attempt) : 0);
    const attemptTotal = parts ? partResults.filter((r) => !r.pending).length : 1;

    // What was picked first stays the record of this question; a retry only adds to it.
    if (!attemptFlow || attempt === FIRST_TRY) {
      setUserAnswers(prev => {
        const newAnswers = [...prev];
        newAnswers[currentIdx] = optionText;
        return newAnswers;
      });
    }

    // Sketch ink for this submit — shared by answerResults + FlameBuddy speech.
    // empty | light (dots) | substantial (real steps)
    const sketchAvailable = Boolean(showSplitScreen);
    let inkLevel = null;
    let inkStats = null;
    if (sketchAvailable) {
      try {
        inkStats = canvasRef.current?.getInkStats?.() || null;
        inkLevel = inkStats?.level
          || (canvasRef.current?.hasContent?.() ? 'light' : 'empty');
      } catch {
        inkLevel = canvasRef.current?.hasContent?.() ? 'light' : 'empty';
      }
      // If we exported an image but stats say empty (race), treat as light at least.
      if (inkLevel === 'empty' && (canvasDataUrl || canvasPageImages?.length)) {
        inkLevel = 'light';
      }
      if (!inkLevel) inkLevel = 'empty';
    }
    const hadWorkingOut = inkLevel === 'substantial';
    const hadAnyInk = inkLevel === 'light' || inkLevel === 'substantial';

    if (attemptFlow && attempt === HINT_TRY) {
      setAnswerResults(prev => {
        const newResults = [...prev];
        newResults[currentIdx] = {
          ...newResults[currentIdx],
          attempts: HINT_TRY,
          retryAnswer: optionText,
          pointsEarned: attemptPoints,
          solvedOnAttempt: solved ? HINT_TRY : null,
          ...(canvasDataUrl ? { workingOut: canvasDataUrl, workingOutPages: canvasPageImages } : {}),
        };
        return newResults;
      });
    } else setAnswerResults(prev => {
      const newResults = [...prev];
      const pEarned = currentQ?.subQuestions?.length > 0 
        ? (currentQ.pointsEarned || 0)
        : (correct ? 1 : 0);
      const tPoints = currentQ?.subQuestions?.length > 0 
        ? (currentQ.subQuestions.length)
        : 1;

      newResults[currentIdx] = {
        questionId: currentQ?.id || null,
        type: currentQ?.type || 'unknown',
        year: currentQ?.year || CHALLENGE_YEAR,
        chapterId: currentQ?.chapterId || CHALLENGE_CHAPTER_ID,
        chapterTitle: currentQ?.chapterTitle || CHALLENGE_BLUEPRINT?.title || 'Number',
        topicId: currentQ?.topicId || '',
        topicCode: currentQ?.topicCode || '',
        topicTitle: currentQ?.topicTitle || '',
        topicGroup: currentQ?.topicGroup || '',
        generatorType: currentQ?.generatorType || currentQ?.type || 'manual',
        difficulty: currentQ?.difficulty || 'manual',
        selectedAnswer: isGraphSketch ? 'Pending Review' : optionText,
        // Display-index of the picked option (plain MC only — null otherwise).
        // Options whose only content is a diagram (graphData, no text) can't be
        // identified from `selectedAnswer` alone once it's an empty string; the
        // review screen combines this with the question's persisted
        // `_shuffledOrder` to recover exactly which option was picked.
        selectedOptionIdx: optIdx,
        correct,
        pointsEarned: attemptFlow ? attemptPoints : pEarned,
        totalPoints: attemptFlow ? attemptTotal : tPoints,
        ...(attemptFlow ? { attempts: FIRST_TRY, solvedOnAttempt: solved ? FIRST_TRY : null } : {}),
        isPending: isGraphSketch,
        isManual: Boolean(currentQ?.isManual),
        workingOut: canvasDataUrl, // Store the handwritten work
        workingOutPages: canvasPageImages,
        sketchAvailable,
        hadWorkingOut,
        hadAnyInk,
        inkLevel, // 'empty' | 'light' | 'substantial' | null
        inkStrokeCount: inkStats?.strokeCount ?? null,
        inkPathLength: inkStats?.pathLength ?? null,
      };
      return newResults;
    });

    if (parts) setSolvedParts(parts);

    if (attemptFlow && !solved) {
      // Stays on this question: a hint, then the worked solution. It is in the Secret Note from the first wrong answer.
      if (attempt === FIRST_TRY && user?.uid) {
        try {
          addMistakes('daily', user.uid, [currentQ]);
        } catch (e) {
          console.warn('secret note capture failed (non-fatal):', e);
        }
      }
      setFlash('wrong');
      setAttempt(nextAttempt(attempt, false));
      resetAnswerForRetry(currentQ, partResults);
      return;
    }

    setStep('feedback');
    // Brief pastel flash on the quiz view to give an instant emotional cue.
    setFlash(isGraphSketch ? 'pending' : (correct ? 'correct' : 'wrong'));

    // Auto-advance after 3 seconds for ALL outcomes — feedback is intentionally
    // minimal now (just correct/wrong + countdown). The detailed worked
    // solution lives in the post-quiz Review view, not here.
    const COUNTDOWN_SECONDS = 3;
    setCountdown(COUNTDOWN_SECONDS);
    const interval = setInterval(() => {
      setCountdown(prev => Math.max(0, prev - 1));
    }, 1000);
    const timer = setTimeout(() => {
      clearInterval(interval);
      nextQuestion();
    }, COUNTDOWN_SECONDS * 1000);
    setAutoTransitionTimer({ timer, interval });
  };

  // Clear timer when moving to next manually or component unmounts
  useEffect(() => {
    return () => {
      if (autoTransitionTimer) {
        clearTimeout(autoTransitionTimer.timer);
        clearInterval(autoTransitionTimer.interval);
      }
    };
  }, [autoTransitionTimer]);

  const nextQuestion = async () => {
    if (tapShieldTimerRef.current) return;
    setTapShield(true);
    tapShieldTimerRef.current = setTimeout(() => {
      tapShieldTimerRef.current = null;
      setTapShield(false);
    }, 700);
    // A focused button would otherwise take a second Enter / Space press.
    document.activeElement?.blur?.();
    if (autoTransitionTimer) {
      clearTimeout(autoTransitionTimer.timer);
      clearInterval(autoTransitionTimer.interval);
      setAutoTransitionTimer(null);
    }
    setCountdown(0);
    setFlash(null);
    setSubAnswers({});

    if (currentIdx < TOTAL_QUESTIONS - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setupQuestion(questions[nextIdx], nextIdx);
      setStep('quiz');
    } else {
      await finishQuiz();
    }
  };
  const finishQuiz = async (isAbandoned = false) => {
    if (isFinishingRef.current) return;
    isFinishingRef.current = true;
    try {
      await finishQuizInner(isAbandoned);
    } finally {
      // Always release the guard, even if something threw before reaching
      // setStep('result') — otherwise a first failed attempt (auto-timer or
      // manual click) permanently blocks every later click from doing
      // anything, which looks like "Finish button doesn't respond".
      isFinishingRef.current = false;
      // Any special-test result still waiting on this device goes to the teacher too (writes only if there is one).
      if (!isAdmin && user?.uid) syncSpecialWeekly({ uid: user.uid }).catch(() => {});
    }
  };
  // A finished extra round goes on the device only. Everything is sent in one batch when the student stops (see
  // services/extraRoundService), so playing more rounds costs Firestore nothing more.
  const finishExtraRound = () => {
    clearDraft();
    try {
      window.dispatchEvent(new CustomEvent('sapere:quiz-session', { detail: { uid: user?.uid, phase: 'end', challengeType } }));
    } catch { /* ignore */ }
    const results = answerResults || [];
    const roundScore = sessionScore(results);
    const xpEarned = extraRoundXp(getEarnedXp(roundScore, TOTAL_QUESTIONS, 'daily', hasCalculationTest), studentProfile?.year || assignedYear);
    const xpBefore = Math.max((Number(studentProfile?.totalXP) || 0) + pendingXp(user?.uid), knownXpRef.current);
    knownXpRef.current = xpBefore + xpEarned;
    if (quizStartTimeRef.current) setElapsedSeconds(Math.round((Date.now() - quizStartTimeRef.current) / 1000));
    setResultXpSnapshot({
      score: roundScore,
      total: TOTAL_QUESTIONS,
      earned: xpEarned,
      baseXp: xpEarned,
      modeBonus: 0,
      challengeMode: 'normal',
      previousTotal: xpBefore,
      newTotal: xpBefore + xpEarned,
    });
    if (setIsLocked) setIsLocked(false);
    setStep('result');
    if (!user?.uid) return;

    const round = buildRound({
      date: new Date().toLocaleDateString('en-CA'),
      finishedAt: Date.now(),
      xp: xpEarned,
      score: roundScore,
      total: TOTAL_QUESTIONS,
      questions,
      userAnswers,
      answerResults: results,
      topics: encodeTopics(summarizeByKey(results, 'topicId')),
    });
    if (!addPendingRound(user.uid, round)) flushExtraRounds({ uid: user.uid, profile: studentProfile, extraRounds: [round] });
  };

  const finishQuizInner = async (isAbandoned = false) => {
    if (challengeType === 'extra') {
      finishExtraRound();
      return;
    }
    clearDraft();
    // Release FlameBuddy quiz hold so post-result / briefing can speak again.
    try {
      window.dispatchEvent(new CustomEvent('sapere:quiz-session', {
        detail: { uid: user?.uid, phase: 'end', challengeType },
      }));
    } catch { /* ignore */ }
    // Declared outside try so catch block can safely reference it
    const currentAnswerResults = answerResults || [];
    // Point-based score (each sub-question part = 1 point) — used ONLY for XP.
    let actualScore = isAbandoned ? 0 : currentAnswerResults.reduce((acc, r) => acc + (r?.pointsEarned || (r?.correct ? 1 : 0)), 0);
    // Question-based score — what we SAVE/DISPLAY so the denominator matches the
    // number of assigned questions (e.g. 15), not the expanded sub-question
    // point total (e.g. 21). A multi-part question counts as fully correct only
    // when every part is right.
    // A question solved on the second go counts as half, so this can be a decimal in Daily Practice.
    const questionsCorrect = isAbandoned ? 0 : sessionScore(currentAnswerResults);
    const displayTotal = TOTAL_QUESTIONS;

    try {
      setIsFinishing(true);
      if (isAbandoned) {
        setAnswerResults(['abandoned']);
      }
      // Calculate elapsed time for result screen
      if (quizStartTimeRef.current) {
        setElapsedSeconds(Math.round((Date.now() - quizStartTimeRef.current) / 1000));
      }
      // Compute learning recommendations from all historical stats
      try {
        const analytics = generateLearningRecommendations(dailyStats, []);
        setAnalyticsRecs(analytics.recommendations);
      } catch (e) {
        console.warn('analytics generation failed (non-fatal):', e);
      }
      // Snapshot score/XP for result screen before setStep('result') so the
      // headline does not briefly flash 0 while answerResults settle.
      const maxXp = getChallengeMaxXp(challengeType, hasCalculationTest);
      const modeId = challengeModeRef.current || challengeMode || 'normal';
      const mode = getChallengeMode(modeId);
      const baseXp = getEarnedXp(questionsCorrect, displayTotal, challengeType, hasCalculationTest);
      const modeBonus = getModeBonusXp(modeId, { abandoned: isAbandoned, baseXp });
      const xpEarned = isAbandoned ? 0 : baseXp + modeBonus;
      const maxXpWithBonus = Math.round(maxXp * (1 + (Number(mode.bonusPercent) || 0)));
      const xpBefore = Number(studentProfile?.totalXP) || 0;
      knownXpRef.current = xpBefore + xpEarned;
      setResultXpSnapshot({
        score: isAbandoned ? 0 : questionsCorrect,
        total: displayTotal,
        earned: xpEarned,
        baseXp: isAbandoned ? 0 : baseXp,
        modeBonus,
        challengeMode: modeId,
        previousTotal: xpBefore,
        newTotal: xpBefore + xpEarned,
      });

      // Lock briefly so the auto-update effect in App.jsx can't fire a page
      // reload in the narrow window between quiz end and result render.
      // Release after 1 s — the result screen is fully rendered by then and
      // the student should be free to navigate to other tabs.
      if (setIsLocked) setIsLocked(true);
      setStep('result');
      setTimeout(() => { if (setIsLocked) setIsLocked(false); }, 1000);

      if (user?.uid) {
        const now = new Date();
        const today = now.toLocaleDateString('en-CA'); // Reliable YYYY-MM-DD local date
        const ref = challengeType === 'calc'
          ? doc(db, 'users', user.uid, 'calc_stats', today)
          : doc(db, 'users', user.uid, 'daily_stats', today);
        const assignedYears = Array.isArray(studentProfile?.assignedYear) ? studentProfile.assignedYear : [studentProfile?.assignedYear || studentProfile?.year || CHALLENGE_YEAR];
        const assignedYear = assignedYears[0];
        const assignedChapters = challengeType === 'calc'
          ? (Array.isArray(studentProfile?.assignedChapters) ? studentProfile.assignedChapters.filter(id => id.startsWith('calc-') || id.startsWith('clock-')) : [])
          : getAssignedChapters(studentProfile, assignedYear);
        const assignedTopics = Array.isArray(studentProfile?.assignedTopics) ? studentProfile.assignedTopics : [];
        // Pass hasCalculationTest so a daily-only student earns the full 100 XP
        // (50 XP only applies when the student also has the calculation test).
        // XP uses QUESTION ratio (fully-correct items / assigned count), not
        // sub-question points — multi-part is all-or-nothing for both score and XP.
        const resultStats = summarizeResults(currentAnswerResults);
        const topicStats = summarizeByKey(currentAnswerResults, 'topicId', 'topicTitle', 'topicCode');
        const chapterStats = summarizeByKey(currentAnswerResults, 'chapterId', 'chapterTitle');
        const nextDifficultyMix = adjustDifficultyMix(chapterProgress?.difficultyMix, resultStats);
        
        // ── Off-load heavy working-out images to a sibling subcollection ──
        // Firestore docs are limited to 1 MB. Base64-encoded canvas images
        // can easily push a multi-question record past that limit and cause
        // "Quota exceeded" / "INVALID_ARGUMENT" save failures. Save each
        // question's images in its own working_out/{idx} doc and keep only
        // a `hasWorkingOut` flag in the main record.
        const statColName = challengeType === 'calc' ? 'calc_stats' : 'daily_stats';
        const workingOutWrites = [];
        const withoutWorkingOutImages = (result) => {
          if (!result || typeof result !== 'object') return result;
          const next = { ...result };
          delete next.workingOut;
          delete next.workingOutPages;
          return next;
        };
        const slimAnswerResults = currentAnswerResults.map((r, idx) => {
          if (!r) return r;
          if (isAbandoned) {
            return withoutWorkingOutImages(r);
          }
          const pages = Array.isArray(r.workingOutPages) ? r.workingOutPages.filter(Boolean) : [];
          const single = r.workingOut || null;
          const hasImages = single || pages.length > 0;
          if (!hasImages) {
            return withoutWorkingOutImages(r);
          }
          const woRef = doc(db, 'users', user.uid, statColName, today, 'working_out', String(idx));
          workingOutWrites.push(() => setDoc(woRef, {
            questionIdx: idx,
            workingOut: single,
            workingOutPages: pages,
            savedAt: now.toISOString(),
          }).catch(e => console.warn(`working_out[${idx}] save failed (non-fatal):`, e?.code || e)));
          const rest = withoutWorkingOutImages(r);
          return { ...rest, hasWorkingOut: true };
        });

        // Also strip any embedded base64 image data that might have leaked into
        // questions/options or userAnswers (defence-in-depth — should never
        // happen, but guarantees the main doc stays small). Also drops
        // `undefined` values — Firestore rejects them with "invalid-argument"
        // and real curriculum questions (unlike locally-generated calc
        // questions) carry many optional fields that are frequently undefined.
        const stripDataUrls = (val) => {
          if (val === undefined) return null;
          if (typeof val === 'string') {
            return val.startsWith('data:image/') && !val.startsWith('data:image/svg+xml') ? '[image]' : val;
          }
          if (Array.isArray(val)) return val.map(stripDataUrls);
          if (val && typeof val === 'object') {
            const out = {};
            for (const k of Object.keys(val)) {
              const cleaned = stripDataUrls(val[k]);
              if (cleaned !== null || val[k] !== undefined) out[k] = cleaned;
            }
            return out;
          }
          return val;
        };
        // Strip large fields that are re-fetched live from the questions collection
        // (solutionSteps, graphData, etc.) so the detail_snapshot stays well under
        // Firestore's 1 MB document limit. ChallengeDetailModal re-fetches them.
        const LARGE_QUESTION_FIELDS = ['solutionSteps', 'graphData', 'hint', 'solution', 'subQuestions'];
        const stripLargeFields = (q) => {
          if (!q || typeof q !== 'object') return q;
          const out = { ...q };
          for (const f of LARGE_QUESTION_FIELDS) delete out[f];
          return out;
        };
        const slimQuestions = stripDataUrls((questions || []).map(stripLargeFields));
        const slimUserAnswers = stripDataUrls(userAnswers || []);
        const hasWorkingOut = slimAnswerResults.some(r => r?.hasWorkingOut);

        // ── Secret Notebook: capture this session's wrong questions locally ──
        // Question data stays in localStorage only; just a compact count/tag
        // summary is piggy-backed onto the user doc write below (no extra write).
        let secretNoteSync = null;
        if (!isAbandoned) {
          try {
            const noteKind = challengeType === 'calc' ? 'calc' : 'daily';
            const wrongQuestions = (questions || []).filter((q, i) => {
              const r = currentAnswerResults[i];
              return r && typeof r === 'object' && r.correct === false;
            });
            const reviewableWrongQuestions = wrongQuestions.filter(canGrade);
            if (reviewableWrongQuestions.length > 0) {
              // Wrong questions are added to the Secret Note silently — the
              // student stays on the result screen and can open it manually.
              addMistakes(noteKind, user.uid, reviewableWrongQuestions);
            }
            secretNoteSync = getSyncSnapshot(user.uid);
          } catch (e) {
            console.warn('secret note capture failed (non-fatal):', e);
          }
        }
        const activeCalcSessionMeta = challengeType === 'calc'
          ? (calcSessionMeta || {
              engineVersion: CALC_ENGINE_VERSION,
              generationMode: 'local-random',
              seed: createSessionSeed(),
            })
          : null;

        // Strip answer results down to only the fields needed for learningInsights
        // (topicId, topicCode, topicTitle, correct) so the main stat doc stays small.
        const insightResults = slimAnswerResults.map(r => r ? {
          correct: r.correct,
          // Which bank question it was, for finding the weak kind of question inside a topic (Daily Calculation's are generated).
          ...(challengeType !== 'calc' && r.questionId ? { questionId: String(r.questionId) } : {}),
          topicId: r.topicId || '',
          topicCode: r.topicCode || '',
          topicTitle: r.topicTitle || '',
          type: r.type || '',
          difficulty: r.difficulty || '',
        } : null).filter(Boolean);

        const baseRecord = {
          completed: !isAbandoned,
          abandoned: isAbandoned,
          id: today,
          // Saved score is question-based so it matches the assigned question
          // count. Point-based marks are kept separately for reference.
          score: questionsCorrect,
          total: displayTotal,
          pointsScore: actualScore,
          pointsTotal: totalPossibleScore,
          challengeType,
          challengeMode: modeId,
          modeBonusPercent: mode.bonusPercent,
          modeBonusXp: modeBonus,
          maxXp: isAbandoned ? maxXp : maxXpWithBonus,
          xpEarned,
          year: assignedYear,
          chapterId: assignedChapters.length === 1 ? assignedChapters[0] : 'mixed',
          chapterTitle: assignedChapters.length === 1 ? (questions.find(q => q.chapterId === assignedChapters[0])?.chapterTitle || CHALLENGE_BLUEPRINT?.title || 'Number') : 'Mixed assigned topics',
          assignedChapters,
          assignedTopics,
          timestamp: now.toISOString(),
          dateLabel: now.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }),
          topicStats,
          chapterStats,
          difficultyMixBefore: normalizeMix(chapterProgress?.difficultyMix),
          difficultyMixAfter: nextDifficultyMix,
          answerResults: insightResults, // slim results for Performance Insights
        };
        const record = challengeType === 'calc'
          ? {
              ...baseRecord,
              engineVersion: activeCalcSessionMeta.engineVersion,
              generationMode: activeCalcSessionMeta.generationMode,
              seed: activeCalcSessionMeta.seed,
              questionCount: slimQuestions.length,
              resultCount: slimAnswerResults.length,
              hasDetailSnapshot: !isAbandoned,
              detailAvailable: !isAbandoned,
              hasWorkingOut,
            }
          : {
              ...baseRecord,
              questionCount: slimQuestions.length,
              resultCount: slimAnswerResults.length,
              hasDetailSnapshot: !isAbandoned,
              detailAvailable: !isAbandoned,
              hasWorkingOut,
            };
        const detailSnapshot = !isAbandoned
          ? {
              ...(activeCalcSessionMeta ? {
                engineVersion: activeCalcSessionMeta.engineVersion,
                generationMode: activeCalcSessionMeta.generationMode,
                seed: activeCalcSessionMeta.seed,
              } : {}),
              savedAt: now.toISOString(),
              questions: slimQuestions,
              userAnswers: slimUserAnswers,
              answerResults: stripDataUrls(slimAnswerResults),
              questionComments: stripDataUrls(questionComments.length > 0 ? questionComments : []),
            }
          : null;

        // Diagnostic: log payload size — Firestore enforces a 1 048 576 byte limit
        try {
          const bytes = new Blob([JSON.stringify(record)]).size;
          console.log(`[finishQuiz] record size: ${(bytes / 1024).toFixed(1)} KB`);
          if (bytes > 900_000) {
            console.warn('[finishQuiz] record approaching 1 MB Firestore limit');
          }
        } catch {}

        if (!isAbandoned) {
          if (challengeType === 'daily') {
            setTodayCompleted(true);
            setAbandonedToday(false);
          } else if (challengeType === 'calc') {
            setCalcCompletedToday(true);
            setCalcAbandonedToday(false);
          }
        }
        // 1. Queue every write for this result in one pass, without waiting for the server, so a student who closes
        // the app during a stalled connection still gets all of it once the device reconnects (see queueWriteGroups).
        // Images and the detail snapshot start afterwards: the SDK sends writes in order, and these can be megabytes.
        const adminSummaryPayload = {
          userId: user.uid,
          date: today,
          challengeType,
          score: questionsCorrect,
          total: displayTotal,
          xpEarned,
          studentProfile,
          user,
        };
        // Summary for Dashboard / FlameBuddy (utils/recentPractice) — rides along on the users/{uid} write below.
        const recentPracticeInput = {
          type: challengeType,
          date: today,
          score: questionsCorrect,
          total: displayTotal,
          completed: !isAbandoned,
          topicStats,
          deleteMarker: deleteField(),
        };
        const leaderboardName = studentProfile?.name || studentProfile?.displayName ||
          (studentProfile?.firstName ? `${studentProfile.firstName} ${studentProfile.lastName || ''}`.trim() : '') ||
          user?.displayName || 'Student';
        const leaderboardAvatarUrl = studentProfile?.dreamImageUrl || studentProfile?.avatarUrl ||
          (studentProfile?.avatarStyle && studentProfile?.avatarSeed
            ? `https://api.dicebear.com/7.x/${studentProfile.avatarStyle}/svg?seed=${encodeURIComponent(studentProfile.avatarSeed)}`
            : `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.uid)}`);
        // First, so it is already there when the result below tells the teacher's screens to look.
        if (challengeType === 'daily' && !isAbandoned) saveTopicHistory(user.uid, [{ key: today, topics: encodeTopics(topicStats) }]);
        const [resultSaved, xpSaved] = queueWriteGroups(() => writeBatch(db), [
          // The result and what the teacher's dashboard shows.
          [
            (batch) => batch.set(ref, record, { merge: true }),
            (batch) => queueAdminDailySummary(batch, adminSummaryPayload),
            (batch) => queueChallengeStatusMeta(batch, user.uid, today, challengeType, isAbandoned ? 'abandoned' : 'completed'),
            ...(challengeType === 'daily' && !isAbandoned
              ? [(batch) => queueDailyAssignmentCompleted(batch, user.uid, today)]
              : []),
          ],
          // XP and progress. increment() instead of a transaction: a transaction needs the server, so it cannot be
          // queued. The leaderboard gets the same increment (its entry is created at sign-up).
          [
            (batch) => batch.set(doc(db, 'users', user.uid, 'chapterProgress', `${String(assignedYear || 'General').replace(' ', '_')}_daily`), {
              year: assignedYear || 'General',
              chapterId: record.chapterId,
              chapterTitle: record.chapterTitle,
              assignedChapters,
              assignedTopics,
              difficultyMix: nextDifficultyMix,
              lastResultStats: resultStats,
              lastTopicStats: topicStats,
              lastChapterStats: chapterStats,
              lastScore: actualScore,
              lastTotal: totalPossibleScore,
              updatedAt: now.toISOString(),
            }, { merge: true }),
            (batch) => batch.set(doc(db, 'sync_meta', getChallengeBootMetaId(user.uid, today)), {
              version: Date.now(),
              progressVersion: Date.now(),
              updatedAt: serverTimestamp(),
            }, { merge: true }),
            (batch) => batch.set(doc(db, 'users', user.uid), {
              totalXP: increment(xpEarned),
              challengesCompleted: increment(1),
              lastActive: now.toISOString(),
              recentPractice: buildRecentPracticePatch(studentProfile?.recentPractice, recentPracticeInput),
              // Secret Notebook summary for the teacher's student profile.
              ...(secretNoteSync || {}),
            }, { merge: true }),
            (batch) => batch.set(doc(db, 'leaderboard', user.uid), {
              name: leaderboardName,
              avatarUrl: leaderboardAvatarUrl,
              // Same increment as the student document, so a stale on-device total cannot overwrite newer XP.
              totalXP: increment(xpEarned),
              lastUpdated: serverTimestamp(),
              role: studentProfile?.role || 'student',
              year: assignedYear || '',
            }, { merge: true }),
          ],
        ]);
        resultSaved.catch((err) => {
          console.error('Challenge result save failed:', err);
          showToast(`Save Failed: ${err?.message || 'Database error'}. Your score was ${actualScore}/${TOTAL_QUESTIONS}`, 'error');
        });
        xpSaved.catch((err) => {
          console.warn('progress/xp sync failed after challenge save (non-critical):', err?.code || err?.message || err);
          setDoc(doc(db, 'users', user.uid), {
            recentPractice: buildRecentPracticePatch(studentProfile?.recentPractice, recentPracticeInput),
          }, { merge: true }).catch(() => {});
          setDoc(ref, {
            progressSyncFailed: true,
            progressSyncError: err?.code || err?.message || 'unknown',
          }, { merge: true }).catch(() => {});
        });

        // Best-effort: none of these block anything else.
        workingOutWrites.forEach((startWrite) => startWrite());
        if (detailSnapshot) {
          setDoc(doc(db, 'users', user.uid, statColName, today, 'detail_snapshot', 'main'), detailSnapshot, { merge: true })
            .catch((err) => {
              console.warn('detail snapshot save failed (non-critical):', err?.code || err);
              setDoc(ref, {
                detailSaveFailed: true,
                detailAvailable: false,
                detailSaveError: err?.code || err?.message || 'unknown',
              }, { merge: true }).catch(() => {});
            });
        }

        // New stat → Dashboard week bar chart + insights are stale; drop caches
        // so the next Dashboard visit (or live listener) re-reads immediately.
        try {
          localCache.remove(`dashboard-insights-${user.uid}`);
          localCache.remove(`dashboard-week-practice-v1-${user.uid}`);
          localCache.remove(`flame-buddy-tasks-${user.uid}`);
          localCache.remove(`flame-buddy-perf-v1-${user.uid}`);
          if (typeof window !== 'undefined') {
            if (challengeType === 'daily') {
              window.dispatchEvent(new CustomEvent('sapere:daily-practice-completed', {
                detail: {
                  uid: user.uid,
                  date: today,
                  score: questionsCorrect,
                  total: displayTotal,
                  completed: !isAbandoned,
                  challengeType: 'daily',
                },
              }));
            }
            // Flame coach: score mantra + "review your misses" on the result screen.
            // Also pass sketch usage so Flame can gently (then snitch-ily) nag
            // when the student only picks answers and never writes working out.
            if (!isAbandoned && displayTotal > 0) {
              const sketchQs = currentAnswerResults.filter((r) => r && r.sketchAvailable === true);
              const levelOf = (r) => r.inkLevel
                || (r.hadWorkingOut ? 'substantial' : (r.hadAnyInk ? 'light' : 'empty'));
              const emptyQs = sketchQs.filter((r) => levelOf(r) === 'empty');
              const lightQs = sketchQs.filter((r) => levelOf(r) === 'light');
              const substantialQs = sketchQs.filter((r) => levelOf(r) === 'substantial');
              // "Weak" working out = empty OR light (dots only) — used for soft nags / streak.
              const weakQs = sketchQs.filter((r) => levelOf(r) !== 'substantial');
              const emptyWorkingOutCount = emptyQs.length;
              const lightWorkingOutCount = lightQs.length;
              const withWorkingOutCount = substantialQs.length;
              const weakWorkingOutCount = weakQs.length;
              const emptyAndWrongCount = emptyQs.filter((r) => r.correct === false && !r.isPending).length;
              const emptyAndCorrectCount = emptyQs.filter((r) => r.correct === true).length;
              const lightAndWrongCount = lightQs.filter((r) => r.correct === false && !r.isPending).length;
              window.dispatchEvent(new CustomEvent('sapere:challenge-result', {
                detail: {
                  uid: user.uid,
                  date: today,
                  score: questionsCorrect,
                  total: displayTotal,
                  wrong: Math.max(0, displayTotal - questionsCorrect),
                  completed: true,
                  challengeType,
                  sketchQuestionCount: sketchQs.length,
                  emptyWorkingOutCount,
                  lightWorkingOutCount,
                  withWorkingOutCount,
                  weakWorkingOutCount,
                  emptyAndWrongCount,
                  emptyAndCorrectCount,
                  lightAndWrongCount,
                },
              }));
            }
          }
        } catch (_) { /* non-fatal */ }
        // Point-delete old YYYY-MM-DD stat docs (no full subcollection scan).
        const pruneCol = challengeType === 'calc' ? 'calc_stats' : 'daily_stats';
        pruneOldChallengeStats(user.uid, pruneCol).catch(() => {});

        if (!isAbandoned) {
          const displayName = studentProfile?.name || studentProfile?.displayName ||
            (studentProfile?.firstName ? `${studentProfile.firstName} ${studentProfile.lastName || ''}`.trim() : '') ||
            user?.displayName || user?.email || 'Student';
          notifyTeacherChallengeCompleted({
            studentId: user.uid,
            studentName: displayName,
            challengeType,
            score: questionsCorrect,
            total: displayTotal,
            xpEarned,
            completedAt: now.toISOString(),
            reviewCount: sessionReviewCountRef.current,
            reportCount: sessionReportCountRef.current,
          }).catch((err) => {
            console.warn('Teacher completion notification failed (non-critical):', err?.code || err);
          });
        }

        // --- Local State Updates ---

        // Update practice pool: mark shown questions as done, accumulate accuracy.
        // Runs even when isAbandoned — an abandoned/timed-out session still
        // ASSIGNED and displayed these questions to the student, so they must
        // count as "seen" regardless of whether the attempt earned credit.
        // Gating this on !isAbandoned used to mean any close-tab/all-expired
        // finish left every one of that day's questions (including ones the
        // student had genuinely already answered) marked "undone" — the very
        // next day's prepareNextDailyAssignment would then draw from a pool
        // that had no idea they'd just been shown, and could reselect the
        // exact same questions again. Repeated abandons compound this into
        // the same problem recurring for several days in a row.
        if (challengeType === 'daily') {
          const poolResults = currentAnswerResults
            .map((r, i) => ({
              id: questions[i]?.id,
              chapterId: r?.chapterId || questions[i]?.chapterId,
              correct: Boolean(r?.correct),
            }))
            .filter((r) => r.id && r.chapterId);
          // Awaited (not fire-and-forget) — otherwise closing the tab right
          // after finishing can cut this write off before it lands, leaving
          // just-answered questions marked "undone" so they resurface later.
          await updatePoolAfterQuiz(user.uid, poolResults);
        }

        // Auto Mode: record per-group results so the weekly evaluation can
        // level each row up/down independently.
        if (challengeType === 'calc' && !isAbandoned && calcAutoProgressRef.current) {
          const groupResults = aggregateGroupResults(calcAutoProgressRef.current, currentAnswerResults);
          if (groupResults.length > 0) recordCalcSession(user.uid, groupResults).catch(() => {});
        }

        setChapterProgress(prev => ({
          ...(prev || {}),
          difficultyMix: nextDifficultyMix,
          lastResultStats: resultStats,
          lastTopicStats: topicStats,
          lastChapterStats: chapterStats,
        }));
        
        // Refresh history from Firestore now that the new record is written
        // (deriveStatus:false — finishQuiz already set the completion state).
        fetchHistory({ deriveStatus: false }).catch(() => {});
        if (challengeType === 'daily') {
          setTodayCompleted(true);
          setAbandonedToday(false);
          // Stamp for next-day Secret Note clear bonus (skipped days must not award).
          if (!isAbandoned) markLocalChallengeCompleted(user.uid, today, 'daily');
        } else if (challengeType === 'calc') {
          setCalcCompletedToday(true);
          setCalcAbandonedToday(false);
          setCalcSessionMeta(null);
          if (!isAbandoned) markLocalChallengeCompleted(user.uid, today, 'calc');
        }
        const cacheKey = getChallengeBootCacheKey(user.uid);
        const cachedBoot = localCache.get(cacheKey) || {};
        const nextStatus = {
          daily: challengeType === 'daily' ? 'completed' : (cachedBoot.todayCompleted ? 'completed' : cachedBoot.abandonedToday ? 'abandoned' : 'open'),
          calc: challengeType === 'calc' ? 'completed' : (cachedBoot.calcCompletedToday ? 'completed' : cachedBoot.calcAbandonedToday ? 'abandoned' : 'open'),
        };
        const statusFlags = applyChallengeStatus(nextStatus);
        localCache.set(cacheKey, {
          ...cachedBoot,
          ...statusFlags,
          date: today,
          dailyStatus: nextStatus.daily,
          calcStatus: nextStatus.calc,
          studentProfile,
          chapterProgress: {
            ...(chapterProgress || {}),
            difficultyMix: nextDifficultyMix,
            lastResultStats: resultStats,
            lastTopicStats: topicStats,
            lastChapterStats: chapterStats,
          },
          savedAt: Date.now(),
        });
        if (challengeType === 'daily') {
          // --- PROACTIVE GENERATION ---
          // Re-fetch the profile once so any teacher curriculum change made
          // during the test is applied, then pre-build the NEXT daily
          // assignment with the latest curriculum (0 latency next attempt).
          refreshStudentProfile()
            .then((freshProfile) => prepareNextDailyAssignment({
              uid: user.uid,
              studentProfile: freshProfile || studentProfile,
              questionCount: getQuestionCount('daily'),
            }))
            .catch((err) => console.warn('Proactive assignment generation failed (non-critical):', err));
        }
      }
    } catch (err) {
      console.error("Error in finishQuiz:", err);
      showToast(`Save Failed: ${err.message || 'Database error'}. Your score was ${actualScore}/${TOTAL_QUESTIONS}`, 'error');
      setStep('result');
    }
  };
  // Keep refs current so effects never capture stale closures.
  useEffect(() => {
    finishQuizRef.current = finishQuiz;
  }, [finishQuiz]);
  useEffect(() => {
    handleAnswerRef.current = handleAnswer;
  }, [handleAnswer]);

  const renderDetailModal = () => {
    if (!selectedChallenge) return null;
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={() => setSelectedChallenge(null)}
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(12px)' }}
        />
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          style={{ position: 'relative', width: '100%', maxWidth: '700px', maxHeight: '85vh', backgroundColor: '#fff', borderRadius: '24px', overflowY: 'auto', padding: '32px', display: 'flex', flexDirection: 'column' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 900 }}>Challenge Details</h2>
              <p style={{ margin: 0, color: '#64748b', fontWeight: 600 }}>{formatHistoryDate(selectedChallenge)} • Score: {selectedChallenge.score || 0}/{selectedChallenge.total || 0}</p>
            </div>
            <button onClick={() => setSelectedChallenge(null)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}>
              <X size={20} />
            </button>
          </div>

          {selectedChallenge.hasDetailSnapshot && !selectedChallenge.detailSnapshotLoaded && !(Array.isArray(selectedChallenge.questions) && selectedChallenge.questions.length > 0) ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b', background: '#f8fafc', borderRadius: '16px', border: '2px dashed #e2e8f0' }}>
              <div className="app-spinner" style={{ margin: '0 auto 16px' }}></div>
              <p style={{ margin: 0, fontWeight: 800, fontSize: '1.05rem' }}>Loading details...</p>
            </div>
          ) : Array.isArray(selectedChallenge.questions) && selectedChallenge.questions.length > 0 ? (
            (!selectedChallenge.answerResults || selectedChallenge.answerResults.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '16px', border: '2px dashed #e2e8f0' }}>
                <AlertTriangle size={48} style={{ opacity: 0.2, margin: '0 auto 16px', color: '#ef4444' }} />
                <p style={{ margin: 0, fontWeight: 700, fontSize: '1.1rem', color: '#ef4444' }}>No Data Available</p>
                <p style={{ margin: '8px 0 0', fontSize: '0.9rem' }}>This challenge was abandoned or refreshed before any questions were answered.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {selectedChallenge.questions.map((q, idx) => {
                  const result = selectedChallenge.answerResults?.[idx];
                  const userAnswer = result?.selectedAnswer ?? (selectedChallenge.userAnswers ? selectedChallenge.userAnswers[idx] : null);
                  const qData = q || questions.find(qq => qq.id === result.questionId);
                  if (!qData) return null;

                  // Legacy records predate the stored `correct` flag. selectedAnswer
                  // is option TEXT, so grade it as text — comparing it to a raw
                  // index answer marked every old MC row wrong.
                  const isCorrect = typeof result?.correct === 'boolean'
                    ? result.correct
                    : gradeMcSelection(qData, userAnswer, null, qData.options || []);
                  const questionText = toDisplayText(qData?.text || qData?.question, 'Question text unavailable');
                  const lazyWO = workingOutByIdx[idx];
                  const workingOutPages = getWorkingOutPages(lazyWO ? { ...result, ...lazyWO } : result);
                  
                  return (
                    <div key={idx} style={{ padding: '20px', borderRadius: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', position: 'relative' }}>
                      {qData.isManual && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const savedSketch = (lazyWO ? { ...result, ...lazyWO } : result)?.workingOut
                              || (lazyWO ? { ...result, ...lazyWO } : result)?.answerImage
                              || null;
                            setReportedQuestion(qData);
                            reportedQuestionRef.current = {
                              ...qData,
                              _studentAnswer: userAnswer,
                              _sketchDataUrl: savedSketch,
                            };
                            setIsReporting(true);
                          }}
                          style={{ position: 'absolute', top: '16px', right: '16px', border: 'none', background: '#fff', padding: '6px', borderRadius: '8px', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', fontWeight: 800, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}
                        >
                          <Flag size={14} /> REPORT
                        </button>
                      )}
                      {qData.source && (
                        <div style={{ marginBottom: '8px' }}>
                          <span style={{ fontSize: '0.62rem', fontWeight: 900, background: '#fef3c7', color: '#92400e', padding: '3px 9px', borderRadius: '7px', letterSpacing: '0.04em' }}>
                            📄 {qData.source}
                          </span>
                        </div>
                      )}
                      <div style={{ fontWeight: 800, marginBottom: '16px', color: '#1e293b', fontSize: '1.05rem', lineHeight: 1.5, paddingRight: qData.isManual ? '80px' : '0' }}>
                        {idx + 1}. <MathView content={questionText} graphData={qData.graphData} />
                      </div>

                      {workingOutPages.length > 0 && (
                        <div style={{ marginBottom: '16px', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#fff' }}>
                          <button
                            onClick={() => setWorkingOutPreview({ pages: workingOutPages, page: 0, title: `Question ${idx + 1} Working Out` })}
                            style={{ width: '100%', padding: '8px 12px', background: '#f8fafc', border: 'none', borderBottom: '1px solid #e2e8f0', fontSize: '0.7rem', fontWeight: 800, color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left', cursor: 'pointer' }}
                          >
                            Working Out {workingOutPages.length > 1 ? `• ${workingOutPages.length} pages` : '• Click to enlarge'}
                          </button>
                          <button
                            onClick={() => setWorkingOutPreview({ pages: workingOutPages, page: 0, title: `Question ${idx + 1} Working Out` })}
                            style={{ width: '100%', border: 'none', padding: 0, background: '#fff', cursor: 'zoom-in' }}
                          >
                            <img src={workingOutPages[0]} alt="Student Working Out" style={{ width: '100%', maxHeight: '400px', objectFit: 'contain', background: '#fff', display: 'block' }} />
                          </button>
                        </div>
                      )}
                      
                      {qData.subQuestions?.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {qData.subQuestions.map((sq, sIdx) => {
                            const sqTeacher = subNeedsTeacher(sq);
                            const sUserAnswer = userAnswer && typeof userAnswer === 'object' ? userAnswer[sq.id || sIdx] : '';
                            const sResult = result?.subResults?.[sIdx] || result?.subResults?.[sq.id];
                            const sIsCorrect = sqTeacher
                              ? null
                              : typeof sResult?.correct === 'boolean'
                              ? sResult.correct
                              : gradeMcSelection(sq, sUserAnswer, null, sq.options || []);

                            return (
                              <div key={sIdx} style={{ padding: '16px', background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ fontWeight: 700, marginBottom: '8px', color: '#334155' }}>
                                  ({String.fromCharCode(97 + sIdx)}) <MathView content={toDisplayText(sq.text || sq.question)} graphData={sq.graphData} />
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: sqTeacher ? '#6d28d9' : (sIsCorrect ? '#10b981' : '#f43f5e'), fontWeight: 700, flexWrap: 'wrap' }}>
                                  {sqTeacher ? <PenLine size={16} /> : sIsCorrect ? <Check size={16} /> : <X size={16} />}
                                  {sqTeacher
                                    ? <span>Pending teacher review (answered on sketch board)</span>
                                    : (sUserAnswer !== undefined && sUserAnswer !== null && sUserAnswer !== ''
                                      ? <MathView content={String(sUserAnswer)} />
                                      : <span>(No Answer)</span>)}
                                  {!sqTeacher && !sIsCorrect && (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#64748b', marginLeft: '8px' }}>
                                      Correct: <MathView content={String(sq.answer ?? '')} />
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: isCorrect ? '#10b981' : '#f43f5e', fontWeight: 700, flexWrap: 'wrap' }}>
                          {isCorrect ? <Check size={20} /> : <X size={20} />}
                          {userAnswer !== undefined && userAnswer !== null && userAnswer !== '' && typeof userAnswer !== 'object'
                            ? <MathView content={String(userAnswer)} />
                            : <span>(No Answer)</span>}
                          {!isCorrect && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#64748b', marginLeft: '12px' }}>
                              Correct: <MathView content={(() => {
                                if (qData._shuffledAnswer !== undefined) return String(qData._shuffledAnswer);
                                if (qData.type === 'multiple_choice' && qData.isManual) {
                                  const opts = getOptions(qData);
                                  const ai = parseInt(qData.answer, 10);
                                  if (!Number.isNaN(ai) && opts[ai] !== undefined) return String(getOptionText(opts[ai]));
                                }
                                return String(qData.answer ?? '');
                              })()} />
                            </span>
                          )}
                        </div>
                      )}
                      
                      {result?.teacherFeedback && (
                        <div style={{ marginTop: '16px', padding: '16px', borderRadius: '12px', background: result?.correct ? '#f0fdf4' : '#fef2f2', border: `1px solid ${result?.correct ? '#bbf7d0' : '#fecaca'}` }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <MessageSquare size={14} style={{ color: result?.correct ? '#166534' : '#991b1b' }} />
                            <span style={{ fontSize: '0.75rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', color: result?.correct ? '#166534' : '#991b1b', flex: 1 }}>Teacher Feedback</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.92rem', color: result?.correct ? '#166534' : '#7f1d1d', lineHeight: 1.6 }}>{result.teacherFeedback}</p>
                          {result.teacherAnnotation && (
                            <img src={result.teacherAnnotation} alt="Teacher markup" style={{ marginTop: '12px', width: '100%', borderRadius: '10px', objectFit: 'contain', border: '1px solid #e2e8f0' }} />
                          )}
                        </div>
                      )}

                      {qData.solution && (
                        <div style={{ marginTop: '16px', padding: '16px', borderRadius: '12px', background: '#e0e7ff', color: '#4338ca', fontSize: '0.9rem', fontWeight: 600 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <Lightbulb size={16} /> <span style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Solution</span>
                          </div>
                          <MathView content={qData.solution} graphData={qData.graphData} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '16px', border: '2px dashed #e2e8f0' }}>
              <Trophy size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '1.1rem' }}>Detailed history not available.</p>
              <p style={{ margin: '8px 0 0', fontSize: '0.9rem' }}>This challenge was completed before detailed tracking was enabled.</p>
            </div>
          )}
        </motion.div>
      </div>
    );
  };

  const renderHistoryView = () => (
    <>
      <div className="app-page__header" style={{ marginBottom: '24px' }}>
        <div className="app-page__title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button onClick={() => setViewMode('challenge')} className="app-icon-button" style={{ background: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', cursor: 'pointer' }}>
              <ChevronLeft size={24} />
            </button>
            <h2>Test History</h2>
          </div>
          <p>Review your past challenges and performance</p>
        </div>
      </div>
      
      <div className="challenge-container" style={{ maxWidth: '600px', margin: '0 auto', width: '100%', paddingBottom: '40px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {history.length > 0 ? history.map((item, idx) => (
            <React.Fragment key={`${item.statCollection || item.challengeType || 'daily'}-${item.id || idx}`}>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="app-panel" 
              onClick={() => setSelectedChallenge(item)}
              style={{ padding: '20px', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
            >
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1e1b4b', marginBottom: '4px' }}>
                  {item.challengeType === 'calc' ? 'Daily Calculation' : 'Daily Practice'} • {formatHistoryDate(item)}
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8' }}>
                  {item.total || 0} Questions • {item.total ? Math.round(((item.score || 0)/item.total)*100) : 0}% Accuracy
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: item.score >= Math.ceil((item.total || 0) * 0.8) ? '#10b981' : item.score >= Math.ceil((item.total || 0) * 0.5) ? '#f59e0b' : '#f43f5e' }}>
                  {item.score || 0}/{item.total || 0}
                </div>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6366f1' }}>
                  +{item.xpEarned ?? getEarnedXp(item.score || 0, item.total || 0, item.challengeType || 'daily', hasCalculationTest)} XP
                </div>
              </div>
            </motion.div>
            {item.hasExtraRounds && <ExtraRoundsPanel uid={user?.uid} date={item.id} summary={item.extraSummary} isMobile={isMobile} />}
            </React.Fragment>
          )) : (
            <div className="app-empty" style={{ padding: '60px 0', background: '#f8fafc', borderRadius: '24px' }}>
              <Trophy size={48} style={{ color: '#cbd5e1', margin: '0 auto 16px', opacity: 0.5 }} />
              <p style={{ fontWeight: 600, color: '#94a3b8', margin: 0 }}>No tests completed yet. Start your first challenge!</p>
            </div>
          )}
        </div>
      </div>
    </>
  );

  const renderWorkingOutPreview = () => {
    if (!workingOutPreview) return null;
    return (
      <div style={{ position: 'fixed', inset: 0, zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={() => setWorkingOutPreview(null)}
          style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.88)', backdropFilter: 'blur(10px)' }}
        />
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          style={{ position: 'relative', width: 'min(94vw, 1100px)', height: 'min(88vh, 820px)', background: '#fff', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 30px 80px rgba(0,0,0,0.25)' }}
        >
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: '#f8fafc' }}>
            <div style={{ fontWeight: 900, color: '#1e293b' }}>
              {workingOutPreview.title} <span style={{ color: '#64748b', fontWeight: 800 }}>• Page {workingOutPreview.page + 1}/{workingOutPreview.pages.length}</span>
            </div>
            <button onClick={() => setWorkingOutPreview(null)} style={{ border: 'none', background: '#e2e8f0', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#475569' }}>
              <X size={20} />
            </button>
          </div>
          <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', position: 'relative', padding: '16px' }}>
            {workingOutPreview.pages.length > 1 && (
              <button
                onClick={() => setWorkingOutPreview(prev => ({ ...prev, page: Math.max(0, prev.page - 1) }))}
                disabled={workingOutPreview.page === 0}
                style={{ position: 'absolute', left: '16px', zIndex: 2, width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: workingOutPreview.page === 0 ? '#e2e8f0' : '#fff', color: workingOutPreview.page === 0 ? '#94a3b8' : '#4f46e5', boxShadow: '0 10px 24px rgba(15,23,42,0.12)', cursor: workingOutPreview.page === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ChevronLeft size={24} />
              </button>
            )}
            <img src={workingOutPreview.pages[workingOutPreview.page]} alt="Working out page" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', background: '#fff', borderRadius: '16px', boxShadow: '0 18px 48px rgba(15,23,42,0.14)' }} />
            {workingOutPreview.pages.length > 1 && (
              <button
                onClick={() => setWorkingOutPreview(prev => ({ ...prev, page: Math.min(prev.pages.length - 1, prev.page + 1) }))}
                disabled={workingOutPreview.page === workingOutPreview.pages.length - 1}
                style={{ position: 'absolute', right: '16px', zIndex: 2, width: '44px', height: '44px', borderRadius: '50%', border: 'none', background: workingOutPreview.page === workingOutPreview.pages.length - 1 ? '#e2e8f0' : '#fff', color: workingOutPreview.page === workingOutPreview.pages.length - 1 ? '#94a3b8' : '#4f46e5', boxShadow: '0 10px 24px rgba(15,23,42,0.12)', cursor: workingOutPreview.page === workingOutPreview.pages.length - 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  };

  if (loading) return <LoadingScreen detail={loadStage} />;

  return (
    <div className="app-page">
      <AnimatePresence mode="wait">
        {viewMode === 'history' ? (
          <motion.div 
            key="history-view"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {renderHistoryView()}
          </motion.div>
        ) : (
          <motion.div 
            key="challenge-view"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            <AnimatePresence mode="wait">
              {step === 'start' && restoredDraft && restoredDraft.allExpired && (() => {
                // All questions timed out while away — nothing to resume, so
                // auto-submit as abandoned/zero and stay on the start screen
                // (no navigation, so nothing surprising for the student here).
                const d = restoredDraft;
                clearDraft();
                setRestoredDraft(null);
                setChallengeType(d.challengeType);
                setCurrentSessionId(d.currentSessionId);
                setCalcSessionMeta(d.calcSessionMeta);
                setQuestions(d.questions);
                setUserAnswers(d.userAnswers);
                setAnswerResults(d.answerResults);
                setScore(d.score);
                setTimeout(() => {
                  finishQuizRef.current?.(true); // isAbandoned=true
                }, 100);
                return null;
              })()}
              {step === 'start' && restoredDraft && !restoredDraft.allExpired && (
                <motion.div
                  key="resume-prompt"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  style={{
                    borderRadius: 28, padding: '28px 24px', background: '#fff',
                    border: '1px solid #eceaf6', boxShadow: '0 12px 30px rgba(99,102,241,0.1)',
                    textAlign: 'center', maxWidth: 420, margin: '40px auto',
                  }}
                >
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1e1b4b', marginBottom: 8 }}>
                    Resume your unfinished challenge?
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: 20 }}>
                    You left off at question {restoredDraft.currentIdx + 1} of {restoredDraft.questions.length}.
                  </div>
                  <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                    <button
                      type="button"
                      onClick={() => { clearDraft(); setRestoredDraft(null); }}
                      style={{
                        padding: '12px 20px', borderRadius: 14, border: '1px solid #e2e8f0',
                        background: '#f8fafc', color: '#334155', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
                      }}
                    >
                      Start Fresh
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = restoredDraft;
                        setChallengeType(d.challengeType);
                        setCurrentSessionId(d.currentSessionId);
                        setCalcSessionMeta(d.calcSessionMeta);
                        setQuestions(d.questions);
                        setCurrentIdx(d.currentIdx);
                        setScore(d.score);
                        setUserAnswers(d.userAnswers);
                        setAnswerResults(d.answerResults);
                        setShuffledOptions(d.shuffledOptions || []);
                        setSubAnswers(d.subAnswers || {});
                        setTimeLeft(d.timeLeft);
                        setAttempt(d.attempt || FIRST_TRY);
                        setSolvedParts(d.solvedParts || {});
                        // The per-question countdown effect only runs once questionStartTime
                        // is set (normally done by setupQuestion() on a fresh start / next
                        // question). This resume path skips that, so questionStartTime
                        // would stay null and the countdown effect's early-return would leave
                        // the timer frozen at d.timeLeft forever — no pressure at all, most
                        // noticeable in Extreme mode where the whole point is a short clock.
                        resumeDurationRef.current = d.timeLeft;
                        setQuestionStartTime(Date.now());
                        quizStartTimeRef.current = Date.now();
                        setStep('quiz');
                        if (setIsLocked) setIsLocked(true);
                        setRestoredDraft(null);
                        try {
                          const rq = d.questions?.[d.currentIdx];
                          window.dispatchEvent(new CustomEvent('sapere:quiz-session', {
                            detail: {
                              uid: user?.uid,
                              phase: 'start',
                              challengeType: d.challengeType,
                              questionIndex: d.currentIdx,
                              hasHint: Boolean(hintTextOf(rq)),
                              hintText: hintTextOf(rq),
                              timeLimit: Number(rq?.timeLimit) || 30,
                            },
                          }));
                        } catch { /* ignore */ }
                      }}
                      style={{
                        padding: '12px 20px', borderRadius: 14, border: 'none',
                        background: '#6366f1', color: '#fff', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
                        boxShadow: '0 10px 24px rgba(99,102,241,0.35)',
                      }}
                    >
                      Resume
                    </button>
                  </div>
                </motion.div>
              )}
              {step === 'start' && !restoredDraft && (
                <ChallengeStartView
                  key="start"
                  studentProfile={studentProfile}
                  todayStatusReady={todayStatusReady}
                  todayCompleted={todayCompleted}
                  abandonedToday={abandonedToday}
                  calcCompletedToday={calcCompletedToday}
                  calcAbandonedToday={calcAbandonedToday}
                  history={history}
                  onStartDailyQuiz={requestStartDaily}
                  onStartExtraRound={startExtraRound}
                  extraRoundBusy={extraRoundBusy}
                  extraRoundsToday={(
                    <ExtraRoundsPanel
                      uid={user?.uid}
                      date={new Date().toLocaleDateString('en-CA')}
                      summary={newestTotals(studentProfile?.extraPractice, loadRunningTotals(user?.uid), new Date().toLocaleDateString('en-CA'))}
                      isMobile={isMobile}
                    />
                  )}
                  onStartCalculationQuiz={requestStartCalc}
                  onViewHistory={handleViewFeedback}
                  newFeedbackCount={Number(studentProfile?.unreadFeedbackCount) || 0}
                  onViewFeedback={onOpenFeedback}
                  onOpenFeedback={onOpenFeedback}
                  onBack={onBack}
                  getQuestionCount={getQuestionCount}
                  getChallengeMaxXp={getChallengeMaxXp}
                  hasCalculationTest={hasCalculationTest}
                  learningInsights={learningInsights}
                  analytics={history.length > 0 ? generateLearningRecommendations(
                    history.filter(s => s.statCollection !== 'calc_stats' && s.challengeType !== 'calc'),
                    history.filter(s => s.statCollection === 'calc_stats' || s.challengeType === 'calc')
                  ) : null}
                  recentHistory={history}
                  isMobile={isMobile}
                  secretNote={{
                    daily: { total: getNoteCount('daily', user?.uid), due: getDueCount('daily', user?.uid), nextDueAt: getNextDueAt('daily', user?.uid) },
                    calc: { total: getNoteCount('calc', user?.uid), due: getDueCount('calc', user?.uid), nextDueAt: getNextDueAt('calc', user?.uid) },
                  }}
                  onOpenSecretNote={(k) => { setSecretNoteKind(k); setStep('secretNote'); }}
                  user={user}
                />
              )}

              {tapShield && createPortal(
                <div key="tap-shield" aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 2147483647 }} />,
                document.body
              )}

              {(step === 'quiz' || step === 'feedback') && (
                <ChallengeQuizView
                  key="quiz"
                  step={step}
                  onReport={() => { reportedQuestionRef.current = null; setReportedQuestion(null); setIsReporting(true); }}
                  questions={questions}
                  currentIdx={currentIdx}
                  TOTAL_QUESTIONS={TOTAL_QUESTIONS}
                  timeLeft={timeLeft}
                  timed={isTimedSession(challengeType)}
                  sessionLabel={challengeType === 'extra' ? 'Extra round' : 'Daily Study'}
                  attempt={usesAnswerAttempts(challengeType) ? attempt : FIRST_TRY}
                  showFirstTryHint={!usesAnswerAttempts(challengeType)}
                  lockedParts={usesAnswerAttempts(challengeType) ? solvedParts : {}}
                  countdown={countdown}
                  flash={flash}
                  selectedOption={selectedOption}
                  setSelectedOption={setSelectedOption}
                  selectedOptionIdx={selectedOptionIdx}
                  isCorrect={isCorrect}
                  subAnswers={subAnswers}
                  setSubAnswers={setSubAnswers}
                  userAnswers={userAnswers}
                  showHint={showHint}
                  setShowHint={setShowHint}
                  isSubmittingCanvas={isSubmittingCanvas}
                  isMobile={isMobile}
                  showSplitScreen={showSplitScreen}
                  showSideCanvas={showSideCanvas}
                  isTabletCanvasLayout={isTabletCanvasLayout}
                  handleAnswer={handleAnswer}
                  nextQuestion={nextQuestion}
                  canvasRef={canvasRef}
                  answerInputRef={answerInputRef}
                  shuffledOptions={shuffledOptions}
                  questionComments={questionComments}
                  setQuestionComments={setQuestionComments}
                />
              )}

              {step === 'result' && (
                <ChallengeResultView
                  key="result"
                  onAnotherRound={challengeType !== 'calc' && todayCompleted ? startExtraRound : null}
                  anotherRoundBusy={extraRoundBusy}
                  questions={questions}
                  userAnswers={userAnswers}
                  answerResults={answerResults}
                  score={
                    resultXpSnapshot?.score != null
                      ? resultXpSnapshot.score
                      : resultQuestionsCorrect
                  }
                  totalPossibleScore={
                    resultXpSnapshot?.total != null
                      ? resultXpSnapshot.total
                      : TOTAL_QUESTIONS
                  }
                  xpEarnedOverride={
                    resultXpSnapshot?.earned
                    ?? getEarnedXp(resultQuestionsCorrect, TOTAL_QUESTIONS, challengeType, hasCalculationTest)
                  }
                  modeBonusXp={resultXpSnapshot?.modeBonus || 0}
                  challengeMode={resultXpSnapshot?.challengeMode || challengeMode || 'normal'}
                  previousTotalXP={resultXpSnapshot?.previousTotal}
                  newTotalXP={resultXpSnapshot?.newTotal}
                  TOTAL_QUESTIONS={TOTAL_QUESTIONS}
                  challengeType={challengeType}
                  challengeBlueprint={CHALLENGE_BLUEPRINT}
                  hasCalculationTest={hasCalculationTest}
                  elapsedSeconds={elapsedSeconds}
                  userName={studentProfile?.firstName || studentProfile?.displayName?.split(' ')?.[0] || ''}
                  recommendations={analyticsRecs}
                  onReviewAnswers={() => {
                    // Enter the full-screen Review view with the in-memory
                    // quiz data (questions/userAnswers/answerResults are still
                    // in component state right after the result screen).
                    setStep('review');
                  }}
                  onBack={() => {
                    if (setIsLocked) setIsLocked(false);
                    onBack();
                  }}
                />
              )}

              {step === 'review' && (
                <ChallengeReviewView
                  key="review"
                  questions={questions}
                  userAnswers={userAnswers}
                  answerResults={answerResults}
                  questionComments={questionComments}
                  startIdx={0}
                  isMobile={isMobile}
                  isTabletLayout={isTabletCanvasLayout}
                  onClose={() => setStep('result')}
                  statColName={challengeType === 'calc' ? 'calc_stats' : 'daily_stats'}
                  sessionId={currentSessionId}
                />
              )}

              {step === 'secretNote' && secretNoteKind && (
                <SecretNoteView
                  key="secretNote"
                  kind={secretNoteKind}
                  uid={user?.uid}
                  user={user}
                  studentProfile={studentProfile}
                  studentName={studentProfile?.firstName || studentProfile?.displayName?.split(' ')?.[0] || user?.displayName?.split(' ')?.[0] || ''}
                  isMobile={isMobile}
                  onClose={() => { setSecretNoteKind(null); setStep('start'); }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedChallenge && Array.isArray(selectedChallenge.questions) && selectedChallenge.questions.length > 0 ? (
          <ChallengeReviewView
            key={`history-review-${selectedChallenge.id}`}
            questions={selectedChallenge.questions}
            userAnswers={selectedChallenge.userAnswers || []}
            // The pictures of the working out live in their own docs and arrive after the record.
            answerResults={(selectedChallenge.answerResults || []).map((r, i) => (r && workingOutByIdx[i] ? { ...r, ...workingOutByIdx[i] } : r))}
            startIdx={0}
            isMobile={isMobile}
            isTabletLayout={isTabletCanvasLayout}
            onClose={() => setSelectedChallenge(null)}
          />
        ) : selectedChallenge ? (
          // Snapshot is still loading — render the previous lightweight modal
          // so the click feedback isn't lost. Once questions stream in the
          // ChallengeReviewView above takes over.
          renderDetailModal()
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {workingOutPreview && renderWorkingOutPreview()}
      </AnimatePresence>
      <ReportModal
        isOpen={isReporting}
        onClose={closeReportModal}
        reportMessage={reportMessage}
        onChange={(e) => setReportMessage(e.target.value)}
        onSubmit={handleReportSubmit}
        isSubmitting={isSubmittingReport}
      />
    </div>
  );
};

export default DailyChallenge;
