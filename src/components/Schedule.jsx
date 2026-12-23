import { notifyHomework } from '../utils/notifyHomework';
import { subscribeScheduleSessions } from '../services/teacherSessions';
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Calendar, Clock, ChevronLeft, ChevronRight, CheckCircle2, Trash2, RotateCcw, X, Save, Check, List, BookOpen, PenLine } from 'lucide-react';
import { db } from '../firebase/config';
import { collection, query, where, doc, updateDoc, deleteDoc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../utils/lessonChanged';
import { makeupAndNotify } from '../services/makeupService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useProfile } from '../context/ProfileContext';
import { motion, AnimatePresence } from 'framer-motion';
import { normalizeSubjectLabel } from '../utils/subjectLabels';
import { normalizeExamEntry, formatExamTime } from '../utils/examCountdown';
import { keyDatesFor, keyDatesOn } from '../utils/nswKeyDates';
import { localCache } from '../services/localCacheService';
import { getCachedSessions } from '../utils/sessionsCache';
import { lessonsOnly } from '../utils/extraHomework';
import { subscribeStudentSessions, fetchStudentSessionsRange, sessionWindowStart } from '../services/studentSessionsService';
import ScheduleLessonModal from './ScheduleLessonModal';
import LessonTopicPicker from './schedule/LessonTopicPicker';
import LessonWorkspace from './LessonWorkspace';
import HomeworkRedo from './homework/HomeworkRedo';
import { toHistoryRow, topicHomeworkStates } from '../utils/homeworkTopicHistory';
import { loadOlderHomeworkRows } from '../services/homeworkTopicHistoryService';
import { mistakesForLesson, MISTAKES_REVIEWED_FIELD } from '../utils/lessonMistakes';
import { getStudentDisplayYear, getAssignedCurriculumTopics } from '../utils/curriculumTopicOptions';
import {
  findPreviousCoveredSession, findNextTopic, splitHomeworkExtra, composeHomework,
} from '../utils/lessonTopics';

const TIME_OPTIONS = [
  '7:00 AM', '7:30 AM', '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM',
  '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'
];

const SESSION_ACCENTS = ['#4f46e5', '#0891b2', '#16a34a', '#db2777', '#ea580c', '#7c3aed'];
const SCHEDULE_STUDENT_PROFILE_CACHE_VERSION = 1;
// Hour row height is computed from the available viewport so the full week
// (8 AM – 12 AM) fits on one screen without vertical scrolling.
const GRID_START_HOUR = 8;
const timeSlots = Array.from({ length: 17 }, (_, i) => i + GRID_START_HOUR); // 8 AM – 12 AM
const MIN_SLOT_H = 32;
const DEFAULT_SLOT_H = 48;
const STUDENT_LIST_CACHE_VERSION = 2;

const formatDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getAdminScheduleWindow = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 14); // Show past 14 days

  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() + 21);

  return {
    startDate: formatDateKey(start),
    endDate: formatDateKey(end),
  };
};

const getSessionAccent = (session) => {
  const key = `${session.subject || ''}${session.studentName || ''}`;
  const sum = key.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
  return SESSION_ACCENTS[sum % SESSION_ACCENTS.length];
};

const getScheduleStudentProfileCacheKey = (studentId) =>
  `schedule-student-profile:v${SCHEDULE_STUDENT_PROFILE_CACHE_VERSION}:${studentId}`;

const getAdminStudentsCacheKey = () => `students:v${STUDENT_LIST_CACHE_VERSION}:admin`;

const getSessionStudentStub = (session = {}) => ({
  id: session.studentId || session.groupStudents?.[0]?.studentId || '',
  name: session.studentName || session.groupStudentNames?.[0] || '',
  email: session.studentEmail || session.groupStudents?.[0]?.email || '',
  assignedYear: session.assignedYear || session.year || session.level,
  assignedCourse: session.assignedCourse || session.course || session.subject,
  assignedChapters: session.assignedChapters || [],
  completedChapters: session.completedChapters || [],
});

const getCachedStudentProfileForSession = (session = {}) => {
  const studentId = session.studentId || session.groupStudents?.[0]?.studentId;
  if (!studentId) return null;

  const directCached = localCache.get(getScheduleStudentProfileCacheKey(studentId));
  if (directCached?.profile) return directCached.profile;

  const listCached = localCache.get(getAdminStudentsCacheKey());
  const students = Array.isArray(listCached?.students) ? listCached.students : [];
  const email = (session.studentEmail || session.groupStudents?.[0]?.email || '').trim().toLowerCase();
  const found = students.find((student) =>
    student.id === studentId || (email && String(student.email || '').trim().toLowerCase() === email)
  );
  if (found) {
    localCache.set(getScheduleStudentProfileCacheKey(studentId), {
      savedAt: Date.now(),
      profile: found,
    });
    return found;
  }

  const stub = getSessionStudentStub(session);
  return stub.id ? stub : null;
};

const buildSessionUpdatePayload = (editData) => ({
  date: editData.date || '',
  startTime: editData.startTime || '',
  endTime: editData.endTime || '',
  learnedTopics: Array.isArray(editData.learnedTopics) ? editData.learnedTopics : [],
  notes: editData.notes || '',
  // Covered topics are the homework; the saved text (emails, weekly report)
  // is those topic lines plus the teacher's optional extra note.
  // A homework the teacher deleted stays deleted when the lesson is saved again (topics would otherwise rebuild it).
  homework: editData.homeworkDeleted ? '' : composeHomework(Array.isArray(editData.learnedTopics) ? editData.learnedTopics : [], editData.homeworkExtra),
  isHomeworkCompleted: Boolean(editData.isHomeworkCompleted),
  attendance: editData.attendance || '',
  homeworkScore: editData.homeworkScore === '' ? null : Number(editData.homeworkScore),
  homeworkTotal: editData.homeworkTotal === '' ? null : Number(editData.homeworkTotal),
  reminderSent: false,
  updatedAt: new Date().toISOString()
});

const addDaysToDateKey = (dateKey, days) => {
  const date = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  date.setDate(date.getDate() + days);
  return formatDateKey(date);
};

const getNextStudentSessionDate = (sessionDocs, studentId, afterDate, dateShiftDays = 0) => {
  const nextSession = sessionDocs
    .map((sessionDoc) => sessionDoc.data())
    .filter((session) => session.studentId === studentId && (session.date || '') > (afterDate || ''))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];
  return nextSession ? addDaysToDateKey(nextSession.date, dateShiftDays) : '';
};

// On an iPad (or any flaky connection) a Firestore read/write can wait forever for the server. Reads give up after
// `ms`; a write that is not acknowledged in time stays queued on the device (Firestore keeps it and sends it when the
// connection returns), so the screen reports it instead of sitting on "Saving..." (2026-11).
const READ_TIMEOUT_MS = 8000;
const WRITE_ACK_MS = 10000;
const readWithin = (promise, ms = READ_TIMEOUT_MS) => Promise.race([
  promise,
  new Promise((_, reject) => { setTimeout(() => reject(new Error('read timed out')), ms); }),
]);
const QUEUED = Symbol('queued');
const writeWithin = (promise, ms = WRITE_ACK_MS) => Promise.race([
  promise,
  new Promise((resolve) => { setTimeout(() => resolve(QUEUED), ms); }),
]);

const getDateShiftDays = (fromDateKey, toDateKey) => {
  const fromDate = new Date(`${fromDateKey}T12:00:00`);
  const toDate = new Date(`${toDateKey}T12:00:00`);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) return 0;
  return Math.round((toDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000));
};

const stripHtml = (value = '') => String(value).replace(/[<>&]/g, (char) => ({
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;'
}[char]));


const formatLearnedTopics = (topics = []) => topics
  .map(topic => topic?.label || topic?.title || topic?.id)
  .filter(Boolean);

const buildScheduleUpdateMessage = (session, updatePayload) => {
  const subjectLabel = normalizeSubjectLabel(session.subject || 'lesson');
  const learned = formatLearnedTopics(updatePayload.learnedTopics);
  const lines = [
    `Your ${subjectLabel} session has been updated.`,
    '',
    `Date: ${updatePayload.date}`,
    `Time: ${updatePayload.startTime} - ${updatePayload.endTime}`,
  ];
  if (learned.length > 0) {
    lines.push('', 'Today we covered:', ...learned.map(item => `- ${item}`));
  }
  if (updatePayload.notes) lines.push('', 'Notes:', updatePayload.notes);
  if (updatePayload.homework) lines.push('', 'Homework:', updatePayload.homework);
  return lines.join('\n');
};

const buildScheduleUpdateHtml = (session, updatePayload) => {
  const subjectLabel = stripHtml(normalizeSubjectLabel(session.subject || 'lesson'));
  const learned = formatLearnedTopics(updatePayload.learnedTopics);
  return `
    <p style="margin:0 0 16px;">Your <strong>${subjectLabel}</strong> session has been updated.</p>
    <div style="margin:0 0 18px; padding:14px 16px; border-radius:14px; background:var(--clay-inset, #eef2ff); color:#312e81; font-weight:800;">
      ${stripHtml(updatePayload.date)} · ${stripHtml(updatePayload.startTime)} - ${stripHtml(updatePayload.endTime)}
    </div>
    ${learned.length ? `<h3 style="margin:18px 0 8px; color:#1e1b4b;">Today we covered</h3><ul style="margin:0 0 16px; padding-left:20px;">${learned.map(item => `<li>${stripHtml(item)}</li>`).join('')}</ul>` : ''}
    ${updatePayload.notes ? `<h3 style="margin:18px 0 8px; color:#1e1b4b;">Notes</h3><p style="white-space:pre-wrap; margin:0 0 16px;">${stripHtml(updatePayload.notes)}</p>` : ''}
    ${updatePayload.homework ? `<h3 style="margin:18px 0 8px; color:#1e1b4b;">Homework</h3><p style="white-space:pre-wrap; margin:0;">${stripHtml(updatePayload.homework)}</p>` : ''}
  `;
};

