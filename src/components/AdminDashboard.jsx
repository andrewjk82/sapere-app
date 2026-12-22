import { useMemo, useState } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { AlertTriangle, Eye, CheckCircle2, TrendingUp, Bell } from 'lucide-react';
import { db } from '../firebase/config';
import useLiveDoc from '../hooks/useLiveDoc';
import taxonomyData from '../../tools/scripts/output/question_types_taxonomy.json';
import useHomeworkInbox from '../hooks/useHomeworkInbox';
import useLessonRecords from '../hooks/useLessonRecords';
import HomeworkAssignedPage from './homework/HomeworkAssignedPage';
import LessonRecordsPage from './homework/LessonRecordsPage';
import HomeworkSubmissionViewer from './homework/HomeworkSubmissionViewer';
import './teacher-dashboard.css';

// ──────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────
const toDateSafe = (v) => {
  if (!v) return null;
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  if (v.toDate) return v.toDate();
  if (v instanceof Date) return v;
  return null;
};

const daysSince = (v) => {
  const d = toDateSafe(v);
  if (!d) return Infinity;
  return Math.floor((Date.now() - d.getTime()) / (24 * 60 * 60 * 1000));
};

const minutesSince = (v) => {
  const d = toDateSafe(v);
  if (!d) return Infinity;
  return Math.floor((Date.now() - d.getTime()) / 60000);
};

