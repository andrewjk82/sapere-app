import Face from './hero/Face';
import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Users, Clock, CheckCircle2, GraduationCap, X, Calendar, Star, Bell, ChevronRight, PlayCircle, Target, AlertTriangle, TrendingUp, ArrowRight, PenLine, Zap, Calculator, Award, MessageCircle, Video } from 'lucide-react';
import { meetLinkOf } from '../utils/meetLink';
import StatCard from './StatCard';
import StudentRow from './StudentRow';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAdminFeed } from '../context/AdminFeedContext';
import { useProfile } from '../context/ProfileContext';
import { db } from '../firebase/config';
import { subscribeStudentSessions } from '../services/studentSessionsService';
import { hasRecentPractice, recentPracticeDay } from '../utils/recentPractice';
import { doc, onSnapshot, updateDoc, deleteDoc, getDoc, getDocs, increment, serverTimestamp, collection, addDoc, query, where, or, orderBy, limit } from 'firebase/firestore';
import { useWithMedia } from '../utils/submissionMedia';
import { gradeSubmission } from '../services/gradingService';
import { localCache } from '../services/localCacheService';

import AnnotationModal from './AnnotationModal';
import AdminDashboard from './AdminDashboard';
import ScheduleLessonModal from './ScheduleLessonModal';
import { TIME_OPTIONS } from '../constants/timeOptions';
import { CURRICULUM_DATA } from '../constants/curriculumData';
import { normalizeSubjectLabel } from '../utils/subjectLabels';
import { upcomingExams, formatExamDate, formatExamTime } from '../utils/examCountdown';
import { keyDatesFor } from '../utils/nswKeyDates';
import TestScoresChart from './TestScoresChart';
import { formatDay } from '../utils/examDates';
import { seedLeaderboardFromExistingData } from '../services/leaderboardService';
import JourneyMapSnapshot from './JourneyMapSnapshot';
import MedalShelf from './MedalShelf';
import OnlineStudySessionCard from './OnlineStudySessionCard';
import { getHomeworkItems, getHomeworkHistory, curriculumDocIdsForProfile } from '../utils/homework';
import { loadHomeworkLocal } from '../utils/homeworkLocalStore';
import { wrongQuestions, redoStoreUid, redoRemaining, OPEN_REDO_FLAG } from '../utils/homeworkRedo';
import { findTopicAfter } from '../utils/lessonTopics';
import { loadTopicWriting, mergeNoteDates, pickLastLessonTopics } from '../utils/lessonWriting';
import { listTopicNoteDates } from '../utils/curriculumLocalNotes';
import { requestContinueStudy, requestOpenTopic, loadLastStudy, continueCaption, openedSinceLesson } from '../utils/lastStudy';
import { OPEN_DAILY_SET_KEY, dailySetDoneToday, dailySetFor, dailySetExamsFor } from '../utils/examHub';
import { requestPlanStart } from '../utils/planStart';
import DailyBingoCard from './DailyBingoCard';
import TodayChecklist from './TodayChecklist';

// 카드에 마우스를 올리면 살짝 떠오르는 hover 효과 (Journey Map 카드와 동일한 느낌).
const liftHover = {
  onMouseEnter: (e) => { e.currentTarget.style.transform = 'translateY(-3px)'; },
  onMouseLeave: (e) => { e.currentTarget.style.transform = ''; },
};

// Mon→Sun of the current week: [{ day, dateStr, isToday }].
const buildPracticeWeekDays = (now = new Date()) => {
  const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dow = now.getDay(); // 0 = Sun
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const todayStr = now.toLocaleDateString('en-CA');
  return DAY_LABELS.map((day, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() + mondayOffset + i);
    const dateStr = d.toLocaleDateString('en-CA');
    return { day, dateStr, isToday: dateStr === todayStr };
  });
};