const Schedule = ({ students = [] }) => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const { profile } = useProfile();
  const [sessions, setSessions] = useState([]);

  // Exam dates set on the Study Planner (see examCountdown.js), grouped by
  // date string — student's own view only, an admin has no single "my
  // subjects" to show here. Not real `sessions` docs; rendered as extra
  // read-only blocks on top of the grid.
  const examsByDate = useMemo(() => {
    if (isAdmin) return {};
    const map = {};
    Object.entries(profile?.studySubjectExamDates || {}).forEach(([subject, raw]) => {
      const entry = normalizeExamEntry(raw);
      if (!entry?.date) return;
      (map[entry.date] ||= []).push({ subject, entry });
    });
    return map;
  }, [isAdmin, profile?.studySubjectExamDates]);
  // NSW test dates: the teacher sees all of them, a student the ones for their year.
  const keyDates = useMemo(() => (isAdmin ? keyDatesFor(null) : profile ? keyDatesFor(profile) : []), [isAdmin, profile]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [lessonSession, setLessonSession] = useState(null);   // the lesson screen (PDF + notes) for this session
  // "Check the mistake": earlier homework's ✗ / ½ questions, redone together in this lesson.
  const [mistakeReview, setMistakeReview] = useState(null);   // { item, studentId, studentName }
  // The red "now" line on today's column: moves once a minute.
  const [nowTick, setNowTick] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') setNowTick(new Date()); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const gridBodyRef = useRef(null);
  // Student view: the shared listener covers the last ~90 days + upcoming lessons; weeks the student scrolls back
  // to before that are read once on demand and merged in (keyed by week start).
  const studentWindowDocsRef = useRef([]);
  const olderStudentWeeksRef = useRef(new Map()); // weekStart → sessions[] (null while loading)
  const [slotH, setSlotH] = useState(DEFAULT_SLOT_H);
  const [editData, setEditData] = useState({
    notes: '',
    homework: '',
    isHomeworkCompleted: false,
    attendance: '',
    homeworkScore: '',
    homeworkTotal: '',
    startTime: '',
    endTime: '',
    date: '',
    learnedTopics: []
  });
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [studentProfileCache, setStudentProfileCache] = useState({});

  // ── Handle Resize ──────────────────────────────────────────────────────────
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fit the full day range (all timeSlots) into the visible calendar body so
  // the week grid doesn't need vertical scrolling on a normal desktop window.
  useEffect(() => {
    if (isMobile) return undefined;
    const el = gridBodyRef.current;
    if (!el) return undefined;

    const measure = () => {
      const available = el.clientHeight;
      if (available <= 0) return;
      const next = Math.max(MIN_SLOT_H, Math.floor(available / timeSlots.length));
      setSlotH((prev) => (prev === next ? prev : next));
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isMobile, loading]);

  // ── Fetch sessions from Firestore ──────────────────────────────────────────
  // Students: hydrate from localCache first (instant UI, 0 reads), then keep a
  // single onSnapshot. Snapshot only bills again when docs actually change.
  // P1: pause the listener while the tab is hidden (resume on visible).
  useEffect(() => {
    if (!user?.uid) return undefined;

    let unsub1 = () => {};
    let cancelled = false;

    const sortSessions = (docs) => docs.sort((a, b) => {
      const dateA = a.date || '';
      const dateB = b.date || '';
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      return parseTime(a.startTime) - parseTime(b.startTime);
    });

    const attach = () => {
      unsub1();
      unsub1 = () => {};
      if (cancelled || document.visibilityState === 'hidden') return;

      if (isAdmin) {
        // Shared with the Class page (services/teacherSessions).
        unsub1 = subscribeScheduleSessions(({ docs }) => {
          setSessions(sortSessions([...docs]));
          setLoading(false);
        }, () => setLoading(false));
      } else {
        const cached = getCachedSessions(user.uid);
        if (cached?.sessions?.length) {
          setSessions(sortSessions([...cached.sessions]));
          setLoading(false);
        }

        // Shared, date-windowed listener (services/studentSessionsService) — it also refreshes the sessions cache.
        unsub1 = subscribeStudentSessions(user.uid, (all) => {
          const docs = lessonsOnly(all);
          studentWindowDocsRef.current = docs;
          const byId = new Map();
          olderStudentWeeksRef.current.forEach((week) => (week || []).forEach((d) => byId.set(d.id, d)));
          docs.forEach((d) => byId.set(d.id, d));
          setSessions(sortSessions([...byId.values()]));
          setLoading(false);
        }, (err) => {
          console.error('Firestore session query error:', err);
          setLoading(false);
        });
      }
    };

    attach();
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        unsub1();
        unsub1 = () => {};
      } else {
        attach();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      unsub1();
    };
  }, [user?.uid, isAdmin]);

  // From the sessions already loaded (homeworkMarks) — no extra reads.
  const selectedStudents = useMemo(() => {
    if (!selectedSession) return [];
    const list = selectedSession.isGroupedClass
      ? (selectedSession.groupStudents || []).map((g) => ({ studentId: g.studentId, studentName: g.studentName }))
      : [{ studentId: selectedSession.studentId, studentName: selectedSession.studentName }];
    return list.filter((s, i, all) => s.studentId && all.findIndex((o) => o.studentId === s.studentId) === i);
  }, [selectedSession]);
  const selectedMistakes = useMemo(() => (
    isAdmin && selectedSession
      ? selectedStudents.flatMap(({ studentId, studentName }) => mistakesForLesson(sessions, { studentId, lessonDate: selectedSession.date })
        .map((item) => ({ item, studentId, studentName })))
      : []
  ), [isAdmin, selectedSession, selectedStudents, sessions]);

  // One write, on that homework's own session: the live session listener then hides the button on every device.
  const markMistakesDone = async ({ item }) => {
    try {
      await updateDoc(doc(db, 'sessions', item.sessionId), { [MISTAKES_REVIEWED_FIELD]: new Date().toISOString(), ...lessonChanged() });
      setMistakeReview(null);
    } catch (err) {
      console.error(err);
      showToast('Could not save. Try again.', 'error');
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const handleOpenDetails = (session) => {
    const cachedProfile = getCachedStudentProfileForSession(session);
    const studentId = session.studentId || session.groupStudents?.[0]?.studentId;
    if (studentId && cachedProfile) {
      setStudentProfileCache(prev => ({ ...prev, [studentId]: cachedProfile }));
    }
    // Fetch latest profile from Firestore in background so assignedChapters
    // reflects any changes the teacher made after the session was created.
    if (studentId) {
      const collections = ['users', 'students'];
      collections.forEach(async (col) => {
        try {
          const snap = await getDoc(doc(db, col, studentId));
          if (snap.exists()) {
            const fresh = { id: snap.id, ...snap.data() };
            setStudentProfileCache(prev => ({ ...prev, [studentId]: fresh }));
            localCache.set(getScheduleStudentProfileCacheKey(studentId), {
              savedAt: Date.now(),
              profile: fresh,
            });
          }
        } catch (_) {}
      });
    }
    setSelectedSession(session);
    setEditData({
      notes: session.notes || '',
      homeworkExtra: splitHomeworkExtra(session.homework, Array.isArray(session.learnedTopics) ? session.learnedTopics : []),
      homeworkDeleted: session.homeworkStatus === 'deleted',
      isHomeworkCompleted: session.isHomeworkCompleted || false,
      attendance: session.attendance || '',
      homeworkScore: session.homeworkScore ?? '',
      homeworkTotal: session.homeworkTotal ?? '',
      startTime: session.startTime || '10:00 AM',
      endTime: session.endTime || '11:30 AM',
      date: session.date || '',
      learnedTopics: Array.isArray(session.learnedTopics) ? session.learnedTopics : []
    });
  };

  const activeStudentProfile = useMemo(() => {
    const studentId = selectedSession?.studentId || selectedSession?.groupStudents?.[0]?.studentId;
    return studentId ? studentProfileCache[studentId] : null;
  }, [selectedSession, studentProfileCache]);

  const curriculumTopicOptions = useMemo(() => (
    activeStudentProfile ? getAssignedCurriculumTopics(activeStudentProfile) : []
  ), [activeStudentProfile]);

  // "Next up": the topic after the furthest one covered in this student's
  // previous lesson (sessions are already in memory — no reads).
  const nextUpTopic = useMemo(() => {
    if (!selectedSession || curriculumTopicOptions.length === 0) return null;
    const prev = findPreviousCoveredSession(sessions, selectedSession);
    const picked = new Set((editData.learnedTopics || []).map((t) => t.id));
    return prev ? findNextTopic(curriculumTopicOptions, prev.learnedTopics, picked) : null;
  }, [selectedSession, sessions, curriculumTopicOptions, editData.learnedTopics]);

  // Topics this student was already given as homework (picker colours). Lessons in the schedule's own window are
  // live in memory; older ones are read once per student and then kept on the device (homeworkTopicHistoryService).
  const [olderHwRows, setOlderHwRows] = useState({ studentId: '', rows: [] });
  const hwStudentId = isAdmin ? (selectedSession?.studentId || '') : '';
  useEffect(() => {
    if (!hwStudentId) return undefined;
    let cancelled = false;
    const { startDate } = getAdminScheduleWindow();
    const from = new Date(); from.setDate(from.getDate() - 180);
    const until = new Date(`${startDate}T12:00:00`); until.setDate(until.getDate() - 1);
    loadOlderHomeworkRows(hwStudentId, formatDateKey(from), formatDateKey(until))
      .then((rows) => { if (!cancelled) setOlderHwRows({ studentId: hwStudentId, rows }); })
      .catch((err) => console.warn('Homework topic history unavailable:', err?.code || err?.message || err));
    return () => { cancelled = true; };
  }, [hwStudentId]);
  const topicHwStates = useMemo(() => {
    if (!hwStudentId) return {};
    const older = olderHwRows.studentId === hwStudentId ? olderHwRows.rows : [];
    const live = sessions.filter((s) => s.studentId === hwStudentId).map(toHistoryRow);
    return topicHomeworkStates([...older, ...live], { excludeSessionId: selectedSession?.id || '', today: formatDateKey(new Date()) });
  }, [hwStudentId, olderHwRows, sessions, selectedSession?.id]);

  const toggleLearnedTopic = (topic) => {
    setEditData(prev => {
      const current = Array.isArray(prev.learnedTopics) ? prev.learnedTopics : [];
      const exists = current.some(item => item.id === topic.id);
      return {
        ...prev,
        learnedTopics: exists
          ? current.filter(item => item.id !== topic.id)
          : [...current, topic],
      };
    });
  };

  const [deleteChoiceOpen, setDeleteChoiceOpen] = useState(null);
  const [saveChoiceOpen, setSaveChoiceOpen] = useState(null);
  const [showAllAgenda, setShowAllAgenda] = useState(false);

  // ── Save/Update session ──────────────────────────────────────────────────
  const handleSaveDetails = async (choice = 'single') => {
    if (!selectedSession || !isAdmin) return;
    setIsSaving(true);
    // Firestore calls wait forever when the connection or write quota stalls; never leave the button on "Saving..." for good.
    const stuckTimer = window.setTimeout(() => {
      setIsSaving(false);
      showToast('Still waiting for the server. Check the connection and that the change shows on the lesson, then try again.', 'error');
    }, 20000);
    try {
      const updatePayload = buildSessionUpdatePayload(editData);
      let homeworkChanged = false;
      let homeworkWasAlreadyAssigned = false;
      let writeQueued = false;
      // The sessions already on screen stand in for a read: same documents, no wait on the server.
      const asDocs = (list) => list.map((item) => ({ id: item.id, ref: doc(db, 'sessions', item.id), data: () => item }));
      const sendWrite = async (promise) => {
        const result = await writeWithin(promise);
        if (result === QUEUED) {
          writeQueued = true;
          promise.catch((err) => {
            console.error('Queued session update failed:', err);
            showToast('The lesson update could not be saved. Please try again.', 'error');
          });
        }
      };

      if (choice === 'single') {
        if (selectedSession.groupId) {
          // A group lesson is stored as one session document per student. Save
          // this lesson instance to every member, while leaving future lessons
          // in the recurring series untouched.
          const groupSnap = { docs: asDocs(sessions.filter((item) => item.groupId === selectedSession.groupId)) };
          const instanceDocs = groupSnap.docs.filter(
            (sessionDoc) => (sessionDoc.data().date || '') === selectedSession.date
          );
          homeworkChanged = instanceDocs.some(
            (sessionDoc) => (sessionDoc.data().homework || '') !== updatePayload.homework
          );
          homeworkWasAlreadyAssigned = instanceDocs.some(
            (sessionDoc) => Boolean(sessionDoc.data().homework)
          );

          if (instanceDocs.length === 0) {
            homeworkChanged = (selectedSession.homework || '') !== updatePayload.homework;
            homeworkWasAlreadyAssigned = Boolean(selectedSession.homework);
            const studentSnap = selectedSession.studentId
              ? { docs: asDocs(sessions.filter((item) => item.studentId === selectedSession.studentId)) }
              : null;
            const nextDate = studentSnap
              ? getNextStudentSessionDate(studentSnap.docs, selectedSession.studentId, selectedSession.date)
              : '';
            await sendWrite(updateDoc(doc(db, 'sessions', selectedSession.id), {
              ...updatePayload,
              homeworkDueDate: updatePayload.homework ? nextDate : '', ...lessonChanged(),
            }));
          } else {
            const batch = writeBatch(db);
            instanceDocs.forEach((sessionDoc) => batch.update(sessionDoc.ref, {
              ...updatePayload,
              homeworkDueDate: updatePayload.homework
                ? getNextStudentSessionDate(groupSnap.docs, sessionDoc.data().studentId, selectedSession.date)
                : '',
              ...lessonChanged(),
            }));
            await sendWrite(batch.commit());
          }
        } else {
          homeworkChanged = (selectedSession.homework || '') !== updatePayload.homework;
          homeworkWasAlreadyAssigned = Boolean(selectedSession.homework);
          const studentSnap = selectedSession.studentId
            ? { docs: asDocs(sessions.filter((item) => item.studentId === selectedSession.studentId)) }
            : null;
          const nextDate = studentSnap
            ? getNextStudentSessionDate(studentSnap.docs, selectedSession.studentId, selectedSession.date)
            : '';
          await sendWrite(updateDoc(doc(db, 'sessions', selectedSession.id), {
            ...updatePayload,
            homeworkDueDate: updatePayload.homework ? nextDate : '', ...lessonChanged(),
          }));
        }
      } else if (choice === 'series' && selectedSession.groupId) {
        const q = query(collection(db, 'sessions'), where('groupId', '==', selectedSession.groupId));
        const snap = await readWithin(getDocs(q));
        const futureDocs = snap.docs.filter(d => (d.data().date || '') >= selectedSession.date);
        homeworkChanged = futureDocs.some(
          (sessionDoc) => (sessionDoc.data().homework || '') !== updatePayload.homework
        );
        homeworkWasAlreadyAssigned = futureDocs.some(
          (sessionDoc) => Boolean(sessionDoc.data().homework)
        );
        const dateShiftDays = getDateShiftDays(selectedSession.date, updatePayload.date);

        const batch = writeBatch(db);
        futureDocs.forEach(d => {
          const currentDate = d.data().date || selectedSession.date;
          batch.update(d.ref, {
            date: addDaysToDateKey(currentDate, dateShiftDays),
            homeworkDueDate: updatePayload.homework
              ? getNextStudentSessionDate(futureDocs, d.data().studentId, currentDate, dateShiftDays)
              : '',
            startTime: updatePayload.startTime,
            endTime: updatePayload.endTime,
            learnedTopics: updatePayload.learnedTopics,
            notes: updatePayload.notes,
            homework: updatePayload.homework,
            isHomeworkCompleted: updatePayload.isHomeworkCompleted,
            reminderSent: false,
            updatedAt: updatePayload.updatedAt,
            ...lessonChanged(),
          });
        });
        await sendWrite(batch.commit());
      }

      const recipients = selectedSession.isGroupedClass && Array.isArray(selectedSession.groupStudents)
        ? selectedSession.groupStudents
        : [selectedSession];
      const homeworkNotification = homeworkChanged && Boolean(updatePayload.homework);
      const notificationTitle = homeworkNotification
        ? (homeworkWasAlreadyAssigned ? 'Homework updated' : 'New homework assigned')
        : 'Your schedule has been updated';
      const text = homeworkNotification
        ? `${notificationTitle} for your ${normalizeSubjectLabel(selectedSession.subject || 'lesson')} session.\n\nDate: ${updatePayload.date}\nTime: ${updatePayload.startTime} - ${updatePayload.endTime}\n\nHomework:\n${updatePayload.homework}`
        : buildScheduleUpdateMessage(selectedSession, updatePayload);
      const html = homeworkNotification
        ? `<p>${stripHtml(notificationTitle)} for your <strong>${stripHtml(normalizeSubjectLabel(selectedSession.subject || 'lesson'))}</strong> session.</p><p>${stripHtml(updatePayload.date)} · ${stripHtml(updatePayload.startTime)} - ${stripHtml(updatePayload.endTime)}</p><h3 style="margin:18px 0 8px; color:#1e1b4b;">Homework</h3><p style="white-space:pre-wrap; margin:0;">${stripHtml(updatePayload.homework)}</p>`
        : buildScheduleUpdateHtml(selectedSession, updatePayload);
      // Fire update notifications in the background — don't block the save UI
      // on email delivery (Gmail SMTP can take several seconds per message).
      const requests = recipients.map((recipient) => ({
        name: recipient.studentName || selectedSession.studentName || 'Student',
        payload: {
          studentId: recipient.studentId,
          email: recipient.studentEmail || recipient.email || '',
          subject: notificationTitle,
          text,
          html,
          metadata: {
            type: homeworkNotification
              ? (homeworkWasAlreadyAssigned ? 'homework_updated' : 'homework_assigned')
              : 'schedule_update',
            sessionId: recipient.id || selectedSession.id,
            date: updatePayload.date,
            learnedTopics: updatePayload.learnedTopics,
            homework: homeworkNotification ? updatePayload.homework : undefined,
          }
        }
      }));
      if (!homeworkNotification) {
        Promise.allSettled(requests.map(({ payload }) => fetch('/api/send-notif', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }))).then((results) => {
          results
            .filter(result => result.status === 'rejected')
            .forEach(result => console.warn('Schedule update notification failed:', result.reason));
        });
      }

      // The Firestore write is already done — close immediately.
      setSaveChoiceOpen(null);
      setSelectedSession(null);
      showToast(writeQueued ? 'Saved on this device — it will upload when the connection is back.' : 'Changes saved successfully!', writeQueued ? 'info' : 'success');
      // After the save toast, so the delivery result is what stays on screen.
      if (homeworkNotification) notifyHomework(requests, showToast);
    } catch (e) {
      console.error('Failed to update session:', e);
      showToast('Failed to update.', 'error');
    } finally {
      window.clearTimeout(stuckTimer);
      setIsSaving(false);
    }
  };

  // ── Add a student to this group lesson: this lesson only, or every week from this date on. ──
  const [addOpen, setAddOpen] = useState(false);
  const [addId, setAddId] = useState('');
  const [addMode, setAddMode] = useState('once');
  const [addBusy, setAddBusy] = useState(false);
  const studentLabel = (st) => st?.name || st?.displayName || `${st?.firstName || ''} ${st?.lastName || ''}`.trim() || 'Student';
  const handleAddStudent = async () => {
    const st = students.find((x) => x.id === addId);
    const gid = selectedSession?.groupId;
    if (!st || !gid) return;
    setAddBusy(true);
    try {
      const snap = await getDocs(query(collection(db, 'sessions'), where('groupId', '==', gid)));
      const from = selectedSession.date || '';
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const wanted = all.filter((x) => (addMode === 'weekly' ? (x.date || '') >= from : x.date === from));
      if (wanted.some((x) => x.studentId === st.id && x.date === from)) { showToast(`${studentLabel(st)} is already in this lesson.`, 'warning'); setAddBusy(false); return; }
      const name = studentLabel(st);
      const byDate = new Map();
      wanted.forEach((x) => { if (!byDate.has(x.date)) byDate.set(x.date, x); });
      const have = new Set(all.filter((x) => x.studentId === st.id).map((x) => x.date));
      const ops = [];
      wanted.forEach((x) => {
        const names = Array.isArray(x.groupStudentNames) ? x.groupStudentNames : [];
        if (!names.includes(name)) ops.push((b) => b.update(doc(db, 'sessions', x.id), { groupStudentNames: [...names, name], ...lessonChanged() }));
      });
      byDate.forEach((t, date) => {
        if (have.has(date)) return;
        const names = Array.isArray(t.groupStudentNames) ? t.groupStudentNames : [];
        const data = {
          subject: t.subject || 'Maths', date, startTime: t.startTime || '', endTime: t.endTime || '',
          groupId: gid, groupType: t.groupType || 'lesson', recurring: Boolean(t.recurring),
          groupStudentNames: names.includes(name) ? names : [...names, name],
          studentId: st.id, studentName: name, studentEmail: String(st.email || '').toLowerCase(),
          notes: '', homework: '', learnedTopics: t.learnedTopics || [],
          isHomeworkCompleted: false, reminderSent: false, createdAt: new Date().toISOString(),
        };
        ops.push((b) => b.set(doc(collection(db, 'sessions')), { ...data, ...lessonChanged() }));
      });
      for (let i = 0; i < ops.length; i += 400) {
        const b = writeBatch(db);
        ops.slice(i, i + 400).forEach((fn) => fn(b));
        await b.commit();
      }
      showToast(`${name} added${addMode === 'weekly' ? ' every week' : ' for this lesson'}.`, 'success');
      setAddOpen(false); setAddId('');
      setSelectedSession(null);
    } catch (err) {
      console.error(err);
      showToast('Could not add the student.', 'error');
    } finally { setAddBusy(false); }
  };

  // ── Make-up: the lesson goes to the Make-up list, leaves the schedule, and the student is told. ──
  const handleMakeup = (session) => {
    if (!isAdmin) return;
    const others = session.groupId
      ? sessions.filter((x) => x.groupId === session.groupId && x.date === session.date && x.id !== session.id)
      : [];
    makeupAndNotify(session, { others, showToast, onRemoved: () => setSelectedSession(null) });
  };

  // ── Delete session ─────────────────────────────────────────────────────────
  const handleDeleteSession = async (session, choice) => {
    if (!isAdmin) return;
    
    // Add safety check for single deletion
    if (choice === 'single' && !window.confirm('Are you sure you want to delete this session?')) {
      return;
    }
    
    try {
      if (choice === 'single') {
        await deleteDoc(doc(db, 'sessions', session.id));
      } else if (choice === 'series' && session.groupId) {
        const q = query(collection(db, 'sessions'), where('groupId', '==', session.groupId));
        const { getDocs, writeBatch } = await import('firebase/firestore');
        const snap = await getDocs(q);
        const futureDocs = snap.docs.filter(d => (d.data().date || '') >= session.date);

        const batch = writeBatch(db);
        futureDocs.forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      
      setDeleteChoiceOpen(null);
      setSelectedSession(null);
      showToast('Session deleted.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Delete failed.', 'error');
    }
  };

  const weekDays = useMemo(() => {
    const d = new Date(currentDate);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      return date;
    });
  }, [currentDate]);

  const parseTime = useCallback((t) => {
    if (!t) return 0;
    const parts = String(t).toLowerCase().trim().split(/\s+/);
    if (parts.length === 0) return 0;
    
    let timeStr = parts[0];
    let period = parts[1];
    
    // Handle cases like "10:00AM" where there's no space
    if (!period) {
      if (timeStr.endsWith('am')) {
        period = 'am';
        timeStr = timeStr.replace('am', '');
      } else if (timeStr.endsWith('pm')) {
        period = 'pm';
        timeStr = timeStr.replace('pm', '');
      }
    }
    
    const [hStr, mStr] = timeStr.split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr || '0', 10);
    
    if (isNaN(h)) return 0;
    
    if (period === 'pm' && h !== 12) h += 12;
    if (period === 'am' && h === 12) h = 0;
    return h + m / 60;
  }, []);

  // A student scrolled to a week before the shared listener's window → read just that week, once, and merge it in.
  const visibleWeekStart = weekDays[0] ? weekDays[0].toLocaleDateString('en-CA') : '';
  const visibleWeekEnd = weekDays[6] ? weekDays[6].toLocaleDateString('en-CA') : '';
  useEffect(() => {
    if (isAdmin || !user?.uid || !visibleWeekStart) return undefined;
    const older = olderStudentWeeksRef.current;
    if (visibleWeekStart >= sessionWindowStart() || older.has(visibleWeekStart)) return undefined;
    older.set(visibleWeekStart, null);
    fetchStudentSessionsRange(user.uid, visibleWeekStart, visibleWeekEnd)
      .then((all) => {
        const docs = lessonsOnly(all);
        older.set(visibleWeekStart, docs);
        if (docs.length === 0) return;
        const byId = new Map();
        older.forEach((week) => (week || []).forEach((d) => byId.set(d.id, d)));
        studentWindowDocsRef.current.forEach((d) => byId.set(d.id, d));
        setSessions([...byId.values()].sort((x, y) => (x.date || '').localeCompare(y.date || '')
          || parseTime(x.startTime) - parseTime(y.startTime)));
      })
      .catch((err) => {
        older.delete(visibleWeekStart);
        console.warn('[Schedule] older week fetch failed:', err?.code || err);
      });
    return undefined;
  }, [isAdmin, user?.uid, visibleWeekStart, visibleWeekEnd, parseTime]);

  const nowStr = formatDateKey(new Date());
  const upcomingSessions = useMemo(() => {
    return sessions
      .filter(s => s.date >= nowStr)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.startTime) - parseTime(b.startTime);
      });
  }, [sessions, nowStr, parseTime]);

  const selectedWeekSessions = useMemo(() => {
    const weekKeys = new Set(weekDays.map(formatDateKey));
    return sessions
      .filter(s => weekKeys.has(s.date))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return parseTime(a.startTime) - parseTime(b.startTime);
      });
  }, [sessions, weekDays, parseTime]);

  const todaySessions = useMemo(() => {
    return sessions
      .filter(s => s.date === nowStr)
      .sort((a, b) => parseTime(a.startTime) - parseTime(b.startTime));
  }, [sessions, nowStr, parseTime]);

  const weekRangeLabel = useMemo(() => {
    const first = weekDays[0];
    const last = weekDays[6];
    const sameMonth = first.getMonth() === last.getMonth();
    const firstLabel = first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const lastLabel = last.toLocaleDateString('en-US', { month: sameMonth ? undefined : 'short', day: 'numeric' });
    return `${firstLabel} - ${lastLabel}`;
  }, [weekDays]);

  const nextSession = upcomingSessions[0];

  if (loading) return <div className="app-loading"><div className="app-spinner"></div></div>;

  // ── Mobile Agenda List View ──
  const renderListView = () => {
    const displayedSessions = showAllAgenda ? upcomingSessions : upcomingSessions.slice(0, 5);

    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '18px', overflowY: 'auto', paddingBottom: '40px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#64748b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Agenda</p>
          <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#0f172a' }}>Upcoming Classes</h3>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--clay-accent, #6366f1)', fontWeight: 800, background: 'var(--clay-inset, #eef2ff)', padding: '8px 10px', borderRadius: '12px' }}>
          <List size={14} /> {upcomingSessions.length}
        </span>
      </div>
      
      {upcomingSessions.length === 0 ? (
        <div style={{ padding: '44px 20px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '18px', border: '1px solid #e2e8f0' }}>
          <Calendar size={40} style={{ color: '#cbd5e1', marginBottom: '12px' }} />
          <p style={{ margin: 0, color: '#64748b', fontWeight: 600 }}>No upcoming classes found.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {displayedSessions.map((session, idx) => {
            const isFirstOfDate = idx === 0 || displayedSessions[idx-1].date !== session.date;
            const accent = getSessionAccent(session);
            return (
              <React.Fragment key={session.id}>
                {isFirstOfDate && (
                  <div style={{ fontSize: '0.74rem', fontWeight: 900, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: idx === 0 ? 0 : '12px' }}>
                    {new Date(session.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </div>
                )}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => handleOpenDetails(session)}
                  style={{ 
                    backgroundColor: '#fff', 
                    borderRadius: '18px', 
                    padding: '18px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    boxShadow: '0 12px 28px rgba(15,23,42,0.06)',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: `${accent}16`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>
                      {session.studentName?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <div style={{ fontSize: '1.02rem', fontWeight: 900, color: '#0f172a' }}>
                        {Array.isArray(session.groupStudentNames) ? session.groupStudentNames.join(', ') : session.studentName}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 700 }}>{normalizeSubjectLabel(session.subject)}</div>
                    </div>
                  </div>
                  <div style={{ 
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    padding: '8px 10px', 
                    borderRadius: '12px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px',
                    color: '#334155',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    whiteSpace: 'nowrap'
                  }}>
                    <Clock size={16} />
                    {session.startTime}
                  </div>
                </motion.div>
              </React.Fragment>
            );
          })}

          {!showAllAgenda && upcomingSessions.length > 5 && (
            <button 
              onClick={() => setShowAllAgenda(true)}
              style={{ 
                width: '100%', 
                padding: '16px', 
                backgroundColor: '#f1f5f9', 
                border: 'none', 
                borderRadius: '16px', 
                color: 'var(--clay-accent, #6366f1)', 
                fontWeight: 800, 
                fontSize: '0.9rem', 
                cursor: 'pointer',
                marginTop: '12px'
              }}
            >
              Show {upcomingSessions.length - 5} More Classes
            </button>
          )}
        </div>
      )}
    </div>
    );
  };

  // ── Desktop Calendar Grid View ──
  // Hour row height (slotH) is measured so all timeSlots fit the body height.
  const minEventH = Math.max(18, Math.min(28, slotH - 4));
  const eventPad = slotH < 40 ? '4px 6px' : '8px 9px';
  const eventNameSize = slotH < 40 ? '11px' : '12px';

  const renderCalendarView = () => (
    <div style={{ 
      flex: 1, 
      minHeight: 0,
      backgroundColor: '#fff', 
      borderRadius: '18px', 
      border: '1px solid #e2e8f0', 
      display: 'flex', 
      flexDirection: 'column', 
      overflow: 'hidden', 
      boxShadow: '0 18px 45px rgba(15,23,42,0.08)' 
    }}>
      {/* Days header row — kept compact so more room for the hour grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(7, 1fr)', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', flexShrink: 0 }}>
        <div style={{ borderRight: '1px solid #e2e8f0' }} />
        {weekDays.map((day, i) => {
          const isToday = day.toDateString() === new Date().toDateString();
          const dateStr = formatDateKey(day);
          const dayCount = sessions.filter(s => s.date === dateStr).length;
          return (
            <div key={i} style={{ padding: '8px 6px', textAlign: 'center', borderRight: i < 6 ? '1px solid #e2e8f0' : 'none', backgroundColor: isToday ? 'var(--clay-inset, #eef2ff)' : 'transparent' }}>
              <span style={{ display: 'block', fontSize: '10px', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '2px' }}>
                {day.toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: '30px', height: '30px', borderRadius: '10px',
                  fontSize: '0.95rem', fontWeight: 900,
                  backgroundColor: isToday ? 'var(--clay-accent)' : '#fff',
                  color: isToday ? '#fff' : '#334155',
                  border: isToday ? 'none' : '1px solid #e2e8f0',
                  boxShadow: isToday ? '0 8px 18px rgba(79,70,229,0.3)' : 'none'
                }}>
                  {day.getDate()}
                </span>
                {dayCount > 0 && (
                  <span style={{ minWidth: '20px', height: '20px', borderRadius: '999px', background: '#e0f2fe', color: '#0369a1', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 900 }}>
                    {dayCount}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Time grid — sized to fill remaining viewport (no vertical scroll) */}
      <div ref={gridBodyRef} style={{ flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(7, 1fr)', position: 'relative', height: '100%' }}>
          {/* Hour labels */}
          <div style={{ backgroundColor: '#fbfdff', borderRight: '1px solid #e2e8f0' }}>
            {timeSlots.map(h => (
              <div key={h} style={{ height: `${slotH}px`, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', paddingRight: '10px', paddingTop: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 800, color: '#94a3b8', lineHeight: 1 }}>
                  {h === 12 ? '12 PM' : h === 24 || h === 0 ? '12 AM' : h > 12 ? `${h - 12} PM` : `${h} AM`}
                </span>
              </div>
            ))}
          </div>

          {/* Grid background lines */}
          <div style={{ position: 'absolute', left: '64px', right: 0, top: 0, pointerEvents: 'none', zIndex: 1 }}>
            {timeSlots.map(h => (
              <div key={h} style={{ height: `${slotH}px`, borderBottom: '1px solid rgba(226,232,240,0.6)' }} />
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day, di) => {
            const dateStr = formatDateKey(day);
            const daySessions = sessions.filter(s => s.date === dateStr);
            return (
              <div key={di} style={{ position: 'relative', height: `${timeSlots.length * slotH}px`, borderRight: di < 6 ? '1px solid rgba(241,245,249,0.9)' : 'none', background: di % 2 === 0 ? '#fff' : '#fcfdff' }}>
                {(() => {
                  // Group only sessions created as part of the same class.
                  // Matching by time and subject alone can merge unrelated
                  // students and make a single-student lesson look like a group.
                  const groups = daySessions.reduce((acc, s) => {
                    const key = s.groupId
                      ? `${s.groupId}-${s.startTime}-${s.endTime}-${s.subject}`
                      : s.id;
                    if (!acc[key]) acc[key] = [];
                    acc[key].push(s);
                    return acc;
                  }, {});

                  // Two bookings whose time ranges overlap (even partially — e.g. a class
                  // starting mid-way through another) used to render as identical full-width
                  // absolutely-positioned boxes, so the later one fully covered the earlier
                  // one and only a sliver of its header peeked out at the top. Lay out
                  // overlapping bookings side by side instead, like a normal calendar.
                  const items = Object.values(groups).map(group => {
                    const session = group[0];
                    return { group, session, start: parseTime(session.startTime), end: parseTime(session.endTime) };
                  }).sort((a, b) => a.start - b.start || a.end - b.end);

                  // Greedy column assignment: each item takes the first column whose
                  // previous occupant has already ended by this item's start time.
                  const colEnds = []; // colEnds[i] = end time currently occupying column i
                  items.forEach(item => {
                    let col = colEnds.findIndex(end => end <= item.start);
                    if (col === -1) { col = colEnds.length; }
                    colEnds[col] = item.end;
                    item.col = col;
                  });

                  // Cluster contiguous/overlapping items so a narrow event doesn't get
                  // squeezed by a column count that belongs to an unrelated time slot later
                  // in the day — a cluster's width is shared only among its own items.
                  let clusterEnd = -Infinity;
                  const clusters = [];
                  items.forEach(item => {
                    if (item.start >= clusterEnd) { clusters.push({ cols: 0, items: [] }); clusterEnd = -Infinity; }
                    const cluster = clusters[clusters.length - 1];
                    cluster.items.push(item);
                    cluster.cols = Math.max(cluster.cols, item.col + 1);
                    clusterEnd = Math.max(clusterEnd, item.end);
                  });
                  clusters.forEach(cluster => cluster.items.forEach(item => { item.totalCols = cluster.cols; }));

                  return items.map(({ group, session, start, end, col, totalCols }) => {
                    const isGroup = group.length > 1;

                    const top = (start - GRID_START_HOUR) * slotH;
                    const height = Math.max((end - start) * slotH - 3, minEventH);
                    const accent = getSessionAccent(session);
                    const colWidth = 100 / totalCols;

                    return (
                      <div
                        key={session.id}
                        onClick={() => handleOpenDetails(isGroup ? { ...session, isGroupedClass: true, groupStudents: group } : session)}
                        style={{
                          position: 'absolute', top: `${top + 1}px`, height: `${height}px`,
                          left: totalCols > 1 ? `calc(${col * colWidth}% + 4px)` : '4px',
                          right: totalCols > 1 ? `calc(${100 - (col + 1) * colWidth}% + ${col < totalCols - 1 ? 2 : 4}px)` : '4px',
                          backgroundColor: `${accent}14`, borderLeft: `3px solid ${accent}`,
                          borderRadius: '8px', padding: eventPad,
                          cursor: 'pointer', zIndex: 5, overflow: 'hidden',
                          boxShadow: '0 6px 14px rgba(15,23,42,0.07)',
                          transition: 'transform 0.2s',
                          display: 'flex',
                          flexDirection: 'column',
                          minHeight: 0,
                        }}
                        onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                        onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        title={group.map(s => s.studentName).join(', ')}
                      >
                        {/* Everyone here teaches Maths, and the box is small — just the
                            student name(s), no subject label or time. */}
                        <div style={{ fontSize: eventNameSize, fontWeight: 800, color: '#0f172a', lineHeight: '1.2', minHeight: 0, overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                          {group.map((s, i) => {
                            // Short boxes (< ~45px) keep a single truncated line; taller ones
                            // (1hr+ classes) let a long name wrap onto a 2nd line instead of
                            // clipping mid-word, since group lists still need to stay compact.
                            const nameLines = !isGroup && height >= 45 ? 2 : 1;
                            return (
                              <div
                                key={i}
                                style={nameLines === 1
                                  ? { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }
                                  : { display: '-webkit-box', WebkitLineClamp: nameLines, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word' }}
                              >
                                {s.studentName}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  });
                })()}

                {keyDatesOn(keyDates, dateStr).map((event, i) => (
                  <div
                    key={event.key}
                    title={event.title}
                    style={{
                      position: 'absolute', top: `${3 + i * 30}px`, height: '28px', left: '4px', right: '4px',
                      background: 'var(--clay-inset, #eef2ff)', border: '1.5px dashed var(--clay-accent, #6366f1)', borderRadius: '8px', padding: '1px 5px',
                      zIndex: 6, overflow: 'hidden', fontSize: '9px', lineHeight: '11.5px', fontWeight: 900, color: 'var(--clay-accent, #6366f1)',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', wordBreak: 'break-word',
                    }}
                  >
                    {event.title}
                  </div>
                ))}

                {(examsByDate[dateStr] || []).map(({ subject, entry }) => {
                  const [h, m] = entry.time ? entry.time.split(':').map(Number) : [null, null];
                  const hasTime = h != null;
                  const top = hasTime ? (h + m / 60 - GRID_START_HOUR) * slotH : 2;
                  const height = hasTime ? Math.max(slotH * 0.6, minEventH) : 20;
                  return (
                    <div
                      key={`exam-${subject}`}
                      style={{
                        position: 'absolute', top: `${top + 1}px`, height: `${height}px`,
                        left: '4px', right: '4px',
                        background: '#fef2f2', border: '1.5px dashed #ef4444',
                        borderRadius: '8px', padding: '3px 6px',
                        zIndex: 6, overflow: 'hidden',
                        display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 0,
                      }}
                      title={`${normalizeSubjectLabel(subject)} exam${entry.time ? ` · ${formatExamTime(entry)}` : ''}`}
                    >
                      <div style={{ fontSize: '9px', fontWeight: 900, color: '#ef4444', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        📝 {normalizeSubjectLabel(subject)} Exam
                      </div>
                      {entry.time && height >= 30 && (
                        <div style={{ fontSize: '9px', color: '#b91c1c', fontWeight: 800 }}>{formatExamTime(entry)}</div>
                      )}
                    </div>
                  );
                })}

                {dateStr === formatDateKey(nowTick) && (() => {
                  const hour = nowTick.getHours() + nowTick.getMinutes() / 60;
                  if (hour < GRID_START_HOUR || hour > GRID_START_HOUR + timeSlots.length) return null;
                  return (
                    <div aria-label="Current time" style={{ position: 'absolute', left: 0, right: 0, top: `${(hour - GRID_START_HOUR) * slotH}px`, height: 0, zIndex: 8, pointerEvents: 'none' }}>
                      <div style={{ position: 'absolute', left: 0, right: 0, top: -1, height: 2, background: '#ef4444', boxShadow: '0 0 0 1px rgba(255,255,255,0.7)' }} />
                      <div style={{ position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 0 2px #fff' }} />
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="app-page sched-page"
      style={{
        // Fill the shell main pane (100vh shell − 32px top/bottom padding) so the
        // week grid can size hour rows to fit without page scroll.
        height: 'calc(100dvh - 64px)',
        maxHeight: 'calc(100dvh - 64px)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
        gap: '12px',
      }}
    >

      {/* ── Header ── */}
      <div className="app-page__header" style={{ marginBottom: 0, flexShrink: 0 }}>
        <div className="app-page__title">
          <h2>Schedule</h2>
          <p>{weekRangeLabel}{isAdmin && !isMobile ? ` · ${selectedWeekSessions.length} lesson${selectedWeekSessions.length === 1 ? '' : 's'} this week, ${todaySessions.length} today` : ''}</p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
          {!isMobile && !isAdmin && (
            <>
              <div style={{ height: isMobile ? '48px' : '54px', display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '0 20px', boxShadow: '0 4px 15px rgba(15,23,42,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0891b2' }}>
                  <List size={16} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>This Week</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', borderLeft: '1px solid #e2e8f0', paddingLeft: '12px' }}>{selectedWeekSessions.length}</div>
              </div>
              <div style={{ height: isMobile ? '48px' : '54px', display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '0 20px', boxShadow: '0 4px 15px rgba(15,23,42,0.03)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16a34a' }}>
                  <CheckCircle2 size={16} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Today</span>
                </div>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', borderLeft: '1px solid #e2e8f0', paddingLeft: '12px' }}>{todaySessions.length}</div>
              </div>
            </>
          )}

          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#fff', padding: '8px', borderRadius: '18px', border: '1px solid #e2e8f0', boxShadow: '0 12px 30px rgba(15,23,42,0.05)', height: isMobile ? '48px' : 'auto' }}>
            <button
              onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() - (isMobile ? 1 : 7)); setCurrentDate(d); }}
              style={{ background: '#f8fafc', border: 'none', padding: '8px', cursor: 'pointer', borderRadius: '12px', color: '#475569', display: 'flex', alignItems: 'center' }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              style={{ background: 'transparent', border: 'none', padding: '0 14px', cursor: 'pointer', fontWeight: 900, color: '#334155', fontSize: '0.9rem' }}
            >
              Today
            </button>
            <button
              onClick={() => { const d = new Date(currentDate); d.setDate(d.getDate() + (isMobile ? 1 : 7)); setCurrentDate(d); }}
              style={{ background: '#f8fafc', border: 'none', padding: '8px', cursor: 'pointer', borderRadius: '12px', color: '#475569', display: 'flex', alignItems: 'center' }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
          
          {isAdmin && (
            <button 
              type="button"
              className="app-button app-button--primary"
              aria-label="Schedule lesson"
              onClick={() => setShowScheduleModal(true)}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Calendar size={18} /> 
              {!isMobile && <span>Schedule lesson</span>}
            </button>
          )}
        </div>
      </div>

      {/* ── View Switcher ── */}
      {isMobile ? renderListView() : renderCalendarView()}

      {/* ── Session Detail Modal ── */}
      <AnimatePresence>
        {selectedSession && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedSession(null)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)' }}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '480px', 
                backgroundColor: '#fff', 
                borderRadius: '32px', 
                overflow: 'hidden', 
                boxShadow: '0 25px 50px rgba(0,0,0,0.2)',
                maxHeight: '90vh',
                overflowY: 'auto'
              }}
            >
              <div style={{ background: 'var(--clay-accent, #6366f1)', padding: '32px', color: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 6px', fontSize: '1.8rem', fontWeight: 900, fontFamily: 'var(--font-heading)', letterSpacing: '-0.02em' }}>
                      {selectedSession.isGroupedClass 
                        ? 'Group Class' 
                        : (selectedSession.groupStudentNames ? selectedSession.studentName : selectedSession.studentName)}
                    </h3>
                    <p style={{ margin: 0, opacity: 0.9, fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '8px' }}>{normalizeSubjectLabel(selectedSession.subject)}</span>
                      <span style={{ opacity: 0.7 }}>•</span>
                      <span>{selectedSession.date}</span>
                    </p>
                    {isAdmin && (selectedSession.studentId || selectedSession.groupStudents?.some((g) => g.studentId)) && (
                      <button
                        type="button"
                        onClick={() => setLessonSession(selectedSession)}
                        style={{ marginTop: 14, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, border: 0, background: '#fff', color: 'var(--clay-accent, #6366f1)', fontWeight: 900, fontSize: '0.88rem', cursor: 'pointer', boxShadow: '0 6px 16px rgba(15,23,42,0.18)' }}
                      >
                        <BookOpen size={17} /> Open lesson
                      </button>
                    )}
                    {isAdmin && selectedMistakes.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {selectedMistakes.map((m) => {
                          const count = Object.keys(m.item.marks || {}).length;
                          const who = selectedMistakes.some((o) => o.studentId !== m.studentId) ? ` · ${m.studentName || ''}` : '';
                          const when = selectedMistakes.filter((o) => o.studentId === m.studentId).length > 1 ? ` · ${m.item.date}` : '';
                          return (
                            <button
                              key={`${m.studentId}:${m.item.sessionId}`}
                              type="button"
                              onClick={() => setMistakeReview(m)}
                              title={`Homework from ${m.item.date}${m.item.mark ? ` (${m.item.mark})` : ''}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 12, border: 0, background: '#fef2f2', color: '#b91c1c', fontWeight: 900, fontSize: '0.88rem', cursor: 'pointer', boxShadow: '0 6px 16px rgba(15,23,42,0.18)' }}
                            >
                              <PenLine size={17} /> Check the mistake ({count}){who}{when}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    
                    {(selectedSession.isGroupedClass || selectedSession.groupStudentNames) && (
                      <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.8 }}>Students ({selectedSession.isGroupedClass ? selectedSession.groupStudents.length : selectedSession.groupStudentNames.length})</span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          {(selectedSession.isGroupedClass ? selectedSession.groupStudents : []).map((s, i) => (
                            <span 
                              key={i} 
                              style={{ 
                                position: 'relative',
                                padding: '8px 14px', 
                                paddingRight: isAdmin ? '32px' : '14px',
                                background: 'rgba(255,255,255,0.15)', 
                                border: '1px solid rgba(255,255,255,0.25)',
                                borderRadius: '12px', 
                                fontSize: '0.9rem', 
                                fontWeight: 800,
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                            >
                              {s.studentName}
                              {isAdmin && (
                                <button type="button" title="Add to Make-up" aria-label={`Add ${s.studentName} to Make-up`}
                                  onClick={(e) => { e.stopPropagation(); handleMakeup(s); }}
                                  style={{ marginLeft: '8px', background: 'rgba(255,255,255,0.25)', border: 'none', borderRadius: '8px', color: 'white', padding: '3px 8px', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}>
                                  Make-up
                                </button>
                              )}
                              {isAdmin && (
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    if (window.confirm(`Remove ${s.studentName} from this group?`)) {
                                      try {
                                        // 1. Delete this student's specific session document
                                        await deleteDoc(doc(db, 'sessions', s.id));
                                        
                                        // 2. Update the remaining students' groupStudentNames list
                                        const remainingDocs = selectedSession.groupStudents.filter(doc => doc.id !== s.id);
                                        const remainingNames = remainingDocs.map(rd => rd.studentName);
                                        
                                        const { writeBatch } = await import('firebase/firestore');
                                        const batch = writeBatch(db);
                                        remainingDocs.forEach(rd => {
                                          batch.update(doc(db, 'sessions', rd.id), {
                                            groupStudentNames: remainingNames, ...lessonChanged(),
                                          });
                                        });
                                        await batch.commit();
                                        
                                        showToast(`${s.studentName} removed from group.`, 'success');
                                        setSelectedSession(null); // Close modal to refresh view
                                      } catch (err) {
                                        console.error(err);
                                        showToast('Failed to remove student.', 'error');
                                      }
                                    }
                                  }}
                                  style={{
                                    position: 'absolute',
                                    right: '8px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'rgba(0,0,0,0.2)',
                                    border: 'none',
                                    borderRadius: '50%',
                                    width: '18px',
                                    height: '18px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#fff',
                                    padding: 0
                                  }}
                                >
                                  <X size={12} strokeWidth={3} />
                                </button>
                              )}
                            </span>
                          ))}
                          
                          {/* Fallback for legacy data without groupStudents array */}
                          {!selectedSession.isGroupedClass && selectedSession.groupStudentNames && selectedSession.groupStudentNames.map((name, i) => (
                            <span key={i} style={{ padding: '6px 12px', background: 'rgba(255,255,255,0.2)', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 700 }}>{name}</span>
                          ))}
                        </div>
                        {isAdmin && selectedSession.isGroupedClass && selectedSession.groupId && (
                          addOpen ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '14px', padding: '14px' }}>
                              <select value={addId} onChange={(e) => setAddId(e.target.value)}
                                style={{ padding: '10px 12px', borderRadius: '10px', border: 'none', fontWeight: 700, fontSize: '0.9rem', color: '#1e1b4b' }}>
                                <option value="">Choose a student…</option>
                                {students
                                  .filter((st) => !selectedSession.groupStudents.some((g) => g.studentId === st.id))
                                  .sort((a, b) => studentLabel(a).localeCompare(studentLabel(b)))
                                  .map((st) => <option key={st.id} value={st.id}>{studentLabel(st)}</option>)}
                              </select>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {[['once', 'Just this lesson'], ['weekly', 'Every week']].map(([v, label]) => (
                                  <button key={v} type="button" onClick={() => setAddMode(v)}
                                    style={{ padding: '8px 14px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                                      background: addMode === v ? '#fff' : 'rgba(255,255,255,0.2)', color: addMode === v ? 'var(--clay-accent, #6366f1)' : '#fff' }}>
                                    {label}
                                  </button>
                                ))}
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="button" disabled={!addId || addBusy} onClick={handleAddStudent}
                                  style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', fontWeight: 800, fontSize: '0.85rem', cursor: !addId || addBusy ? 'not-allowed' : 'pointer', background: '#fff', color: 'var(--clay-accent, #6366f1)', opacity: !addId || addBusy ? 0.6 : 1 }}>
                                  {addBusy ? 'Adding…' : 'Add student'}
                                </button>
                                <button type="button" onClick={() => { setAddOpen(false); setAddId(''); }}
                                  style={{ padding: '9px 16px', borderRadius: '10px', border: 'none', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button type="button" onClick={() => setAddOpen(true)}
                              style={{ alignSelf: 'flex-start', padding: '8px 14px', borderRadius: '12px', border: '1px dashed rgba(255,255,255,0.6)', background: 'transparent', color: '#fff', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer' }}>
                              + Add student
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => setSelectedSession(null)} 
                    style={{ 
                      background: 'rgba(255,255,255,0.15)', 
                      border: '1px solid rgba(255,255,255,0.2)', 
                      borderRadius: '14px', 
                      width: '40px', 
                      height: '40px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      cursor: 'pointer', 
                      color: '#fff', 
                      marginLeft: '16px',
                      transition: 'all 0.2s'
                    }}
                  >
                    <X size={20} strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Date</label>
                    <input 
                      type="date" 
                      value={editData.date} 
                      disabled={!isAdmin}
                      onChange={e => setEditData({ ...editData, date: e.target.value })}
                      style={{ 
                        width: '100%', 
                        backgroundColor: isAdmin ? '#fff' : '#f8fafc', 
                        border: '2px solid #f1f5f9', 
                        borderRadius: '20px', 
                        padding: '18px', 
                        fontSize: '1.05rem', 
                        fontWeight: 700,
                        color: '#1e1b4b', 
                        outline: 'none', 
                        boxSizing: 'border-box',
                        transition: 'border-color 0.2s'
                      }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Start Time</label>
                      <select 
                        disabled={!isAdmin}
                        value={editData.startTime} 
                        onChange={e => setEditData({ ...editData, startTime: e.target.value })}
                        style={{ width: '100%', backgroundColor: isAdmin ? '#fff' : '#f8fafc', border: '2px solid #f1f5f9', borderRadius: '20px', padding: '18px', fontSize: '1.05rem', fontWeight: 700, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', cursor: isAdmin ? 'pointer' : 'default' }}
                      >
                        {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>End Time</label>
                      <select 
                        disabled={!isAdmin}
                        value={editData.endTime} 
                        onChange={e => setEditData({ ...editData, endTime: e.target.value })}
                        style={{ width: '100%', backgroundColor: isAdmin ? '#fff' : '#f8fafc', border: '2px solid #f1f5f9', borderRadius: '20px', padding: '18px', fontSize: '1.05rem', fontWeight: 700, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box', cursor: isAdmin ? 'pointer' : 'default' }}
                      >
                        {TIME_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Today Covered</label>
                  {isAdmin ? (
                    <LessonTopicPicker
                      key={`${selectedSession.id}:${curriculumTopicOptions.length > 0}`}
                      options={curriculumTopicOptions}
                      selected={editData.learnedTopics || []}
                      onToggle={toggleLearnedTopic}
                      nextUp={nextUpTopic}
                      homeworkStates={topicHwStates}
                      emptyText={`No assigned curriculum found${activeStudentProfile ? ` for ${getStudentDisplayYear(activeStudentProfile)}` : ''}.`}
                    />
                  ) : (
                    <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '20px', color: '#1e1b4b', fontSize: '1rem', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid #f1f5f9' }}>
                      {Array.isArray(selectedSession.learnedTopics) && selectedSession.learnedTopics.length > 0
                        ? formatLearnedTopics(selectedSession.learnedTopics).map((topicStr, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', lineHeight: 1.5 }}>
                              <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>✅</span>
                              <span style={{ fontWeight: 800, color: '#1e1b4b' }}>{topicStr}</span>
                            </div>
                          ))
                        : <span style={{ color: '#94a3b8', fontWeight: 700 }}>No covered topics recorded for this session.</span>}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Notes</label>
                  {isAdmin
                    ? <textarea rows={3} value={editData.notes} onChange={e => setEditData({ ...editData, notes: e.target.value })} style={{ width: '100%', border: '2px solid #f1f5f9', borderRadius: '20px', padding: '18px', fontSize: '1.05rem', fontWeight: 700, color: '#1e1b4b', outline: 'none', resize: 'none', boxSizing: 'border-box' }} />
                    : <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '20px', color: '#1e1b4b', fontSize: '1.05rem', fontWeight: 700, border: '1px solid #f1f5f9' }}>{selectedSession.notes || 'No notes for this session.'}</div>
                  }
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Homework</label>
                  {isAdmin
                    ? (
                      <div style={{ display: 'grid', gap: '8px' }}>
                        <div style={{ color: '#475569', fontWeight: 700, fontSize: '0.85rem' }}>
                          {(editData.learnedTopics || []).length > 0
                            ? `Today's ${(editData.learnedTopics || []).length === 1 ? 'topic is' : `${(editData.learnedTopics || []).length} topics are`} set as homework (worksheet PDFs).`
                            : 'Pick today’s topics above — they become the homework.'}
                        </div>
                        <textarea
                          rows={1}
                          placeholder="Extra homework note (optional)"
                          value={editData.homeworkExtra || ''}
                          onChange={e => setEditData({ ...editData, homeworkExtra: e.target.value })}
                          style={{ width: '100%', border: '2px solid #f1f5f9', borderRadius: '16px', padding: '12px 14px', fontSize: '0.95rem', fontWeight: 700, color: '#1e1b4b', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                        />
                      </div>
                    )
                    : <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '20px', color: '#1e1b4b', fontSize: '1.05rem', fontWeight: 700, border: '1px solid #f1f5f9' }}>{selectedSession.homework || 'No homework assigned.'}</div>
                  }
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '20px', background: '#f8fafc', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                  <div
                    onClick={() => isAdmin && setEditData({ ...editData, isHomeworkCompleted: !editData.isHomeworkCompleted })}
                    style={{ width: '32px', height: '32px', borderRadius: '10px', border: '2px solid', borderColor: (isAdmin ? editData.isHomeworkCompleted : selectedSession.isHomeworkCompleted) ? '#10b981' : '#cbd5e1', background: (isAdmin ? editData.isHomeworkCompleted : selectedSession.isHomeworkCompleted) ? '#10b981' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', cursor: isAdmin ? 'pointer' : 'default', transition: 'all 0.2s' }}
                  >
                    {(isAdmin ? editData.isHomeworkCompleted : selectedSession.isHomeworkCompleted) && <Check size={18} strokeWidth={3} />}
                  </div>
                  <span style={{ fontWeight: 900, fontSize: '1.05rem', color: '#1e1b4b' }}>Homework Completed</span>
                </div>

                {/* Homework mark — feeds the weekly report */}
                {isAdmin && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Homework Mark</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input
                        type="number" min="0" placeholder="Score"
                        value={editData.homeworkScore}
                        onChange={e => setEditData({ ...editData, homeworkScore: e.target.value })}
                        style={{ flex: 1, border: '2px solid #f1f5f9', borderRadius: '16px', padding: '14px 16px', fontSize: '1rem', fontWeight: 800, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box' }}
                      />
                      <span style={{ fontWeight: 900, color: '#94a3b8' }}>/</span>
                      <input
                        type="number" min="1" placeholder="Out of"
                        value={editData.homeworkTotal}
                        onChange={e => setEditData({ ...editData, homeworkTotal: e.target.value })}
                        style={{ flex: 1, border: '2px solid #f1f5f9', borderRadius: '16px', padding: '14px 16px', fontSize: '1rem', fontWeight: 800, color: '#1e1b4b', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>
                )}

                {/* Attendance — feeds the weekly report */}
                {isAdmin && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '10px' }}>Attendance</label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {[
                        { key: 'attended', label: 'Attended', color: '#10b981' },
                        { key: 'late', label: 'Late', color: '#f59e0b' },
                        { key: 'absent', label: 'Absent', color: '#ef4444' },
                        { key: 'rescheduled', label: 'Rescheduled', color: '#6366f1' },
                        { key: 'cancelled', label: 'Cancelled', color: '#94a3b8' },
                      ].map(opt => {
                        const active = editData.attendance === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setEditData({ ...editData, attendance: active ? '' : opt.key })}
                            style={{
                              padding: '10px 14px', borderRadius: '12px', cursor: 'pointer',
                              fontSize: '0.85rem', fontWeight: 800,
                              border: `2px solid ${active ? opt.color : '#f1f5f9'}`,
                              background: active ? opt.color : '#fff',
                              color: active ? '#fff' : '#64748b',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isAdmin && (
                  <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                    <button 
                      disabled={isSaving}
                      onClick={() => selectedSession.groupId ? setSaveChoiceOpen(selectedSession) : handleSaveDetails('single')} 
                      style={{ flex: 1, backgroundColor: isSaving ? '#94a3b8' : 'var(--clay-accent, #6366f1)', color: '#fff', padding: '18px', borderRadius: '18px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: isSaving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      <Save size={20} /> {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                    {!selectedSession.isGroupedClass && (
                      <button type="button" disabled={isSaving} onClick={() => handleMakeup(selectedSession)} style={{ padding: '18px', backgroundColor: 'var(--clay-inset, #eef2ff)', color: 'var(--clay-accent, #6366f1)', borderRadius: '18px', border: 'none', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px', cursor: isSaving ? 'not-allowed' : 'pointer' }}>
                        <RotateCcw size={18} /> Make-up
                      </button>
                    )}
                    <button disabled={isSaving} onClick={() => selectedSession.groupId ? setDeleteChoiceOpen(selectedSession) : handleDeleteSession(selectedSession, 'single')} style={{ padding: '18px', backgroundColor: '#fff1f2', color: '#f43f5e', borderRadius: '18px', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer' }}>
                      <Trash2 size={20} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Save Confirmation Modal ── */}
      <AnimatePresence>
        {saveChoiceOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSaveChoiceOpen(null)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(8px)' }}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '400px', 
                backgroundColor: '#fff', 
                borderRadius: '32px', 
                padding: '32px', 
                textAlign: 'center',
                boxShadow: '0 25px 50px rgba(0,0,0,0.15)'
              }}
            >
              <div style={{ width: '64px', height: '64px', backgroundColor: 'var(--clay-inset, #eef2ff)', color: 'var(--clay-accent, #6366f1)', borderRadius: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                <Save size={32} />
              </div>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.4rem', fontWeight: 900, color: '#1e1b4b' }}>
                {saveChoiceOpen.isGroupedClass ? 'Update group lesson?' : 'Update recurring lesson?'}
              </h3>
              <p style={{ margin: '0 0 28px', color: '#64748b', fontSize: '0.95rem', lineHeight: 1.5, fontWeight: 500 }}>
                {saveChoiceOpen.isGroupedClass
                  ? 'Choose whether to update this session for all students in the group or the entire future series.'
                  : 'This is a recurring session. Would you like to update only this instance or the entire future series?'}
              </p>
              {(buildSessionUpdatePayload(editData).homework || (editData.learnedTopics || []).length > 0) && (
                <p style={{ margin: '-12px 0 20px', color: '#b45309', background: '#fffbeb', borderRadius: '12px', padding: '10px 12px', fontSize: '0.85rem', lineHeight: 1.4, fontWeight: 700 }}>
                  Homework and topics are lesson-specific. "All future sessions" would copy them onto every later lesson — usually choose "Only this session".
                </p>
              )}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button 
                  onClick={() => handleSaveDetails('single')}
                  style={{ width: '100%', backgroundColor: 'var(--clay-accent, #6366f1)', color: '#fff', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}
                >
                  {saveChoiceOpen.isGroupedClass ? 'This group session only' : 'Only this session'}
                </button>
                <button 
                  onClick={() => handleSaveDetails('series')}
                  style={{ width: '100%', backgroundColor: '#f1f5f9', color: '#334155', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}
                >
                  {saveChoiceOpen.isGroupedClass ? 'This and all future group sessions' : 'This and all future sessions'}
                </button>
                <button 
                  onClick={() => setSaveChoiceOpen(null)}
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#94a3b8', padding: '12px', borderRadius: '16px', border: 'none', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', marginTop: '4px' }}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Delete Confirmation Modal ── */}
      <AnimatePresence>
        {deleteChoiceOpen && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setDeleteChoiceOpen(null)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(8px)' }}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{ 
                position: 'relative', 
                width: '100%', 
                maxWidth: '400px', 
                backgroundColor: '#fff', 
                borderRadius: '32px', 
                padding: '32px', 
                textAlign: 'center',
                boxShadow: '0 25px 50px rgba(0,0,0,0.15)'
              }}
            >
              <div style={{ width: '64px', height: '64px', backgroundColor: '#fff1f2', color: '#f43f5e', borderRadius: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                <Trash2 size={32} />
              </div>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.4rem', fontWeight: 900, color: '#1e1b4b' }}>Delete recurring lesson?</h3>
              <p style={{ margin: '0 0 28px', color: '#64748b', fontSize: '0.95rem', lineHeight: 1.5, fontWeight: 500 }}>
                This is a recurring session. Would you like to delete only this instance or the entire series?
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button 
                  onClick={() => handleDeleteSession(deleteChoiceOpen, 'single')}
                  style={{ width: '100%', backgroundColor: '#f1f5f9', color: '#334155', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}
                >
                  Only this session
                </button>
                <button 
                  onClick={() => handleDeleteSession(deleteChoiceOpen, 'series')}
                  style={{ width: '100%', backgroundColor: '#fff1f2', color: '#f43f5e', padding: '16px', borderRadius: '16px', border: 'none', fontWeight: 800, fontSize: '1rem', cursor: 'pointer' }}
                >
                  This and all future sessions
                </button>
                <button 
                  onClick={() => setDeleteChoiceOpen(null)}
                  style={{ width: '100%', backgroundColor: 'transparent', color: '#94a3b8', padding: '12px', borderRadius: '16px', border: 'none', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', marginTop: '4px' }}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* ── Schedule Lesson Modal ── */}
      <AnimatePresence>
        {showScheduleModal && (
          <ScheduleLessonModal
            isOpen={showScheduleModal}
            onClose={() => setShowScheduleModal(false)}
            students={students}
          />
        )}
      </AnimatePresence>

      {mistakeReview && (
        <HomeworkRedo
          item={mistakeReview.item}
          user={user}
          teacher={{
            studentId: mistakeReview.studentId,
            studentName: mistakeReview.studentName,
            studentProfile: studentProfileCache[mistakeReview.studentId] || null,
            onDone: () => markMistakesDone(mistakeReview),
          }}
          onClose={() => setMistakeReview(null)}
        />
      )}
      {lessonSession && <LessonWorkspace session={lessonSession} sessions={sessions} students={[...Object.values(studentProfileCache), ...students]} onClose={() => setLessonSession(null)} />}
    </div>
  );
};

export default Schedule;