const formatAgo = (v) => {
  const m = minutesSince(v);
  if (m === Infinity) return '';
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

const formatTime = (d) => {
  if (!d) return '—';
  const date = toDateSafe(d);
  if (!date) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDate = () =>
  new Date().toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const getTodayKey = () => new Date().toLocaleDateString('en-CA');

// Categorize a student into health bucket.
const categorize = (s) => {
  const accuracy =
    typeof s.recentAccuracy === 'number'
      ? s.recentAccuracy
      : typeof s.accuracy === 'number'
      ? s.accuracy
      : null;
  const streak =
    typeof s.currentStreak === 'number'
      ? s.currentStreak
      : typeof s.streak === 'number'
      ? s.streak
      : 0;
  const idle = daysSince(s.lastAttemptAt || s.lastSeen || s.updatedAt);

  if (idle >= 2 || (accuracy !== null && accuracy < 55)) return 'risk';
  if ((accuracy !== null && accuracy < 72) || (streak === 0 && idle >= 1))
    return 'watch';
  if (streak >= 7 && accuracy !== null && accuracy >= 80) return 'thriving';
  return 'steady';
};

const buildBuckets = (students) => {
  const buckets = { risk: [], watch: [], steady: [], thriving: [] };
  (students || []).forEach((s) => {
    buckets[categorize(s)].push(s);
  });
  return buckets;
};

// Pending students for the Send Reminders button
const countPendingToday = (students) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return (students || []).filter((s) => {
    const d = toDateSafe(s.lastAttemptAt || s.lastSeen);
    if (!d) return true;
    return d < today;
  }).length;
};

// ──────────────────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────────────────
const nameOf = (s) => s.name || s.displayName || [s.firstName, s.lastName].filter(Boolean).join(' ') || 'Student';

// One line per student: what put them in this column.
const signalOf = (student, kind) => {
  const accuracy = typeof student.recentAccuracy === 'number' ? student.recentAccuracy
    : typeof student.accuracy === 'number' ? student.accuracy : null;
  const streak = typeof student.currentStreak === 'number' ? student.currentStreak
    : typeof student.streak === 'number' ? student.streak : 0;
  const idle = daysSince(student.lastAttemptAt || student.lastSeen || student.updatedAt);
  if (kind === 'risk') {
    if (idle >= 2) return Number.isFinite(idle) ? `${idle}d idle` : 'No activity';
    return `${accuracy}%`;
  }
  if (kind === 'watch') return accuracy !== null && accuracy < 72 ? `${accuracy}%` : 'Streak gap';
  if (kind === 'thriving') return `${streak}-day streak`;
  return streak ? `${streak}-day streak` : 'On track';
};

const HEALTH = [
  ['risk', 'At risk', AlertTriangle],
  ['watch', 'Watch', Eye],
  ['steady', 'Steady', CheckCircle2],
  ['thriving', 'Thriving', TrendingUp],
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

const AdminDashboard = ({
  students = [],
  pendingGrading = [],
  recentActivity = null,
  lastSync = null,
  remindersSentToday = 0,
  isSyncing = false,
  userName = 'Andrew',
  onSelectStudent,
  onOpenGradingItem,
  onReviewAll,
  onSendReminders,
  setActiveTab,
}) => {
  const buckets = useMemo(() => buildBuckets(students), [students]);
  const homework = useHomeworkInbox();
  const records = useLessonRecords();
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [assignedOpen, setAssignedOpen] = useState(false);
  const [openHomeworkId, setOpenHomeworkId] = useState(null);
  const [importStatus, setImportStatus] = useState(null); // null | 'running' | 'done' | 'error'
  const [importMsg, setImportMsg] = useState('');

  const handleImportQuestionTypes = async () => {
    setImportStatus('running');
    setImportMsg('Writing question types...');
    try {
      const types = taxonomyData.types;
      for (const t of types) {
        await setDoc(doc(db, 'question_types', t.slug), {
          slug: t.slug,
          label: t.label,
          description: t.description,
          chapterIds: t.chapterIds,
          examLevel: t.examLevel,
          count: t.count,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'question_type_index', t.slug), {
          slug: t.slug,
          label: t.label,
          ids: t.questionIds,
          count: t.questionIds.length,
          updatedAt: serverTimestamp(),
        });
      }
      setImportStatus('done');
      setImportMsg(`✅ ${types.length} types imported successfully`);
    } catch (e) {
      setImportStatus('error');
      setImportMsg(`Error: ${e.message}`);
    }
  };
  const todayKey = useMemo(() => getTodayKey(), []);

  // KPI overview metrics
  const totalStudents = students.length;
  const totalLessons = students.reduce((acc, s) => acc + (s.lessons || 0), 0);
  const hoursTutored = `${Math.round(totalLessons * 1.5)}h`;

  // Live: one read per student completion while the dashboard is on screen (was a single getDoc on mount,
  // which on an iPad could show the on-device copy for minutes).
  const todayLive = useLiveDoc(['admin_daily_summary', todayKey]);
  const todayCompletionSummary = useMemo(
    () => (todayLive.data === undefined ? null : (todayLive.data?.students || {})),
    [todayLive.data],
  );

  const completedTodayCount = useMemo(() => {
    if (!todayCompletionSummary) return 0;
    return (students || []).filter((student) => {
      const item = todayCompletionSummary[student.id] || todayCompletionSummary[student.uid];
      if (!item) return false;

      const calcEnabled = student.calculationEnabled !== false;
      const dailyDone = item.dailyDone === true || item.dailyStatus === 'completed';
      const calcDone = item.calcDone === true || item.calcStatus === 'completed';
      return dailyDone && (!calcEnabled || calcDone);
    }).length;
  }, [students, todayCompletionSummary]);

  const completedTodayValue =
    todayCompletionSummary === null ? '—' : completedTodayCount;

  const pendingToday = useMemo(() => countPendingToday(students), [students]);

  // Activity feed — fall back to deriving from pendingGrading if no prop supplied
  const activity = useMemo(() => {
    if (Array.isArray(recentActivity) && recentActivity.length) return recentActivity;
    return (pendingGrading || []).slice(0, 5).map((p) => ({
      kind: 'warn',
      title: `${p.userName || 'Student'} submitted for review`,
      sub: p.chapterTitle || p.topicTitle || 'Open question',
      when: formatAgo(p.submittedAt),
    }));
  }, [recentActivity, pendingGrading]);

  const sync = toDateSafe(lastSync?.timestamp);

  if (assignedOpen) {
    return (
      <HomeworkAssignedPage
        assigned={homework.assigned}
        failed={homework.failed.assigned}
        closingId={homework.closingId}
        onClose={homework.closeAssignment}
        onBack={() => setAssignedOpen(false)}
      />
    );
  }

  if (recordsOpen) {
    return (
      <LessonRecordsPage
        lessons={records.lessons}
        sessions={records.sessions}
        students={students}
        failed={records.failed}
        onSaved={records.applySaved}
        onBack={() => setRecordsOpen(false)}
      />
    );
  }

  return (
    <>
    <div className="tdash tdash--one">
      <header className="tdash-top">
        <div>
          <h2>{greeting()}, {userName}</h2>
          <span className="tdash-top__date">{formatDate()}</span>
        </div>
        {(records.failed || records.lessons?.length > 0) && (
          <button type="button" className="tdash-assigned tdash-assigned--records" onClick={() => setRecordsOpen(true)}>
            Lessons to record <b>{records.failed ? '!' : records.lessons.length}</b>
          </button>
        )}
        <button type="button" className="tdash-assigned" onClick={() => setAssignedOpen(true)}>
          Homework assigned <b>{homework.failed.assigned ? '!' : homework.assigned?.length ?? '…'}</b>
        </button>
      </header>

      <div className="tdash-three">
        <section className="tdash-card">
          <h3>Homework to check <em>{homework.items?.length ?? ''}</em></h3>
          <div className="tdash-scroll">
            {homework.items === null && <p className="tdash-empty">Loading homework…</p>}
            {homework.failed.items && <p className="tdash-empty" role="alert">Couldn’t load the homework. Refresh the page to try again.</p>}
            {homework.items?.length === 0 && !homework.failed.items && <p className="tdash-empty">Nothing to check.</p>}
            {(homework.items || []).map((item) => (
              <button key={item.id} type="button" className="tdash-row" onClick={() => setOpenHomeworkId(item.id)}>
                <span>
                  <b>{item.studentName || 'Student'}</b>
                  <small>{[item.sessionDate, (item.topics || []).map((t) => t.label).join(', ')].filter(Boolean).join(' · ') || 'Homework submitted'}</small>
                </span>
                <span className="tdash-go">Check</span>
              </button>
            ))}
          </div>
        </section>

        <section className="tdash-card">
          <h3>
            Awaiting your review
            {pendingGrading.length > 0 && (
              <button type="button" className="tdash-link" onClick={() => (onReviewAll ? onReviewAll() : setActiveTab?.('Reports'))}>Review all</button>
            )}
          </h3>
          <div className="tdash-scroll">
            {pendingGrading.length === 0 && <p className="tdash-empty">No items awaiting review.</p>}
            {pendingGrading.slice(0, 5).map((p) => (
              <button key={p.id} type="button" className="tdash-row" onClick={() => onOpenGradingItem?.(p)}>
                <span>
                  <b>{p.userName || 'Student'}</b>
                  <small>{p.chapterTitle || p.topicTitle || 'Open question'}</small>
                </span>
                <span className="tdash-go">Grade</span>
              </button>
            ))}
          </div>
        </section>

        <section className="tdash-card">
          <h3>Activity</h3>
          <div className="tdash-scroll">
            {activity.length === 0 && <p className="tdash-empty">No recent activity.</p>}
            {activity.map((r, i) => (
              <div key={i} className="tdash-row">
                <span><b>{r.title}</b><small>{[r.when, r.sub].filter(Boolean).join(' · ')}</small></span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="tdash-health">
        {HEALTH.map(([kind, title, Icon]) => (
          <section key={kind} className="tdash-card">
            <h3 className={`is-${kind}`}><Icon size={18} /> {title} <b>{buckets[kind].length}</b></h3>
            <div className="tdash-scroll">
              {buckets[kind].length === 0 && <p className="tdash-empty">None</p>}
              {buckets[kind].map((s) => (
                <button key={s.id || s.uid || s.email} type="button" className="tdash-row" onClick={() => onSelectStudent?.(s.id)}>
                  <span><b>{nameOf(s)}</b><small>{[s.level || s.year || s.assignedYear, signalOf(s, kind)].filter(Boolean).join(' · ')}</small></span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="tdash-foot">
        <section className="tdash-card tdash-kpis" aria-label="Overview">
          <div><b>{totalStudents}</b>Students</div>
          <div><b>{completedTodayValue}</b>Completed today</div>
          <div><b>{totalLessons}</b>Total lessons</div>
          <div><b>{hoursTutored}</b>Hours tutored</div>
        </section>
        <section className="tdash-card" aria-label="System status">
          <div className="tdash-sys">
            <p role="status">
              Auto-reminders active, last sync {sync ? formatTime(sync) : 'never'}<br />
              {importMsg || `Reminders sent today: ${remindersSentToday}`}
            </p>
            <div>
              <button type="button" className="tdash-btn" onClick={handleImportQuestionTypes} disabled={importStatus === 'running'} title="Import HSC question types to Firestore (one-time setup)">
                {importStatus === 'running' ? 'Importing…' : 'Import question types'}
              </button>
              <button type="button" className="tdash-btn is-main" onClick={onSendReminders} disabled={isSyncing} title={`${pendingToday} students haven't started today`}>
                <Bell size={17} /> {isSyncing ? 'Sending…' : 'Send reminders now'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
    {/* Outside .tdash so the dashboard's button and text styles do not reach it. */}
    {openHomeworkId && (
      <HomeworkSubmissionViewer
        sessionId={openHomeworkId}
        mode="teacher"
        onClose={() => setOpenHomeworkId(null)}
        onChecked={homework.markChecked}
      />
    )}
    </>
  );
};

export default AdminDashboard;
