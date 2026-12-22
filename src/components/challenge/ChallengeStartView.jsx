import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  Target,
  TrendingUp,
  Zap,
  ArrowRight,
  BookLock,
  MessageCircle,
  GraduationCap,
  Play,
  HelpCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { getLesson } from '../../lessons/registry';
import LessonPlayer from '../lessons/LessonPlayer';
import { nextReviewPhrase } from '../../utils/secretNote';
import HomeworkCard from '../homework/HomeworkCard';
import SpecialDailyCards from '../SpecialDailyCards';
import WeakChapterCard from '../WeakChapterCard';
import { KIND } from './sessionKinds';
import HubItem from './HubItem';
import { StudyHubContext } from './studyHubContext';
import './study-hub.css';
import { getHomeworkItems } from '../../utils/homework';
import { useProfile } from '../../context/ProfileContext';
import { subscribeStudentSessions } from '../../services/studentSessionsService';

// ── Secret Notebook footer strip ───────────────────────────────────────────
const SecretNoteStrip = ({ kind, note, onOpen }) => {
  const total = note?.total || 0;
  const due = note?.due || 0;
  // Three distinct states so students are never told "9 saved" and left to
  // assume 9 are waiting to be done:
  //   • due > 0        → there IS something to review now
  //   • due 0, total>0 → caught up; the saved cards are scheduled for later
  //   • total 0        → nothing saved
  const sub = total === 0
    ? 'no notes yet'
    : due > 0
    ? (total > due
      ? `${due} ready now · ${total} saved`
      : `${due} question${due === 1 ? '' : 's'} ready to review`)
    : `All caught up — ${total} come${total === 1 ? 's' : ''} back ${nextReviewPhrase(note?.nextDueAt)}`;
  return (
    <button type="button" className={`cs__note-strip cs__note-strip--${kind}`} onClick={() => onOpen?.(kind)}>
      <BookLock size={15} aria-hidden="true" />
      <span className="cs__note-main">
        <strong>Secret Note</strong>
        <span className="cs__note-sub">{sub}</span>
      </span>
    </button>
  );
};

// ── Study guide modal: step-by-step "how do I use this page" walkthrough ────
// The rail is a loop, not a checklist — the whole point of this screen is
// that step 5 hands back to step 1 the next day. Colour groups the two
// "do it → review it" pairs (violet for practice, amber for calculation) so
// the grouping itself carries meaning, not just the sequence number.
const PRACTICE_COLOR = KIND.daily.ring; // '#7c3aed'
const CALC_COLOR = KIND.calc.ring;      // '#d97706'
const LOOP_COLOR = '#10b981';           // matches the "done/mastered" green used elsewhere

const buildStudySteps = (calculationEnabled) => {
  const steps = [
    {
      icon: BookOpen,
      color: PRACTICE_COLOR,
      phase: 'Practice',
      title: 'Do Daily Practice',
      body: "Answer today's practice questions yourself first — no peeking — before checking anything.",
    },
    {
      icon: BookLock,
      color: PRACTICE_COLOR,
      phase: 'Review',
      title: 'Clear its Secret Note',
      body: 'Every miss lands in the Secret Note automatically. Open it right away and work out why the right answer is right.',
    },
  ];
  if (calculationEnabled) {
    steps.push(
      {
        icon: Target,
        color: CALC_COLOR,
        phase: 'Practice',
        title: 'Do Daily Calculation',
        body: 'A short, fast set of number-crunching to keep your speed and accuracy sharp.',
      },
      {
        icon: BookLock,
        color: CALC_COLOR,
        phase: 'Review',
        title: 'Clear that Secret Note too',
        body: 'Same habit, same reason — while the mistake is still fresh, not next week.',
      },
    );
  }
  steps.push({
    icon: RefreshCw,
    color: LOOP_COLOR,
    phase: 'Tomorrow',
    title: 'Come back and loop again',
    body: 'This is a loop, not a one-off — practice, review, repeat is what actually moves your mastery. Skipping the review is the #1 way marks slip back.',
    isLoop: true,
  });
  return steps;
};

const guideListVariants = {
  hidden: {},
  show: (reduce) => ({ transition: { staggerChildren: reduce ? 0 : 0.11, delayChildren: reduce ? 0 : 0.18 } }),
};
const guideRowVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] } },
};
const guideBarVariants = {
  hidden: { scaleY: 0 },
  show: { scaleY: 1, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } },
};
const guideNodeVariants = {
  hidden: { scale: 0.4, opacity: 0 },
  show: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 22 } },
};