const Dashboard = ({ students, onAddStudent, onRefreshStudents, onSelectStudent, setActiveTab, onShowLeaderboard, onOpenJourneyMap }) => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { profile } = useProfile();
  const [studyRoomOn, setStudyRoomOn] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [studentSessions, setStudentSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [selectedViewSession, setSelectedViewSession] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  // Mon→Sun daily practice results for the dashboard bar chart.
  // [{ day, dateStr, score, total, completed, isToday }]
  const [legacyWeekPractice, setWeekPractice] = useState([]);
  // Students whose users/{uid} already carries the recentPractice summary get the chart from the live profile —
  // zero reads. Everyone else (until their first quiz after this shipped) keeps the 7 point reads below.
  const summaryWeekPractice = useMemo(() => {
    if (isAdmin || !hasRecentPractice(profile)) return null;
    return buildPracticeWeekDays().map((w) => {
      const e = recentPracticeDay(profile, 'daily', w.dateStr);
      return e
        ? { ...w, score: Number(e.score) || 0, total: Number(e.total) || 0, completed: e.completed === true }
        : { ...w, score: 0, total: 0, completed: false };
    });
  }, [isAdmin, profile]);
  const weekPractice = summaryWeekPractice || legacyWeekPractice;
  // Bumped when Daily Practice finishes so we re-fetch even within the same day.
  const [weekPracticeEpoch, setWeekPracticeEpoch] = useState(0);
  const { pendingGrading: feedPendingGrading } = useAdminFeed();
  const pendingGrading = useMemo(() => feedPendingGrading.slice(0, 5), [feedPendingGrading]);
  const [selectedGradingItemNoMedia, setSelectedGradingItem] = useState(null);
  const selectedGradingItem = useWithMedia('grading_queue', selectedGradingItemNoMedia);
  const [gradeComment, setGradeComment] = useState('');
  const [annotatingItem, setAnnotatingItem] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const [isSeedingLeaderboard, setIsSeedingLeaderboard] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Live-refresh: when Daily Practice finishes, patch today's bar immediately
  // and bump epoch so we re-read from Firestore (truth) in the background.
  useEffect(() => {
    if (!user?.uid || isAdmin) return undefined;
    const onPracticeDone = (event) => {
      const detail = event?.detail || {};
      if (detail.uid && detail.uid !== user.uid) return;
      if (detail.date) {
        setWeekPractice((prev) => prev.map((d) => (
          d.dateStr === detail.date
            ? {
                ...d,
                score: Number(detail.score) || 0,
                total: Number(detail.total) || 0,
                completed: detail.completed !== false,
              }
            : d
        )));
      }
      setWeekPracticeEpoch((n) => n + 1);
    };
    window.addEventListener('sapere:daily-practice-completed', onPracticeDone);
    return () => window.removeEventListener('sapere:daily-practice-completed', onPracticeDone);
  }, [user?.uid, isAdmin]);

  // This week's Daily Practice scores (Mon→Sun) for the bar chart card.
  // 7 point-reads by doc id — no collection scan.
  // Cached for the calendar day, but invalidated when practice finishes
  // (see finishQuiz + weekPracticeEpoch).
  const useWeekSummary = Boolean(summaryWeekPractice);
  useEffect(() => {
    if (!user?.uid || isAdmin || useWeekSummary) return undefined;

    const now = new Date();
    const weekDays = buildPracticeWeekDays(now);
    const weekStart = weekDays[0].dateStr;
    const today = now.toLocaleDateString('en-CA');
    const cacheKey = `dashboard-week-practice-v1-${user.uid}`;
    // After a forced refresh (epoch > 0), skip cache so the new score shows up.
    const allowCache = weekPracticeEpoch === 0;
    const cached = allowCache ? localCache.get(cacheKey) : null;
    if (cached?.date === today && cached.weekStart === weekStart && Array.isArray(cached.days)) {
      setWeekPractice(cached.days);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const snaps = await Promise.all(
          weekDays.map(({ dateStr }) => getDoc(doc(db, 'users', user.uid, 'daily_stats', dateStr))),
        );
        if (cancelled) return;
        const days = weekDays.map((w, i) => {
          const snap = snaps[i];
          if (!snap.exists()) {
            return { ...w, score: 0, total: 0, completed: false };
          }
          const data = snap.data();
          return {
            ...w,
            score: Number(data.score) || 0,
            total: Number(data.total) || 0,
            completed: data.completed === true,
          };
        });
        setWeekPractice(days);
        localCache.set(cacheKey, { date: today, weekStart, days });
      } catch (e) {
        console.warn('week practice fetch failed:', e?.code || e);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.uid, isAdmin, weekPracticeEpoch, useWeekSummary]);

  // ── Fetch Last Sync Info ──
  useEffect(() => {
    if (!isAdmin) return;
    const q = query(
      collection(db, 'system_logs'),
      where('type', '==', 'cron_execution'),
      orderBy('timestamp', 'desc'),
      limit(1)
    );
    return onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setLastSync(snap.docs[0].data());
      }
    });
  }, [isAdmin]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/cron-unified?force=true');
      const data = await res.json();
      if (data.success) {
        showToast(`Sync successful! ${data.logs.filter(l => l.includes('sent')).length} reminders sent.`, 'success');
      } else {
        showToast('Sync failed: ' + data.error, 'error');
      }
    } catch (e) {
      showToast('Sync failed: ' + e.message, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshStudents();
      showToast('Student list updated!', 'success');
    } catch (err) {
      showToast('Failed to refresh students.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // ── Handle Resize ──
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!user?.uid || isAdmin) return undefined;
    // Shared, date-windowed listener (services/studentSessionsService) — not the whole lesson history.
    return subscribeStudentSessions(user.uid, (docs) => {
      setStudentSessions(docs);
      setSessionsLoading(false);
    }, (error) => {
      console.warn("Dashboard session fetch error:", error?.message || error);
      setSessionsLoading(false);
    });
  }, [user?.uid, isAdmin]);

  // Small "Continue" chip on the Next Lesson card: straight back to what was last studied (this browser only).
  const goContinueStudying = (e) => {
    e.stopPropagation();
    requestContinueStudy();
    setActiveTab?.('Curriculum');
  };

  const lessons = useMemo(() => {
    const getTime = (s) => {
      try {
        if (!s.date || !s.startTime) return 0;
        const timeMatch = s.startTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (!timeMatch) return new Date(s.date).getTime();
        let [_, hours, minutes, period] = timeMatch;
        hours = parseInt(hours, 10);
        minutes = parseInt(minutes, 10);
        period = period.toUpperCase();
        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;
        const [y, m, d] = s.date.split('-').map(Number);
        return new Date(y, m - 1, d, hours, minutes).getTime();
      } catch (e) { return 0; }
    };
    return studentSessions.map((s) => ({ s, at: getTime(s) })).sort((a, b) => a.at - b.at);
  }, [studentSessions]);
  const nextLesson = useMemo(() => lessons.find((l) => l.at > Date.now())?.s, [lessons]);
  // Join button: only for a lesson the teacher marked online. It stays up for 3 hours after the start time,
  // because by then `nextLesson` has already moved on to the following lesson.
  const joinLink = (() => {
    const now = Date.now();
    const live = lessons.find((l) => l.s.online === true && l.s.attendance !== 'cancelled' && l.at <= now && now - l.at < 3 * 60 * 60 * 1000);
    const lesson = live?.s || (nextLesson?.online === true && nextLesson.attendance !== 'cancelled' ? nextLesson : null);
    return meetLinkOf(lesson?.meetLink);
  })();

  // Consecutive Daily Practice streak ending today (or yesterday if today
  // is still open). Computed from the Mon→Sun week bars we already load.
  const practiceStreak = useMemo(() => {
    if (!weekPractice.length) return 0;
    const todayIdx = weekPractice.findIndex((d) => d.isToday);
    if (todayIdx < 0) return 0;
    const isDone = (d) => d?.completed === true && Number(d.total) > 0;
    let i = todayIdx;
    // If today isn't finished yet, streak is unbroken days through yesterday.
    if (!isDone(weekPractice[i])) i = todayIdx - 1;
    let streak = 0;
    for (; i >= 0; i -= 1) {
      if (!isDone(weekPractice[i])) break;
      streak += 1;
    }
    return streak;
  }, [weekPractice]);

  // profile comes from the shared ProfileContext — no per-component listener.

  // firstName may hold a full name ("Anna de Xavier") — greet with the given name only
  const userName = profile?.firstName?.trim().split(/\s+/)[0] || user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Andrew';

  const handleGrade = async (status) => {
    if (!selectedGradingItem) return;
    try {
      const approved = status === 'correct';
      const feedback = gradeComment.trim() || selectedGradingItem.aiAssessment?.feedback || null;
      const annotation = selectedGradingItem.teacherAnnotation || null;
      const { xpAwarded } = await gradeSubmission(selectedGradingItem, approved, feedback, annotation);
      if (approved) {
        showToast(`Graded as Correct. Student received ${xpAwarded} XP!`, 'success');
      } else {
        showToast('Graded as Incorrect.', 'info');
      }
      setSelectedGradingItem(null);
      setGradeComment('');
      setAnnotatingItem(null);
    } catch (err) {
      console.error('Error grading submission:', err);
      showToast(`Failed to update grade: ${err.message || 'connection error'}`, 'error');
    }
  };

  // Next term exam (D-Day) — only for students whose teacher enabled Exam Prep
  // and set at least one term exam date. Shared by Today's plan + Upcoming exams.
  const nextTermExam = useMemo(() => {
    if (profile?.examPrepEnabled !== true) return null;
    const assignedCourses = Array.isArray(profile?.assignedCourse) ? profile.assignedCourse : [profile?.assignedCourse || 'Advanced'];
    const isExtension = assignedCourses.some(c => c === 'Extension 1' || c === 'Extension 2');
    const examEntries = [1, 2, 3, 4].flatMap(t => {
      const entries = [{ term: t, label: `Term ${t}`, date: profile?.[`term${t}ExamDate`] }];
      if (isExtension) entries.push({ term: t, label: `Ext1 Term ${t}`, date: profile?.[`ext1term${t}ExamDate`] });
      return entries;
    });
    return examEntries
      .filter(t => t.date)
      .map(t => ({ ...t, dday: Math.ceil((new Date(t.date) - new Date(new Date().toDateString())) / 86400000) }))
      .filter(t => t.dday >= 0)
      .sort((a, b) => a.dday - b.dday)[0] || null;
  }, [profile]);

  // Today's Daily Calculation result — one point-read. Cached for the day only
  // once completed (an open calc can still finish while the app is open).
  const calcEnabled = !isAdmin && profile?.calculationEnabled !== false;
  const calcCacheKey = `dashboard-calc-today-v1-${user?.uid}`;
  const [legacyCalcToday, setCalcToday] = useState(() => {
    const cached = localCache.get(calcCacheKey);
    return cached?.date === new Date().toLocaleDateString('en-CA') && cached.completed ? cached : null;
  });
  // From the live profile's recentPractice summary when present — no read at all.
  const summaryCalcToday = useMemo(() => {
    if (!calcEnabled || !hasRecentPractice(profile)) return null;
    const today = new Date().toLocaleDateString('en-CA');
    const e = recentPracticeDay(profile, 'calc', today);
    return { date: today, completed: e?.completed === true, score: Number(e?.score) || 0, total: Number(e?.total) || 0 };
  }, [calcEnabled, profile]);
  const calcToday = summaryCalcToday || legacyCalcToday;
  const useCalcSummary = Boolean(summaryCalcToday);
  useEffect(() => {
    if (!user?.uid || !calcEnabled || useCalcSummary) return undefined;
    const today = new Date().toLocaleDateString('en-CA');
    if (calcToday?.date === today && calcToday.completed) return undefined;
    let cancelled = false;
    getDoc(doc(db, 'users', user.uid, 'calc_stats', today)).then((snap) => {
      if (cancelled) return;
      const data = snap.exists() ? snap.data() : {};
      const next = { date: today, completed: data.completed === true, score: Number(data.score) || 0, total: Number(data.total) || 0 };
      setCalcToday(next);
      if (next.completed) localCache.set(calcCacheKey, next);
    }).catch((err) => console.warn('calc today fetch failed:', err?.code || err));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- calcToday is only the cache short-circuit
  }, [user?.uid, calcEnabled, useCalcSummary]);

  // A finished OC / Selective / Scholarship daily set ticks its row (the set's history is on this device).
  const [specialTick, setSpecialTick] = useState(0);
  useEffect(() => {
    const refresh = () => setSpecialTick((n) => n + 1);
    window.addEventListener('sapere:progress-updated', refresh);
    return () => window.removeEventListener('sapere:progress-updated', refresh);
  }, []);

  // Checked homework with wrong questions the student has not redone yet ("Got it" answers are kept on this device).
  const [redoLeft, setRedoLeft] = useState({ count: 0, sessionId: '' });
  useEffect(() => {
    if (isAdmin || !user?.uid) return undefined;
    let cancelled = false;
    const run = async () => {
      const withWrong = getHomeworkHistory(studentSessions).filter((i) => i.status === 'checked' && i.wrongCount > 0);
      let count = 0; let sessionId = '';
      for (const i of withWrong) {
        try {
          const record = await loadHomeworkLocal(redoStoreUid(user.uid), i.sessionId);
          const n = redoRemaining(wrongQuestions(i.marks, i.topics), record?.redoStatus || {});
          if (n > 0) { count += n; if (!sessionId) sessionId = i.sessionId; }
        } catch { /* unreadable local record: skip this homework */ }
      }
      if (!cancelled) setRedoLeft({ count, sessionId });
    };
    run();
    window.addEventListener('focus', run);
    return () => { cancelled = true; window.removeEventListener('focus', run); };
  }, [isAdmin, user?.uid, studentSessions]);

  // Today's plan rows: Daily Challenge, Daily Calculation, one daily set per OC / Selective / Scholarship the teacher
  // switched on, Homework, Exam Prep.
  // `done: null` = not a once-a-day task (Exam Prep) → not counted in progress.
  const todayPlan = useMemo(() => {
    if (isAdmin) return [];
    const scoreText = (r) => (r?.total > 0 ? `${r.score}/${r.total} correct` : 'Completed');
    const dailyToday = weekPractice.find((d) => d.isToday);
    const dailyDone = dailyToday?.completed === true;
    const rows = [{
      key: 'daily',
      kind: 'must',
      icon: Zap,
      title: 'Daily Challenge',
      sub: dailyDone ? scoreText(dailyToday) : "Today's questions are ready",
      cta: dailyDone ? 'Done' : 'Start',
      done: dailyDone,
      // Not done yet → straight into today's questions; done → the Daily Study page (history, review).
      onClick: () => { if (!dailyDone) requestPlanStart('daily'); setActiveTab?.('Challenge'); },
    }];
    if (calcEnabled) {
      const calcDone = calcToday?.completed === true;
      rows.push({
        key: 'calc',
        kind: 'must',
        icon: Calculator,
        title: 'Daily Calculation',
        sub: calcDone ? scoreText(calcToday) : 'A quick timed calculation round',
        cta: calcDone ? 'Done' : 'Start',
        done: calcDone,
        onClick: () => { if (!calcDone) requestPlanStart('calc'); setActiveTab?.('Challenge'); },
      });
    }
    dailySetExamsFor(profile).forEach((examId) => {
      const setDone = user?.uid ? dailySetDoneToday(user.uid, examId) : false;
      rows.push({
        key: `special-${examId}`,
        // The teacher switched this exam on for the student, so its daily set is one of today's tasks.
        kind: 'must',
        icon: examId === 'sch-acer' ? Award : Target,
        title: `${dailySetFor(examId, profile).label} daily`,
        sub: setDone ? 'Completed today' : "Today's set is ready",
        cta: setDone ? 'Done' : 'Start',
        done: setDone,
        onClick: () => {
          if (!setDone) requestPlanStart(`special:${examId}`);
          try { sessionStorage.setItem(OPEN_DAILY_SET_KEY, examId); } catch { /* storage blocked: the set can be opened from the card */ }
          setActiveTab?.('Challenge');
        },
      });
    });
    const hwItems = getHomeworkItems(studentSessions);
    const pending = hwItems.filter(i => i.status === 'todo');
    if (hwItems.length > 0) rows.push({
      key: 'homework',
      kind: 'must',
      icon: PenLine,
      title: 'Homework',
      sub: pending.length > 0 ? `${pending.length} to do` : 'All handed in',
      cta: pending.length > 0 ? 'Start' : 'Open',
      done: pending.length === 0,
      onClick: () => {
        try { sessionStorage.setItem('sapere:openHomework:v1', '1'); } catch { /* storage blocked */ }
        setActiveTab?.('Challenge');
      },
    });
    if (redoLeft.count > 0) rows.push({
      key: 'homework-redo',
      kind: 'must',
      icon: PenLine,
      title: 'Redo wrong homework',
      sub: `${redoLeft.count} question${redoLeft.count === 1 ? '' : 's'} to redo`,
      cta: 'Redo',
      done: false,
      onClick: () => {
        try { sessionStorage.setItem(OPEN_REDO_FLAG, redoLeft.sessionId); } catch { /* storage blocked */ }
        setActiveTab?.('Challenge');
      },
    });
    if (profile?.examPrepEnabled === true) {
      rows.push({
        key: 'exam-prep',
        kind: 'extra',
        icon: Target,
        title: 'Exam Prep',
        sub: nextTermExam
          ? `${nextTermExam.label} exam · ${nextTermExam.dday === 0 ? 'today' : `D-${nextTermExam.dday}`}`
          : 'Practise exam-style questions',
        cta: 'Practise',
        done: null,
        onClick: () => { requestPlanStart('exam-prep'); setActiveTab?.('ExamPrep'); },
      });
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- specialTick only re-reads the daily sets' local history
  }, [isAdmin, weekPractice, calcEnabled, calcToday, studentSessions, profile, user?.uid, specialTick, nextTermExam, setActiveTab, redoLeft]);

  // Next Lesson card buttons, from what the student wrote on this device: "Last lesson" = the topics
  // they wrote notes on during their most recent lesson day (e.g. 3A + 3B); the earliest one's worksheet
  // opens in Curriculum with those notes. "This lesson" = the topic after them (3C).
  const lessonDates = useMemo(() => {
    const today = new Date().toLocaleDateString('en-CA');
    return studentSessions.filter((s) => s.date && s.date <= today && s.id !== nextLesson?.id).map((s) => s.date);
  }, [studentSessions, nextLesson?.id]);
  const [noteDates, setNoteDates] = useState([]);
  useEffect(() => {
    if (isAdmin || !user?.uid) return undefined;
    let cancelled = false;
    listTopicNoteDates().then((dates) => { if (!cancelled) setNoteDates(dates); });
    return () => { cancelled = true; };
  }, [isAdmin, user?.uid]);
  const lastLesson = useMemo(() => {
    if (isAdmin || !user?.uid) return { topicIds: [], date: '' };
    // The teacher's "Today covered" on the latest past lesson wins; the topics the student happened to write notes on
    // (any year, any day) are only the fallback. Otherwise notes on an older-year topic send "This lesson" backwards.
    const today = new Date().toLocaleDateString('en-CA');
    const covered = studentSessions
      .filter((s) => s.date && s.date <= today && s.id !== nextLesson?.id && Array.isArray(s.learnedTopics) && s.learnedTopics.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    const coveredIds = (covered?.learnedTopics || []).map((t) => t?.id).filter(Boolean);
    if (coveredIds.length) return { topicIds: coveredIds, date: covered.date };
    const picked = pickLastLessonTopics(mergeNoteDates(loadTopicWriting(user.uid), noteDates), lessonDates);
    return picked ? { topicIds: picked.topicIds, date: picked.date } : { topicIds: [], date: '' };
  }, [isAdmin, user?.uid, noteDates, lessonDates, studentSessions, nextLesson?.id]);
  const lastLessonTopicIds = lastLesson.topicIds;
  // A topic the student opened themselves after that lesson day beats "the next topic" (e.g. revision
  // homework recorded 5A–5F while the class is really up to 7G).
  const openedTopic = useMemo(() => {
    const record = isAdmin ? null : loadLastStudy(user?.uid);
    return openedSinceLesson(record, lastLesson.date) ? record : null;
  }, [isAdmin, user?.uid, lastLesson.date]);
  // Captions only — from the curriculum Curriculum already saved on this device (no reads).
  const cachedChapters = useMemo(() => curriculumDocIdsForProfile(profile || {})
    .map((docId) => localCache.get(`curriculum-doc:v1:${docId}`)?.chapters)
    .filter(Array.isArray), [profile]);
  const thisLessonCaption = useMemo(() => {
    if (openedTopic) return continueCaption(openedTopic);
    if (lastLessonTopicIds.length === 0) return '';
    for (const chapters of cachedChapters) {
      const hit = findTopicAfter(chapters, lastLessonTopicIds);
      if (hit) return hit.topic.code || hit.topic.title || '';
    }
    return 'Next topic';
  }, [openedTopic, lastLessonTopicIds, cachedChapters]);
  const openLessonTopic = (mode) => (e) => {
    e.stopPropagation();
    requestOpenTopic(lastLessonTopicIds, mode);
    setActiveTab?.('Curriculum');
  };

  // The whole Next Lesson card opens "this lesson": the topic opened since the last lesson, else the one after the last covered.
  const studentLessonLink = !isAdmin && Boolean(setActiveTab);
  const goThisLesson = (e) => (!openedTopic && lastLessonTopicIds.length ? openLessonTopic('next')(e) : goContinueStudying(e));

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="app-page"
      >
        {!isAdmin && (
          <header style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '12px' : '16px', margin: isMobile ? '0 0 12px' : '0 0 24px' }}>
            <span aria-hidden="true" style={{ width: isMobile ? 46 : 68, height: isMobile ? 46 : 68, overflow: 'hidden', borderRadius: isMobile ? '14px' : '18px', flexShrink: 0, boxShadow: '0 10px 30px rgba(15,23,42,0.15)', display: 'block' }}>
              <Face hero={profile?.avatar} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? '0.65rem' : '0.85rem', fontWeight: 700, letterSpacing: isMobile ? '0.08em' : '0.14em', textTransform: 'uppercase', color: '#475569', whiteSpace: 'nowrap' }}>{getGreeting()}</div>
              <h1 style={{ fontFamily: "'Poppins', sans-serif", fontSize: isMobile ? '1.5rem' : '2.6rem', fontWeight: 900, margin: '2px 0 0', lineHeight: 1.1, color: '#0f172a', letterSpacing: '-0.02em', overflowWrap: 'anywhere' }}>
                {userName}
              </h1>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: isMobile ? 6 : 14, flexDirection: 'row', flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
              <div title="Consecutive days of Daily Practice" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: isMobile ? '6px 10px' : '12px 22px', borderRadius: 999, background: '#fff7ed', border: '2px solid #fdba74' }}>
                <span style={{ fontSize: isMobile ? '1.3rem' : '1.7rem', lineHeight: 1 }} aria-hidden="true">🔥</span>
                <div>
                  <div style={{ fontWeight: 900, fontSize: isMobile ? '0.9rem' : '1.5rem', lineHeight: 1, color: '#c2410c' }}>
                    {isMobile ? practiceStreak : (practiceStreak > 0 ? `${practiceStreak} day${practiceStreak === 1 ? '' : 's'}` : 'Start today')}
                  </div>
                  <div style={{ display: isMobile ? 'none' : 'block', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.1em', color: '#c2410c' }}>STREAK</div>
                </div>
              </div>
              <div title="Total XP" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: isMobile ? '6px 10px' : '12px 22px', borderRadius: 999, background: '#fffbeb', border: '2px solid #fcd34d' }}>
                <span style={{ fontSize: isMobile ? '1.3rem' : '1.7rem', lineHeight: 1 }} aria-hidden="true">⭐</span>
                <div>
                  <div style={{ fontWeight: 900, fontSize: isMobile ? '0.9rem' : '1.5rem', lineHeight: 1, color: '#92400e' }}>{(Number(profile?.totalXP) || 0).toLocaleString()}</div>
                  <div style={{ display: isMobile ? 'none' : 'block', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.1em', color: '#92400e' }}>XP</div>
                </div>
              </div>
            </div>
          </header>
        )}
        {!isAdmin && (
          <div className="student-hero-container dash-split has-todo" style={{ display: 'grid', gap: isMobile ? '16px' : '24px', padding: isMobile ? '0 0 16px 0' : '0 0 24px 0', alignItems: 'start' }}>
            {/* Must-do checklist on the left, Bingo in the centre, everything else on the right (one screen). */}
            <TodayChecklist uid={user?.uid} planItems={todayPlan} />
            <div className="dash-split__main">
              <DailyBingoCard uid={user?.uid} profile={profile} planItems={todayPlan} studyRoomOn={studyRoomOn} setActiveTab={setActiveTab} showToast={showToast} compact={isMobile} />
            </div>
            <div className="dash-split__side" style={{ display: 'grid', gap: isMobile ? '16px' : '18px', alignItems: 'start', padding: 0 }}>
              <div id="sapere-study-room" className="dash-split__room">
                <OnlineStudySessionCard onConfig={(c) => setStudyRoomOn(Boolean(c?.enabled && c?.zoomLink))} />
              </div>
              {/* Journey Map snapshot */}
              <JourneyMapSnapshot
                profile={profile}
                onClick={onOpenJourneyMap}
              />
              {/* Daily Calculation 메달 진열장 (Auto Mode) */}
              {profile?.calcAutoMode === true && <MedalShelf uid={user?.uid} />}
              {/* Journey Map / Next Lesson / Daily Practice share SIDE_CARD_H (156px) */}
              <div
                // With a Join button inside, the card must not move on hover/press: taps on the link were lost.
                data-press={joinLink ? undefined : true}
                {...(joinLink ? {} : liftHover)}
                onClick={studentLessonLink ? goThisLesson : () => nextLesson && setSelectedViewSession(nextLesson)}
                role={studentLessonLink && !joinLink ? 'button' : undefined}
                tabIndex={studentLessonLink ? 0 : undefined}
                aria-label={studentLessonLink ? (thisLessonCaption ? `This lesson: ${thisLessonCaption}` : 'Open curriculum') : undefined}
                onKeyDown={studentLessonLink ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goThisLesson(e); } } : undefined}
                style={{
                  flex: '0 0 auto',
                  height: joinLink ? 'auto' : 156,
                  minHeight: 156,
                  maxHeight: joinLink ? 'none' : 156,
                  boxSizing: 'border-box',
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  borderRadius: '28px',
                  padding: '16px 24px',
                  color: 'white',
                  boxShadow: '0 15px 35px rgba(99,102,241,0.25)',
                  position: 'relative',
                  overflow: 'hidden',
                  cursor: nextLesson || studentLessonLink ? 'pointer' : 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ position: 'absolute', top: '-15px', right: '-15px', opacity: 0.12 }}><Calendar size={120} /></div>
                <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.7)', marginBottom: '4px' }}>Next Lesson</label>
                {nextLesson ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <h4 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900, color: 'white' }}>{normalizeSubjectLabel(nextLesson.subject)}</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}><Clock size={16} />{nextLesson.date} @ {nextLesson.startTime}</div>
                  </div>
                ) : <p style={{ margin: 0, fontWeight: 700, fontSize: '1.1rem' }}>No upcoming lessons.</p>}
                {joinLink && (
                  <a
                    href={joinLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    style={{ position: 'relative', zIndex: 1, marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 16, background: '#059669', color: 'white', fontSize: '1rem', fontWeight: 900, textDecoration: 'none' }}
                  >
                    <Video size={18} /> Join lesson
                  </a>
                )}
              </div>
              {/* Daily Practice week bar chart */}
              <div
                data-press
                {...liftHover}
                onClick={() => setActiveTab?.('Challenge')}
                style={{
                  flex: '0 0 auto',
                  height: 156,
                  minHeight: 156,
                  maxHeight: 156,
                  boxSizing: 'border-box',
                  background: 'white',
                  borderRadius: '28px',
                  padding: '12px 18px 10px',
                  boxShadow: '0 15px 35px rgba(0,0,0,0.06)',
                  border: '1px solid #f1f5f9',
                  position: 'relative',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
                  <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#94a3b8', margin: 0 }}>
                    Daily Practice
                  </label>
                </div>

                <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '5px', minHeight: 0, paddingTop: '2px' }}>
                  {(weekPractice.length > 0 ? weekPractice : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({ day, score: 0, total: 0, completed: false, isToday: false }))).map((d) => {
                    const pct = d.completed && d.total > 0 ? Math.max(10, Math.round((d.score / d.total) * 100)) : 0;
                    const barH = d.completed && d.total > 0 ? `${pct}%` : '5px';
                    const good = d.completed && d.total > 0 && (d.score / d.total) >= 0.7;
                    const mid = d.completed && d.total > 0 && (d.score / d.total) >= 0.4;
                    const barBg = !d.completed
                      ? (d.isToday ? '#e0e7ff' : '#f1f5f9')
                      : good
                        ? 'linear-gradient(180deg, #818cf8, #6366f1)'
                        : mid
                          ? 'linear-gradient(180deg, #a5b4fc, #818cf8)'
                          : 'linear-gradient(180deg, #c7d2fe, #a5b4fc)';
                    return (
                      <div
                        key={d.day}
                        title={d.completed && d.total > 0 ? `${d.day}: ${d.score}/${d.total}` : `${d.day}: not done`}
                        style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: 0, height: '100%' }}
                      >
                        <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', minHeight: 0 }}>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: '26px',
                              height: barH,
                              minHeight: d.completed ? '8px' : '5px',
                              borderRadius: '7px 7px 5px 5px',
                              background: barBg,
                              boxShadow: d.completed ? '0 4px 10px rgba(99,102,241,0.22)' : 'none',
                              transition: 'height 0.35s ease',
                              border: d.isToday && !d.completed ? '1.5px dashed #a5b4fc' : 'none',
                            }}
                          />
                        </div>
                        <span style={{
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          color: d.isToday ? '#6366f1' : '#94a3b8',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}>
                          {d.day}
                        </span>
                        <span style={{
                          fontSize: '0.58rem',
                          fontWeight: 800,
                          color: d.completed ? '#475569' : '#cbd5e1',
                          lineHeight: 1,
                          fontVariantNumeric: 'tabular-nums',
                        }}>
                          {d.completed && d.total > 0 ? `${d.score}/${d.total}` : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Teacher Feedback: only when there is something unread; same size as the cards above. */}
              {Number(profile?.unreadFeedbackCount) > 0 && (
                <button type="button" onClick={() => setActiveTab?.('Feedback')} style={{ flex: '0 0 auto', width: '100%', height: 156, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', padding: '16px 24px', borderRadius: '28px', cursor: 'pointer', textAlign: 'left', background: 'linear-gradient(135deg, #0ea5e9, #6366f1)', border: 'none', color: '#fff', boxShadow: '0 15px 35px rgba(14,165,233,0.25)', position: 'relative', overflow: 'hidden' }}>
                  <span style={{ position: 'absolute', top: '-15px', right: '-15px', opacity: 0.15, display: 'block' }}><MessageCircle size={120} /></span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.75)', marginBottom: '4px' }}>Teacher Feedback</span>
                  <span style={{ position: 'relative', fontSize: '1.1rem', fontWeight: 800, lineHeight: 1.4 }}>
                    {Number(profile.unreadFeedbackCount)} new comment{Number(profile.unreadFeedbackCount) > 1 ? 's' : ''} from your teacher
                  </span>
                  <ArrowRight size={18} style={{ marginTop: 8 }} />
                </button>
              )}
            </div>
          </div>
        )}


        {!isAdmin && (() => {
          // Collect every upcoming exam (term D-Day + per-subject study exams)
          // into one list of compact rows inside a single card, instead of a
          // separate full-width banner per exam.
          const items = [];

          if (nextTermExam) {
            const urgent = nextTermExam.dday <= 7;
            items.push({
              key: 'term-exam',
              icon: urgent ? '🔥' : '📅',
              color: urgent ? '#ef4444' : '#6366f1',
              title: `${nextTermExam.label} Exam`,
              subtitle: 'Tap to practise',
              dday: nextTermExam.dday,
              onClick: () => setActiveTab('ExamPrep'),
            });
          }

          upcomingExams(profile?.studySubjectExamDates).forEach((next) => {
            const urgent = next.dday <= 7;
            const c = profile?.studySubjectColors?.[next.subject] || (urgent ? '#f59e0b' : '#6366f1');
            items.push({
              key: `subject-${next.subject}`,
              icon: urgent ? '🔥' : '📝',
              color: c,
              title: `${normalizeSubjectLabel(next.subject)} Exam`,
              subtitle: `${formatExamDate(next.entry)}${next.entry.time ? ` · ${formatExamTime(next.entry)}` : ''}`,
              dday: next.dday,
              onClick: () => setActiveTab('StudyTimer'),
            });
          });

          // NSW test dates for this year level: the next three within 90 days.
          (profile ? keyDatesFor(profile) : []).filter((e) => e.daysLeft >= 0 && e.daysLeft <= 90).slice(0, 3).forEach((e) => {
            items.push({
              key: e.key,
              color: '#0ea5e9',
              title: e.title,
              subtitle: e.end === e.start ? formatDay(e.start) : `${formatDay(e.start, { day: 'numeric', month: 'short' })} – ${formatDay(e.end)}`,
              todayText: 'Today',
              dday: e.daysLeft,
              onClick: () => setActiveTab('Schedule'),
            });
          });

          if (items.length === 0) return null;
          items.sort((a, b) => a.dday - b.dday);

          return (
            <div style={{
              width: '100%', margin: isMobile ? '0 0 16px' : '0 0 24px', maxWidth: '100%',
              borderRadius: '28px', background: '#fff', border: '1px solid rgba(15,23,42,0.06)',
              boxShadow: '0 10px 30px rgba(15,23,42,0.06)', overflow: 'hidden',
            }}>
              <div style={{ padding: '16px 20px 6px', fontSize: '0.68rem', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94a3b8' }}>
                Upcoming exams &amp; dates
              </div>
              {items.map((item, i) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '14px', width: '100%',
                    padding: '12px 20px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left',
                    borderTop: i === 0 ? 'none' : '1px solid rgba(15,23,42,0.06)',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(15,23,42,0.03)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: `linear-gradient(135deg, ${item.color}, ${item.color}cc)`, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>{item.title}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
                      {item.dday === 0 ? (item.todayText || 'Exam is today! Good luck! 🎉') : item.subtitle}
                    </div>
                  </div>
                  <div style={{ fontSize: '1.425rem', fontWeight: 900, color: item.color, flexShrink: 0 }}>
                    {item.dday === 0 ? 'D-Day' : `D-${item.dday}`}
                  </div>
                  <ArrowRight size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          );
        })()}

        {!isAdmin && <TestScoresChart scores={profile?.testScores} />}

        {isAdmin && (
          <AdminDashboard
            students={students}
            pendingGrading={pendingGrading}
            lastSync={lastSync}
            isSyncing={isSyncing}
            userName={userName}
            onSelectStudent={onSelectStudent}
            onOpenGradingItem={(item) => setSelectedGradingItem(item)}
            onReviewAll={() => setActiveTab('Reports')}
            onSendReminders={handleManualSync}
            setActiveTab={setActiveTab}
          />
        )}
      </motion.div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedViewSession && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedViewSession(null)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} style={{ position: 'relative', width: '100%', maxWidth: '440px', backgroundColor: '#fff', borderRadius: '32px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.15)' }}>
              <div style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', padding: '32px', color: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div><h3 style={{ margin: '8px 0 0', fontSize: '1.8rem', fontWeight: 900, color: 'white' }}>{normalizeSubjectLabel(selectedViewSession.subject)}</h3></div>
                  <button onClick={() => setSelectedViewSession(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}><X size={20} /></button>
                </div>
              </div>
              <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{ display: 'flex', gap: '24px' }}>
                  <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px' }}>Date</label><div style={{ fontWeight: 700, color: '#1e1b4b', display: 'flex', alignItems: 'center', gap: '6px' }}><Calendar size={16} />{selectedViewSession.date}</div></div>
                  <div style={{ flex: 1 }}><label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px' }}>Time</label><div style={{ fontWeight: 700, color: '#1e1b4b', display: 'flex', alignItems: 'center', gap: '6px' }}><Clock size={16} />{selectedViewSession.startTime}</div></div>
                </div>
                {Array.isArray(selectedViewSession.learnedTopics) && selectedViewSession.learnedTopics.length > 0 && (
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Topics Covered</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedViewSession.learnedTopics.map((t, i) => {
                        const text = typeof t === 'string' ? t : (t.label || t.title || t.topicTitle || '');
                        if (!text) return null;
                        return (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f0fdf4', border: '1px solid #dcfce7', borderRadius: '12px', padding: '10px 14px' }}>
                            <CheckCircle2 size={18} style={{ color: '#16a34a', flexShrink: 0 }} />
                            <span style={{ fontWeight: 700, color: '#1e1b4b', fontSize: '0.92rem', lineHeight: 1.4 }}>{text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Lesson Notes</label>
                  <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '16px', fontSize: '0.95rem', color: '#475569', lineHeight: 1.6, fontWeight: 500, border: '1px solid #f1f5f9' }}>
                    {selectedViewSession.notes || 'No notes provided for this session.'}
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '10px' }}>Homework</label>
                  <div style={{ background: '#f0f9ff', padding: '16px', borderRadius: '16px', fontSize: '0.95rem', color: '#0369a1', lineHeight: 1.6, fontWeight: 600, border: '1px solid #e0f2fe' }}>
                    {selectedViewSession.homework || 'No homework assigned.'}
                  </div>
                </div>
                <button onClick={() => setSelectedViewSession(null)} style={{ width: '100%', backgroundColor: '#1e1b4b', color: '#fff', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: 'pointer', marginTop: '8px' }}>Close Details</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Grading Modal */}
      <AnimatePresence>
        {selectedGradingItem && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setSelectedGradingItem(null); setGradeComment(""); }} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)' }} />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} style={{ position: 'relative', width: '100%', maxWidth: '620px', backgroundColor: '#fff', borderRadius: '32px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ background: 'linear-gradient(135deg, #1e1b4b, #312e81)', padding: '24px 32px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div><h3 style={{ margin: '4px 0 2px', color: 'white', fontWeight: 900 }}>{selectedGradingItem.userName}</h3></div>
                <button onClick={() => { setSelectedGradingItem(null); setGradeComment(""); }} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}><X size={20} /></button>
              </div>
              <div style={{ padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: '16px', border: '1px solid #e2e8f0' }}><p style={{ margin: 0, fontWeight: 700, color: '#1e1b4b' }}>{selectedGradingItem.questionText}</p></div>

                {/* Student's submitted answer */}
                {(() => {
                  const imgs = (selectedGradingItem.answerImages || []).filter(u => u && u.length > 100);
                  const single = selectedGradingItem.answerImage && selectedGradingItem.answerImage.length > 100 ? [selectedGradingItem.answerImage] : [];
                  const allImgs = imgs.length ? imgs : single;
                  const text = selectedGradingItem.answerText;
                  if (!allImgs.length && !text) return (
                    <div style={{ padding: '12px 16px', borderRadius: '14px', background: '#fff7ed', border: '1px solid #fed7aa', color: '#c2410c', fontSize: '0.85rem', fontWeight: 700 }}>No answer submitted (blank).</div>
                  );
                  return (
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Student's Answer</div>
                      {text && <div style={{ padding: '12px 16px', borderRadius: '12px', background: '#eef2ff', color: '#1e1b4b', fontWeight: 700, marginBottom: allImgs.length ? '10px' : 0 }}>{text}</div>}
                      {allImgs.map((src, i) => (
                        <img key={i} src={src} alt={`Answer ${i + 1}`} style={{ width: '100%', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '8px', objectFit: 'contain', maxHeight: '360px' }} />
                      ))}
                    </div>
                  );
                })()}

                {selectedGradingItem.correctAnswer && (
                  <div style={{ padding: '12px 16px', borderRadius: '12px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#15803d' }}>EXPECTED: </span>
                    <span style={{ color: '#166534', fontWeight: 700 }}>{selectedGradingItem.correctAnswer}</span>
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 900, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>💬 Comment to student</label>
                  <textarea
                    value={gradeComment}
                    onChange={(e) => setGradeComment(e.target.value)}
                    placeholder="Write a message the student will see in their Feedback page…"
                    rows={3}
                    style={{ width: '100%', padding: '12px 14px', borderRadius: '14px', border: '1.5px solid #e2e8f0', fontSize: '0.9rem', fontWeight: 500, color: '#1e293b', outline: 'none', resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                </div>
                {selectedGradingItem.teacherAnnotation && (
                  <div style={{ padding: '12px', borderRadius: '14px', background: '#f0f9ff', border: '1px solid #bae6fd' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 900, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>✏️ Your Markup</div>
                    <img src={selectedGradingItem.teacherAnnotation} alt="Markup" style={{ width: '100%', borderRadius: '10px', objectFit: 'contain', maxHeight: '300px' }} />
                  </div>
                )}
                <button onClick={() => setAnnotatingItem(selectedGradingItem)} style={{ padding: '14px', borderRadius: '14px', background: '#fff', border: '2px solid #e0e7ff', color: '#6366f1', fontWeight: 800, cursor: 'pointer' }}>
                  ✏️ {selectedGradingItem.teacherAnnotation ? 'Re-mark' : 'Mark Up'}
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <button onClick={() => handleGrade('incorrect')} style={{ padding: '18px', borderRadius: '16px', background: '#fef2f2', border: '2px solid #fee2e2', color: '#ef4444', fontWeight: 800 }}>Incorrect</button>
                  <button onClick={() => handleGrade('correct')} style={{ padding: '18px', borderRadius: '16px', background: '#f0fdf4', border: '2px solid #dcfce7', color: '#10b981', fontWeight: 800 }}>Correct</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {annotatingItem && (
        <AnnotationModal
          item={annotatingItem}
          onCancel={() => setAnnotatingItem(null)}
          onSave={(dataUrl) => {
            setSelectedGradingItem(prev => prev ? { ...prev, teacherAnnotation: dataUrl } : prev);
            setAnnotatingItem(null);
          }}
        />
      )}


      {showScheduleModal && <ScheduleLessonModal isOpen={showScheduleModal} onClose={() => setShowScheduleModal(false)} students={students} />}
    </>
  );
};

export default Dashboard;