const StudyGuideModal = ({ calculationEnabled, onClose }) => {
  const reduce = useReducedMotion();
  const steps = useMemo(() => buildStudySteps(calculationEnabled), [calculationEnabled]);

  const phaseChips = useMemo(() => {
    const seen = [];
    steps.forEach((s) => {
      const last = seen[seen.length - 1];
      if (!last || last.label !== s.phase || last.color !== s.color) seen.push({ label: s.phase, color: s.color });
    });
    return seen;
  }, [steps]);

  return (
    <div className="app-modal" style={{ zIndex: 1200 }} onClick={onClose}>
      <motion.div
        className="app-modal__backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.97, opacity: 0, y: 8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="app-panel app-modal__card sg-card"
        style={{ maxWidth: '460px', width: '92%', padding: 0, overflow: 'hidden', borderRadius: '24px' }}
      >
        {/* Header — plain, no gradient slab; the colour lives in the rail below */}
        <div style={{ padding: '22px 24px 16px', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--clay-accent)', marginBottom: '5px' }}>How to study</div>
              <h3 style={{ margin: 0, fontFamily: '"Outfit", sans-serif', fontSize: '1.28rem', fontWeight: 800, color: 'var(--clay-ink)', letterSpacing: '-0.01em' }}>Practice. Review. Repeat.</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b', flexShrink: 0 }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Route preview — the whole loop at a glance before the detail below */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '5px', marginTop: '13px' }}>
            {phaseChips.map((c, i) => (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <ArrowRight size={11} color="#cbd5e1" style={{ flexShrink: 0 }} />}
                <span style={{
                  fontSize: '0.75rem', fontWeight: 800, padding: '3px 9px', borderRadius: '999px',
                  background: `${c.color}17`, color: c.color, whiteSpace: 'nowrap',
                }}>
                  {c.label === 'Tomorrow' ? '↻ Repeat' : c.label}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Rail */}
        <motion.div
          variants={guideListVariants}
          initial="hidden"
          animate="show"
          custom={reduce}
          style={{ padding: '20px 24px 24px', maxHeight: '56vh', overflowY: 'auto' }}
        >
          {steps.map((s, i) => {
            const Icon = s.icon;
            const isLast = i === steps.length - 1;
            const next = steps[i + 1];
            return (
              <motion.div key={s.title} variants={guideRowVariants} style={{ display: 'flex', gap: '14px' }}>
                <div style={{ flexShrink: 0, width: '34px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <motion.div
                    variants={guideNodeVariants}
                    style={{
                      width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: s.isLoop ? s.color : `${s.color}14`,
                      border: `2px solid ${s.color}`,
                      color: s.isLoop ? '#fff' : s.color,
                      boxShadow: s.isLoop ? `0 4px 14px ${s.color}55` : 'none',
                    }}
                  >
                    <Icon size={15} strokeWidth={2.3} />
                  </motion.div>
                  {!isLast && (
                    <motion.div
                      variants={guideBarVariants}
                      style={{
                        width: '3px', flex: 1, minHeight: '30px', marginTop: '3px', borderRadius: '2px',
                        transformOrigin: 'top',
                        background: `linear-gradient(180deg, ${s.color}, ${next.color})`,
                      }}
                    />
                  )}
                </div>
                <div style={{ paddingBottom: isLast ? 0 : '20px', paddingTop: '2px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: s.color, marginBottom: '3px' }}>
                    {s.phase}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--clay-ink)', marginBottom: '3px' }}>{s.title}</div>
                  <div style={{ fontSize: '0.81rem', color: '#64748b', lineHeight: 1.5 }}>{s.body}</div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.div>
    </div>
  );
};

// ── Helpers ────────────────────────────────────────────────
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const TREND_COPY = {
  improving: 'Improving',
  declining: 'Watch',
  stable: 'Consistent',
  insufficient_data: '',
};
const TREND_STYLE = {
  improving: { bg: '#f0fdf4', color: '#166534', border: '#bbf7d0' },
  declining: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  stable: { bg: '#f8fafc', color: '#475569', border: '#e2e8f0' },
  insufficient_data: { bg: '#f8fafc', color: '#94a3b8', border: '#e2e8f0' },
};

const getMondayOfThisWeek = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sunday, 1 = Monday
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
};

const localDateKey = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

// Map recentHistory → 7-day array for this week (Mon → Sun) filtered by kind.
const buildWeekFromHistory = (history, kind) => {
  const todayKey = localDateKey(new Date());
  const monday = getMondayOfThisWeek();
  const byDate = {};
  (history || []).forEach((s) => {
    const isCalc = s.statCollection === 'calc_stats' || s.challengeType === 'calc';
    if ((kind === 'calc') !== isCalc) return;
    const date =
      s.date ||
      (s.timestamp ? localDateKey(new Date(s.timestamp)) : null);
    if (!date) return;
    const prev = byDate[date];
    if (!prev || (s.timestamp || '') > (prev.timestamp || '')) {
      byDate[date] = s;
    }
  });

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = localDateKey(d);
    const session = byDate[key];
    return {
      letter: DAY_LETTERS[i],
      date: key,
      today: key === todayKey,
      future: d.getTime() > Date.now(),
      score: session ? (typeof session.score === 'number' ? session.score : null) : null,
      total: session ? (typeof session.total === 'number' ? session.total : null) : null,
    };
  });
};

const formatWeekAverage = (data) => {
  const completed = data.filter((d) => d.score != null && d.total != null);
  if (completed.length === 0) return null;
  const score = completed.reduce((a, d) => a + d.score, 0) / completed.length;
  const total = completed.reduce((a, d) => a + d.total, 0) / completed.length;
  return `${Math.round(score)} / ${Math.round(total)}`;
};

// ── Weekly bar grid ────────────────────────────────────────
const WeeklyBars = ({ data, kind }) => {
  const palette =
    kind === 'calc'
      ? {
          bar: 'linear-gradient(180deg, #fde68a 0%, #f59e0b 100%)',
          shadow: 'inset 0 -8px 16px rgba(180,83,9,0.2)',
          text: '#78350f',
          todayBg:
            'repeating-linear-gradient(45deg, rgba(252,211,77,0.28), rgba(252,211,77,0.28) 6px, rgba(252,211,77,0.12) 6px, rgba(252,211,77,0.12) 12px)',
          todayText: '#b45309',
        }
      : {
          bar: 'linear-gradient(180deg, var(--clay-tint) 0%, var(--clay-accent) 100%)',
          shadow: 'inset 0 -8px 16px rgba(91,33,182,0.18)',
          text: '#ffffff',
          todayBg:
            'repeating-linear-gradient(45deg, color-mix(in srgb, var(--clay-purple) 18%, transparent), color-mix(in srgb, var(--clay-purple) 18%, transparent) 6px, color-mix(in srgb, var(--clay-purple) 8%, transparent) 6px, color-mix(in srgb, var(--clay-purple) 8%, transparent) 12px)',
          todayText: 'var(--clay-accent)',
        };

  const numberThreshold = kind === 'calc' ? 18 : 5;

  return (
    <div className="cs__week">
      {data.map((day) => {
        const pct = day.score != null && day.total > 0 ? day.score / day.total : 0;
        const heightPct = Math.max(pct * 100, day.score === 0 ? 10 : 0);
        const showNumber = day.score != null && day.score >= numberThreshold;
        return (
          <div key={day.date} className="cs__day">
            <div
              className={`cs__day-score${day.score == null ? ' is-empty' : ''}`}
            >
              {day.score != null
                ? `${day.score}/${day.total}`
                : day.today
                ? 'today'
                : ''}
            </div>
            <div className="cs__day-bar-wrap">
              {day.score != null ? (
                <div
                  className="cs__day-bar"
                  style={{
                    height: `${heightPct}%`,
                    background: palette.bar,
                    boxShadow: palette.shadow,
                    color: palette.text,
                  }}
                >
                  {showNumber ? day.score : ''}
                </div>
              ) : day.today ? (
                <div
                  className="cs__day-bar cs__day-bar--today-empty"
                  style={{ background: palette.todayBg, color: palette.todayText }}
                >
                  GO
                </div>
              ) : (
                <div className="cs__day-bar cs__day-bar--empty" />
              )}
            </div>
            <div className={`cs__day-d${day.today ? ' is-today' : ''}`}>
              {day.letter}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── Daily Practice / Daily Calculation entry of the hub ───────────────────
const TestItem = ({ kind, title, state, onBegin, onReview, note, onOpenNote, children }) => {
  const done = state === 'completed';
  const ended = state === 'abandoned';
  const loading = state === 'loading';
  const due = note?.due || 0;
  const sub = loading ? 'Checking…' : done ? 'Completed' : ended ? 'Ended' : due > 0 ? `${due} to review` : 'Not done yet';
  const text = loading ? 'Checking today’s set…'
    : done ? 'Today’s set is done. Look back at your answers.'
    : ended ? 'Today’s set has ended. Look back at your answers.'
    : 'Today’s set is ready.';
  return (
    <HubItem
      id={kind}
      icon={kind === 'calc' ? Target : BookOpen}
      title={title}
      sub={sub}
      tone={kind === 'calc' ? 'calc' : 'practice'}
      done={done}
      text={text}
      actions={[{ label: done || ended ? 'View results' : 'Start', onClick: done || ended ? onReview : onBegin, disabled: loading }]}
    >
      <div className="hub-view__extra">
        {children}
        <SecretNoteStrip kind={kind} note={note} onOpen={onOpenNote} />
      </div>
    </HubItem>
  );
};

const WIDE_QUERY = '(min-width: 760px)';
const SIDE_QUERY = '(min-width: 1100px)';
const useSide = () => {
  const [on, setOn] = useState(() => window.matchMedia(SIDE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(SIDE_QUERY);
    const onChange = () => setOn(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return on;
};
const useWide = () => {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE_QUERY);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return wide;
};

// ── Main component ─────────────────────────────────────────
const ChallengeStartView = ({
  studentProfile,
  todayStatusReady,
  todayCompleted,
  abandonedToday,
  calcCompletedToday,
  calcAbandonedToday,
  history,
  onStartDailyQuiz,
  onStartExtraRound,
  extraRoundBusy = false,
  extraRoundsToday = null,
  onStartCalculationQuiz,
  onViewHistory,
  // onBack and getChallengeMaxXp kept for prop compatibility
  // eslint-disable-next-line no-unused-vars
  onBack,
  // eslint-disable-next-line no-unused-vars
  learningInsights,
  analytics,
  recentHistory,
  // eslint-disable-next-line no-unused-vars
  isMobile,
  secretNote,
  onOpenSecretNote,
  newFeedbackCount = 0,
  onViewFeedback,
  onOpenFeedback,
  user,
}) => {
  const calculationEnabled = studentProfile?.calculationEnabled !== false;

  // ── Homework sessions (loaded via real-time listener) ──
  const { profile: hwProfile } = useProfile();
  const [hwSessions, setHwSessions] = useState([]);
  useEffect(() => {
    if (!user?.uid) return;
    // Shared with Dashboard / Schedule — one date-windowed listener, not the full lesson history.
    return subscribeStudentSessions(user.uid, setHwSessions);
  }, [user?.uid]);


  // Lessons for assigned Clock Reading topics — one entry per distinct lesson
  // (each clock stage maps several topic ids to the same lesson spec).
  const [previewLesson, setPreviewLesson] = useState(null);
  const [showStudyGuide, setShowStudyGuide] = useState(false);
  const clockLessons = useMemo(() => {
    const assigned = Array.isArray(studentProfile?.assignedChapters) ? studentProfile.assignedChapters : [];
    const seen = new Set();
    const lessons = [];
    assigned.filter((id) => id.startsWith('clock-')).forEach((id) => {
      const lesson = getLesson(id);
      if (lesson && !seen.has(lesson.title)) { seen.add(lesson.title); lessons.push(lesson); }
    });
    return lessons;
  }, [studentProfile]);

  // ── Hub selection: until the student taps a row, show the first thing still to do ──
  const [picked, setPicked] = useState(null);
  const [host, setHost] = useState(null);
  const wide = useWide();
  const side = useSide() && wide;

  const dailyNote = secretNote?.daily || { total: 0, due: 0 };
  const calcNote = secretNote?.calc || { total: 0, due: 0 };

  // Daily state
  const dailyState = !todayStatusReady
    ? 'loading'
    : todayCompleted
    ? 'completed'
    : abandonedToday
    ? 'abandoned'
    : 'idle';

  // Calc state
  const calcState = !todayStatusReady
    ? 'loading'
    : calcCompletedToday
    ? 'completed'
    : calcAbandonedToday
    ? 'abandoned'
    : 'idle';

  const homeworkItems = getHomeworkItems(hwSessions);
  const todaySteps = [
    todayCompleted,
    ...(calculationEnabled ? [calcCompletedToday] : []),
    ...(homeworkItems.length ? [!homeworkItems.some((i) => i.status === 'todo')] : []),
  ].map(Boolean);
  const stepsDone = todaySteps.filter(Boolean).length;
  const nextUp = dailyState !== 'completed' || !calculationEnabled || calcState === 'completed' ? 'daily' : 'calc';
  const hub = { selected: picked || nextUp, select: setPicked, host, wide };

  // Weekly grids — built from recentHistory or history
  const sourceHistory = recentHistory || history || [];
  const dailyWeek = useMemo(
    () => buildWeekFromHistory(sourceHistory, 'daily'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sourceHistory]
  );
  const calcWeek = useMemo(
    () => buildWeekFromHistory(sourceHistory, 'calc'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sourceHistory]
  );

  const dailyAvg = formatWeekAverage(dailyWeek);
  const calcAvg = formatWeekAverage(calcWeek);

  // Streak count — distinct day completions for daily, ending today
  const streakDays = useMemo(() => {
    const days = new Set();
    (sourceHistory || []).forEach((s) => {
      const isCalc = s.statCollection === 'calc_stats' || s.challengeType === 'calc';
      if (isCalc) return;
      if (!s.completed && s.completed !== undefined) return;
      if (s.noStreak) return;                 // done offline and sent more than a week later
      const date = s.date || (s.timestamp ? localDateKey(new Date(s.timestamp)) : null);
      if (date) days.add(date);
    });
    let count = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (days.has(localDateKey(cursor))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [sourceHistory]);

  // Analytics-derived stats
  const accuracy = analytics?.overallAccuracy ?? null;
  const totalQs = analytics?.totalQuestionsAttempted ?? null;
  const totalSessions = (sourceHistory || []).length;
  const weekDelta = analytics?.weeklyDelta ?? null;
  const trendKey = analytics?.trend || 'insufficient_data';
  const trendStyle = TREND_STYLE[trendKey] || TREND_STYLE.insufficient_data;

  const weakTopics = analytics?.weakTopics || [];
  const strongTopics = analytics?.strongTopics || [];
  const topRec = analytics?.recommendations?.[0] || null;

  const trendChip =
    trendKey !== 'insufficient_data' ? (
      <span
        className="cs__chip"
        style={{
          background: trendStyle.bg,
          color: trendStyle.color,
          border: `1px solid ${trendStyle.border}`,
        }}
      >
        <TrendingUp size={11} /> {TREND_COPY[trendKey]}
      </span>
    ) : null;

  const accuracyRingOffset =
    accuracy != null ? Math.PI * 2 * 100 * (1 - accuracy / 100) : Math.PI * 2 * 100;

  // Weekly grids + accuracy ring: beside the Start pane on wide screens, a row under the hub otherwise.
  const statsPanels = (
    <>
          <div className="cs__panel">
            <div className="cs__phead">
              <h4>This week</h4>
              {trendChip}
            </div>

            <div className="cs__week-block">
              <div className="cs__week-head">
                <span className="cs__week-label">
                  <span className="cs__week-ico cs__week-ico--daily">
                    <BookOpen size={13} />
                  </span>
                  Daily Practice
                </span>
                {dailyAvg && (
                  <span className="cs__week-avg">
                    Week avg · <strong>{dailyAvg}</strong>
                  </span>
                )}
              </div>
              <WeeklyBars data={dailyWeek} kind="daily" />
            </div>

            {calculationEnabled && (
              <div className="cs__week-block cs__week-block--divider">
                <div className="cs__week-head">
                  <span className="cs__week-label">
                    <span className="cs__week-ico cs__week-ico--calc">
                      <Target size={13} />
                    </span>
                    Daily Calculation
                  </span>
                  {calcAvg && (
                    <span className="cs__week-avg">
                      Week avg · <strong>{calcAvg}</strong>
                    </span>
                  )}
                </div>
                <WeeklyBars data={calcWeek} kind="calc" />
              </div>
            )}
          </div>

          <div className="cs__panel cs__ring-panel">
            <div className="cs__phead">
              <h4>Last 7 days</h4>
              {trendChip}
            </div>
            {accuracy != null ? (
              <>
                <div className="cs__ring">
                  <svg viewBox="0 0 240 240" aria-hidden="true">
                    <defs>
                      <linearGradient id="csRingGrad" x1="0" x2="1" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--clay-soft)" />
                        <stop offset="100%" stopColor="#f472b6" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="120"
                      cy="120"
                      r="100"
                      stroke="color-mix(in srgb, var(--clay-purple) 18%, transparent)"
                      strokeWidth="16"
                      fill="none"
                    />
                    <circle
                      cx="120"
                      cy="120"
                      r="100"
                      stroke="url(#csRingGrad)"
                      strokeWidth="16"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={Math.PI * 2 * 100}
                      strokeDashoffset={accuracyRingOffset}
                    />
                  </svg>
                  <div className="cs__ring-center">
                    <span className="cs__ring-num">{Math.round(accuracy)}%</span>
                    <span className="cs__ring-lbl">Accuracy</span>
                  </div>
                </div>
                <div className="cs__ring-trio">
                  <div className="cs__ring-item">
                    <div className="cs__ring-v">{totalQs ?? '—'}</div>
                    <div className="cs__ring-l">Questions</div>
                  </div>
                  <div className="cs__ring-item">
                    <div className="cs__ring-v">{totalSessions}</div>
                    <div className="cs__ring-l">Sessions</div>
                  </div>
                  <div className="cs__ring-item">
                    <div className="cs__ring-v cs__ring-v--accent">
                      {weekDelta != null
                        ? `${weekDelta > 0 ? '+' : ''}${weekDelta}%`
                        : '—'}
                    </div>
                    <div className="cs__ring-l">vs last wk</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="cs__ring-empty">
                <TrendingUp size={36} />
                <h5>Personalized insights pending</h5>
                <p>
                  Finish Daily Practice a few times to unlock your accuracy and
                  progress trend.
                </p>
              </div>
            )}
          </div>
    </>
  );

  return (
    <div className="app-page">
      <style>{challengeStartStyles}</style>

      {previewLesson && (
        <LessonPlayer lesson={previewLesson} onClose={() => setPreviewLesson(null)} />
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="cs"
      >
        {/* Header */}
        <div className="cs__head">
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              Daily Study
              <button
                type="button"
                onClick={() => setShowStudyGuide(true)}
                title="How to study this section"
                aria-label="How to study this section"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px', borderRadius: '50%', border: 'none', background: 'var(--clay-inset)', color: 'var(--clay-accent)', cursor: 'pointer', flexShrink: 0 }}
              >
                <HelpCircle size={14} />
              </button>
            </h2>
            <p>
              {todayStatusReady
                ? `${stepsDone} of ${todaySteps.length} done today`
                : 'Checking today…'}
              {streakDays > 0 ? ` · ${streakDays}-day streak in play` : ''}
            </p>
          </div>
          {streakDays > 0 && (
            <div className="cs__streak">🔥 {streakDays}-day streak</div>
          )}
        </div>

        <AnimatePresence>
          {showStudyGuide && (
            <StudyGuideModal calculationEnabled={calculationEnabled} onClose={() => setShowStudyGuide(false)} />
          )}
        </AnimatePresence>

        <div className="hub-progress" aria-hidden="true">
          {todaySteps.map((_, i) => <i key={i} className={todayStatusReady && i < stepsDone ? 'is-done' : ''} />)}
        </div>

        {/* List on the left, the selected item with its Start button on the right */}
        <StudyHubContext.Provider value={hub}>
          <div className={`hub${side ? ' hub--side' : ''}`}>
            <div className="hub-list">
              <TestItem
                kind="daily"
                title="Daily Practice"
                state={dailyState}
                onBegin={onStartDailyQuiz}
                onReview={() => onViewHistory?.('daily')}
                note={dailyNote}
                onOpenNote={onOpenSecretNote}
              >
                {dailyState === 'completed' && onStartExtraRound && (
                  <button
                    type="button"
                    onClick={onStartExtraRound}
                    disabled={extraRoundBusy}
                    style={{ width: '100%', padding: '14px 18px', borderRadius: 18, border: '1.5px solid var(--clay-tint)', background: 'var(--clay-inset)', color: 'var(--clay-accent)', fontWeight: 800, fontSize: '0.95rem', cursor: extraRoundBusy ? 'wait' : 'pointer', textAlign: 'left' }}
                  >
                    {extraRoundBusy ? 'Loading…' : 'Extra round'}
                    <span style={{ display: 'block', marginTop: 2, fontWeight: 600, fontSize: '0.8rem', color: 'var(--clay-accent)' }}>
                      Keep practising for bonus XP, as many rounds as you like
                    </span>
                  </button>
                )}
                {dailyState === 'completed' && extraRoundsToday}
              </TestItem>
              {calculationEnabled && (
                <TestItem
                  kind="calc"
                  title="Daily Calculation"
                  state={calcState}
                  onBegin={onStartCalculationQuiz}
                  onReview={() => onViewHistory?.('calc')}
                  note={calcNote}
                  onOpenNote={onOpenSecretNote}
                />
              )}
              <HomeworkCard sessions={hwSessions} profile={hwProfile} user={user} />
              <HubItem
                id="feedback"
                icon={MessageCircle}
                title="Teacher Feedback"
                sub={newFeedbackCount > 0 ? `${newFeedbackCount} new` : 'Read comments'}
                badge={newFeedbackCount > 0 ? 'New' : null}
                text="Comments from your teacher on your work."
                actions={[{ label: 'Open feedback', onClick: onOpenFeedback || onViewFeedback }]}
              />
              <SpecialDailyCards profile={studentProfile} />
              <WeakChapterCard profile={studentProfile} history={sourceHistory} />
            </div>
            {wide && <div className="hub-pane" ref={setHost} />}
            {side && <div className="hub-side">{statsPanels}</div>}
          </div>
        </StudyHubContext.Provider>

        {clockLessons.length > 0 && calculationEnabled && (
          <div className="cs__lessons">
            <div className="cs__lessons-head">
              <GraduationCap size={17} />
              <span className="cs__lessons-title">Learn the path first</span>
              <span className="cs__lessons-sub"> · reading a clock</span>
            </div>
            <div className="cs__lessons-grid">
              {clockLessons.map((lesson, idx) => (
                <button key={lesson.title} type="button" className="cs__lesson-tile" onClick={() => setPreviewLesson(lesson)}>
                  <div className="cs__lesson-toprow">
                    <span className="cs__lesson-play"><Play size={18} fill="currentColor" /></span>
                    <span className="cs__lesson-mins">{4 + idx} min</span>
                  </div>
                  <div className="cs__lesson-name">{lesson.title}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {!side && <div className="cs__row2">{statsPanels}</div>}

        {/* Row 3: focus areas + recommendation */}
        {(weakTopics.length > 0 || strongTopics.length > 0 || topRec) && (
          <div className="cs__row3">
            {(weakTopics.length > 0 || strongTopics.length > 0) && (
              <div className="cs__panel cs__focus">
                <h4>⚠ Focus Areas</h4>
                {weakTopics.map((t) => (
                  <div key={t.topicId || t.label} className="cs__focus-row">
                    <span className="cs__focus-t">{t.label}</span>
                    <span className="cs__focus-v">{t.errorRate}% wrong</span>
                  </div>
                ))}
                {strongTopics.length > 0 && (
                  <div className="cs__strong-row">
                    {strongTopics.map((t) => (
                      <span
                        key={t.topicId || t.label}
                        className="cs__strong-chip"
                      >
                        ✓ {t.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {topRec && (
              <div className="cs__rec">
                <h4>
                  <Zap size={16} /> {topRec.title}
                </h4>
                <p>{topRec.description}</p>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

// ── Co-located styles ──────────────────────────────────────
const challengeStartStyles = `
  .cs { display: flex; flex-direction: column; gap: 18px; max-width: 1240px; margin: 0 auto; width: 100%; padding-bottom: 32px; }
  .cs__head { display: flex; justify-content: space-between; align-items: flex-end; }
  .cs__head h2 { font-size: 1.8rem; margin: 0; font-weight: 900; color: var(--clay-ink); }
  .cs__head p { color: #6d6a85; margin: 4px 0 0; font-size: 0.92rem; }
  .cs__streak {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 8px 14px; border-radius: 999px;
    background: linear-gradient(135deg, #fef3c7, #fde68a);
    color: #b45309; border: 1px solid #fcd34d;
    font-weight: 800; font-size: 0.85rem;
  }
  .cs__chip {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 4px 10px; border-radius: 999px;
    font-weight: 800; font-size: 0.75rem;
  }

  /* Uniform full-card actions */
  .cs__test-card {
    min-width: 0; height: 212px; border-radius: 18px; border: 1px solid #e9e7f2;
    background: #fff; box-shadow: 0 4px 14px rgba(40,34,91,.04); overflow: hidden;
    display: flex; flex-direction: column;
  }
  .cs__test-card--interactive { cursor: pointer; transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
  .cs__test-card--interactive:hover { transform: translateY(-3px); box-shadow: 0 12px 26px rgba(40,34,91,.11); border-color: #d8d1eb; }
  .cs__test-card--pending, .cs__test-card--ended { background: #fff4f2; border-color: #f2dfdc; }
  .cs__test-card--completed { background: #f1f8f1; border-color: #dcebdc; }
  .cs__test-card--loading, .cs__test-card--neutral { background: #fff; }
  .cs__test-card--with-note .cs__tile-title { transform: translateY(29px); }
  .cs__tile-main {
    appearance: none; position: relative; isolation: isolate; overflow: hidden;
    display: flex; align-items: center; justify-content: center; flex: 1; width: 100%; min-height: 0;
    padding: 20px; border: 0; background: transparent; color: inherit; font: inherit; text-align: center; cursor: pointer;
  }
  .cs__tile-main:disabled { cursor: default; }
  .cs__tile-main:not(:disabled):hover { background: rgba(255,255,255,.16); }
  .cs__tile-main:focus-visible { outline: 3px solid #8b75dc; outline-offset: -4px; border-radius: 17px; }
  .cs__tile-title { position: relative; z-index: 1; max-width: 100%; color: #211e49; font-size: 1.08rem; font-weight: 850; letter-spacing: -.025em; line-height: 1.25; }
  .cs__tile-watermark { position: absolute; z-index: -1; top: 11px; right: 11px; width: 68px; height: 68px; color: #7c4fe6; opacity: .11; stroke-width: 1.35; pointer-events: none; }
  .cs__test-card--pending .cs__tile-watermark, .cs__test-card--ended .cs__tile-watermark { color: #bd756d; opacity: .13; }
  .cs__test-card--completed .cs__tile-watermark { color: #578b5d; opacity: .14; }
  .cs__test-card--neutral .cs__tile-watermark { color: #785fd1; opacity: .1; }
  .cs__tile-status { position: absolute; z-index: 1; left: 14px; top: 14px; max-width: calc(100% - 92px); padding: 5px 8px; border: 1px solid rgba(180,112,104,.2); border-radius: 999px; background: rgba(255,255,255,.72); color: #9e625c; font-size: 0.75rem; font-weight: 750; line-height: 1; white-space: nowrap; }
  .cs__test-card--completed .cs__tile-status { color: #4b7952; border-color: rgba(92,142,99,.2); }
  .cs__test-card--neutral .cs__tile-status { color: #6d5baf; border-color: rgba(109,91,175,.18); }
  .cs__note-strip {
    appearance: none; display: flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; height: 58px; flex: 0 0 58px; padding: 8px 12px; border: 0;
    border-top: 1px solid rgba(98,80,150,.16); background: color-mix(in srgb, var(--clay-purple) 7%, transparent); color: var(--clay-accent);
    font: inherit; text-align: center; cursor: pointer; transition: background .15s ease, box-shadow .15s ease;
  }
  .cs__note-strip:hover { background: color-mix(in srgb, var(--clay-purple) 14%, transparent); box-shadow: inset 0 2px 0 color-mix(in srgb, var(--clay-purple) 22%, transparent); }
  .cs__note-strip:active { background: color-mix(in srgb, var(--clay-purple) 20%, transparent); }
  .cs__note-strip:focus-visible { outline: 2px solid var(--clay-accent); outline-offset: -4px; }
  .cs__note-strip > svg { width: 16px; height: 16px; flex: 0 0 auto; }
  .cs__note-main { display: flex; align-items: baseline; justify-content: center; flex-wrap: wrap; column-gap: 7px; min-width: 0; line-height: 1.2; }
  .cs__note-main strong { font-size: .76rem; font-weight: 800; color: var(--clay-accent); }
  .cs__note-sub { font-size: 0.75rem; font-weight: 600; color: #77718b; }
  .cs__note-strip--calc { color: #6650b1; }
  .cs__homework-wrap { min-width: 0; }
  .cs__homework-extra { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
  @media (prefers-reduced-motion: reduce) {
    .cs__test-card--interactive { transition: none; }
    .cs__test-card--interactive:hover { transform: none; }
    .cs__note-strip { transition: none; }
  }

  /* Secret Note footer — gradient CTA, same button size as above */
  .cs__lessons {
    grid-column: 1 / -1;
    padding: 16px 18px 18px;
    border-top: 1px solid #eef0f6;
  }
  .cs__lessons-head {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 12px;
    color: var(--clay-accent);
  }
  .cs__lessons-title { font-weight: 800; font-size: 0.98rem; color: var(--clay-ink); }
  .cs__lessons-sub { font-weight: 700; font-size: 0.95rem; color: #8b7cc8; }
  .cs__lessons-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
  }
  .cs__lesson-tile {
    display: flex; flex-direction: column; align-items: flex-start; gap: 14px;
    padding: 18px;
    border: 1.5px solid #ece9fb;
    border-radius: 18px;
    background: #f7f5fd;
    cursor: pointer;
    text-align: left;
    transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
  }
  .cs__lesson-tile:hover {
    transform: translateY(-2px);
    border-color: var(--clay-tint);
    box-shadow: 0 10px 24px color-mix(in srgb, var(--clay-purple) 12%, transparent);
  }
  .cs__lesson-toprow { display: flex; align-items: center; gap: 12px; }
  .cs__lesson-play {
    display: inline-flex; align-items: center; justify-content: center;
    width: 46px; height: 46px; border-radius: 14px;
    background: linear-gradient(135deg, var(--clay-soft), var(--clay-accent));
    color: #fff;
    box-shadow: 0 8px 18px color-mix(in srgb, var(--clay-purple) 30%, transparent);
  }
  .cs__lesson-play svg { margin-left: 2px; }
  .cs__lesson-mins { font-weight: 800; font-size: 1rem; color: var(--clay-accent); }
  .cs__lesson-name { font-weight: 800; font-size: 1.05rem; color: var(--clay-ink); line-height: 1.35; }


  /* Panels */
  .cs__row2 { display: grid; grid-template-columns: 1.5fr 1fr; gap: 16px; }
  .cs__panel { padding: 15px 16px; border-radius: 22px; background: white; border: 1px solid #f1f5f9; box-shadow: 0 10px 28px rgba(0,0,0,0.04); }
  .cs__phead { display: flex; justify-content: space-between; align-items: center; margin-bottom: 11px; }
  .cs__phead h4 { font-size: 1rem; font-weight: 900; color: var(--clay-ink); margin: 0; }

  /* Weekly block */
  .cs__week-block { padding: 3px 2px 0; }
  .cs__week-block--divider { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f1f5f9; }
  .cs__week-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .cs__week-label { display: flex; align-items: center; gap: 8px; font-size: 0.82rem; font-weight: 800; color: var(--clay-ink); }
  .cs__week-ico { width: 22px; height: 22px; border-radius: 7px; display: grid; place-items: center; }
  .cs__week-ico--daily { background: var(--clay-inset); color: var(--clay-accent); }
  .cs__week-ico--calc { background: #fde68a; color: #b45309; }
  .cs__week-avg { font-size: 0.78rem; color: #6d6a85; font-weight: 700; }
  .cs__week-avg strong { color: var(--clay-ink); font-weight: 900; }

  .cs__week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 7px; }
  .cs__day { display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .cs__day-score { font-size: 0.75rem; font-weight: 800; color: #475569; height: 12px; }
  .cs__day-score.is-empty { color: #cbd5e1; }
  .cs__day-bar-wrap {
    width: 100%; height: 60px; border-radius: 11px;
    background: #f8fafc; border: 1px solid #f1f5f9;
    display: flex; align-items: flex-end; justify-content: center;
    overflow: hidden; padding: 5px;
  }
  .cs__day-bar {
    width: 100%; min-height: 12px;
    border-radius: 10px;
    display: flex; align-items: flex-start; justify-content: center;
    font-weight: 800; font-size: 0.78rem;
    padding-top: 5px;
    transition: height 0.6s ease;
  }
  .cs__day-bar--empty { background: transparent; box-shadow: none; }
  .cs__day-bar--today-empty {
    box-shadow: none;
    min-height: 18px; height: 20% !important;
    padding-top: 1px;
    font-size: 0.75rem;
    letter-spacing: 0.04em;
  }
  .cs__day-d { font-size: 0.75rem; color: #94a3b8; font-weight: 800; letter-spacing: 0.04em; }
  .cs__day-d.is-today { color: var(--clay-accent); }

  /* Accuracy ring */
  .cs__ring-panel { display: flex; flex-direction: column; align-items: center; gap: 15px; }
  .cs__ring-panel .cs__phead { width: 100%; }
  .cs__ring { position: relative; width: 150px; height: 150px; display: grid; place-items: center; }
  .cs__ring svg { position: absolute; inset: 0; transform: rotate(-90deg); width: 100%; height: 100%; }
  .cs__ring-center { display: flex; flex-direction: column; align-items: center; }
  .cs__ring-num { font-size: 2.35rem; font-weight: 900; color: var(--clay-ink); line-height: 1; letter-spacing: -0.02em; }
  .cs__ring-lbl { font-size: 0.75rem; color: var(--clay-soft); font-weight: 800; text-transform: uppercase; letter-spacing: 0.16em; margin-top: 5px; }
  .cs__ring-trio { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; width: 100%; padding-top: 12px; border-top: 1px solid #f1f5f9; }
  .cs__ring-item { text-align: center; }
  .cs__ring-v { font-size: 1.3rem; font-weight: 900; color: var(--clay-ink); line-height: 1; }
  .cs__ring-v--accent { color: var(--clay-accent); }
  .cs__ring-l { font-size: 0.75rem; color: #94a3b8; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 5px; }
  .cs__ring-empty { padding: 16px 8px; text-align: center; color: #94a3b8; }
  .cs__ring-empty svg { color: var(--clay-tint); margin-bottom: 10px; }
  .cs__ring-empty h5 { font-size: 0.95rem; color: var(--clay-ink); margin: 0 0 6px; font-weight: 800; }
  .cs__ring-empty p { color: #6d6a85; font-size: 0.85rem; margin: 0; line-height: 1.5; max-width: 240px; margin-left: auto; margin-right: auto; }

  /* Focus + recommendation */
  .cs__row3 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .cs__focus h4 { font-size: 1rem; font-weight: 900; color: var(--clay-ink); margin: 0 0 14px; }
  .cs__focus-row {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 14px; border-radius: 12px;
    background: #fff7ed; border: 1px solid #fed7aa;
    margin-bottom: 8px;
  }
  .cs__focus-row:last-of-type { margin-bottom: 14px; }
  .cs__focus-t { font-size: 0.88rem; color: #92400e; font-weight: 700; }
  .cs__focus-v { background: #fef3c7; color: #b45309; padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 800; }
  .cs__strong-row { display: flex; gap: 6px; flex-wrap: wrap; }
  .cs__strong-chip { padding: 4px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 0.75rem; font-weight: 700; border: 1px solid #bbf7d0; }
  .cs__rec {
    padding: 22px 24px; border-radius: 22px;
    background: linear-gradient(135deg, var(--clay-inset), var(--clay-inset));
    border: 1px solid var(--clay-tint);
  }
  .cs__rec h4 {
    font-size: 1rem; font-weight: 900; color: var(--clay-accent);
    margin: 0 0 6px; display: flex; align-items: center; gap: 8px;
  }
  .cs__rec p { margin: 0; color: var(--clay-accent); font-size: 0.88rem; line-height: 1.55; }

  /* Mobile */
  @media (max-width: 900px) {
    .cs__row2 { grid-template-columns: 1fr; }
    .cs__row3 { grid-template-columns: 1fr; }
  }
  @media (max-width: 540px) {
    .cs__test-card { height: 196px; }
    .cs__tile-main { padding: 14px; }
    .cs__tile-watermark { width: 56px; height: 56px; }
    .cs__tile-title { font-size: .94rem; }
    .cs__head { flex-direction: column; align-items: flex-start; gap: 10px; }
    .cs__day-bar-wrap { height: 46px; }
  }
`;

export default ChallengeStartView;
