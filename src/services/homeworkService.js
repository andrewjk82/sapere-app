import { buildCheckedNotification } from '../utils/homeworkMarking';
import { withTimeout, TIMEOUT_MESSAGE } from '../utils/withTimeout';
import { clearHomeworkTopicHistoryCache } from './homeworkTopicHistoryService';
import {
  collection, doc, getDoc, getDocs, query, updateDoc, where, writeBatch, serverTimestamp, deleteField,
} from 'firebase/firestore';
import { db, ADMIN_UID, ADMIN_EMAIL } from '../firebase/config';
import { resizeDataUrlImage } from '../utils/imageResize';
import { createAnswerKeyCache, idbAnswerKeyAdapter } from '../utils/answerKeyCache';
import {
  MAX_HOMEWORK_PAGES, dataUrlBytes, purgeAfterDate, curriculumDocIdsForHomework, buildTopicPdfMap, HOMEWORK_ACTIVE_WINDOW_DAYS, planUploadBatches,
} from '../utils/homework';

const SUBMISSIONS = 'homework_submissions';
const MAX_PAGE_BYTES = 900 * 1024;
const MAX_TOTAL_BYTES = 24 * 1024 * 1024; // all pages together; they are uploaded in several commits

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const toOriginal = async (dataUrl, { squeeze = false } = {}) => {
  let out = squeeze
    ? await resizeDataUrlImage(dataUrl, { maxWidth: 800, maxHeight: 1200, quality: 0.5 })
    : await resizeDataUrlImage(dataUrl, { maxWidth: 960, maxHeight: 1400, quality: 0.72 });
  if (dataUrlBytes(out) > MAX_PAGE_BYTES) {
    out = await resizeDataUrlImage(dataUrl, { maxWidth: 800, maxHeight: 1200, quality: 0.5 });
  }
  if (dataUrlBytes(out) > MAX_PAGE_BYTES) throw new Error('page-too-large');
  return out;
};

const toThumbnail = (dataUrl) => resizeDataUrlImage(dataUrl, { maxWidth: 240, maxHeight: 340, quality: 0.6 });

export const studentDisplayName = (profile, user) => {
  const full = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim();
  return full || profile?.displayName || user?.displayName || user?.email || 'A student';
};

const notifyTeacherHomeworkSubmitted = async ({ uid, studentName, pageCount }) => {
  if (!ADMIN_UID || uid === ADMIN_UID) return;
  const response = await fetch('/api/send-notif', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId: ADMIN_UID,
      email: ADMIN_EMAIL,
      subject: 'Homework submitted',
      text: `${studentName} submitted homework.`,
      metadata: { type: 'homework_submitted', studentId: uid, studentName, pageCount },
    }),
  });
  if (!response.ok) console.warn('[homework] send-notif returned', response.status);
};

export async function submitHomework({ uid, studentName, session, pageRecords, pageImages, onProgress }) {
  const records = (pageRecords || (pageImages || []).map((image) => ({ image })))
    .filter((record) => record?.image);
  if (records.length === 0) throw new Error('empty');
  if (records.length > MAX_HOMEWORK_PAGES) throw new Error('too-many-pages');

  const totalBytes = (list) => list.reduce((sum, img) => sum + dataUrlBytes(img), 0);
  let originals = [];
  for (const record of records) originals.push(await toOriginal(record.image));
  if (totalBytes(originals) > MAX_TOTAL_BYTES) {
    // A very long homework: re-encode every page a little smaller (still readable).
    originals = [];
    for (const record of records) originals.push(await toOriginal(record.image, { squeeze: true }));
    if (totalBytes(originals) > MAX_TOTAL_BYTES) throw new Error('too-large');
  }
  const thumbnails = await Promise.all(records.map((record) => toThumbnail(record.image)));
  const pageTopics = records.map(({ topicId, topicLabel }) => ({
    topicId: topicId || null,
    topicLabel: topicLabel || (topicId ? '' : 'Earlier combined notes'),
  }));

  const subRef = doc(db, SUBMISSIONS, session.id);
  // Firestore never answering (offline, blocked network, stuck local cache) must not leave the student on a spinner:
  // give up with 'network' — the work stays saved on the device and the student can simply submit again.
  // The read only tells us (a) the homework was already checked and (b) how many old pages to delete. Neither is
  // worth failing the submit for: on iPads / blocked Wi-Fi this read is what hung ("Couldn't reach the server")
  // while writes still went through. Without it the rules still refuse a checked submission (→ 'already-checked'),
  // and old pages past the new pageCount are simply ignored by the viewer (fetchSubmissionPages).
  let prevSnap = null;
  try {
    prevSnap = await withTimeout(getDoc(subRef), 6000);
  } catch (err) {
    if (err?.message !== TIMEOUT_MESSAGE && err?.code !== 'unavailable') throw err;
  }
  if (prevSnap?.exists() && prevSnap.data().status === 'checked') throw new Error('already-checked');
  const prevCount = prevSnap?.exists() ? Number(prevSnap.data().pageCount) || 0 : 0;

  const topics = (session.learnedTopics || [])
    .map((t) => ({ id: t?.id || '', label: t?.label || t?.title || t?.id || '' }))
    .filter((t) => t.id);

  // A short homework is ONE batch: pages + submission doc + session flag, so the
  // teacher's list only ever sees complete submissions. A long one is uploaded in
  // several smaller commits; the earlier ones write the submission doc with
  // `uploading: true` (the teacher's list skips it) and only the last commit marks
  // it complete and flags the session. A failed upload therefore never shows up
  // half-done to the teacher — the student just submits again.
  const stale = [];
  for (let i = originals.length; i < prevCount; i += 1) stale.push(i);
  const plan = planUploadBatches(originals.map(dataUrlBytes), stale);

  const commitBatch = async ({ pages, deletes }, isLast) => {
    const batch = writeBatch(db);
    pages.forEach((index) => {
      batch.set(doc(db, SUBMISSIONS, session.id, 'pages', String(index)), {
        image: originals[index],
        index,
        studentId: uid,
        ...pageTopics[index],
      });
    });
    deletes.forEach((index) => batch.delete(doc(db, SUBMISSIONS, session.id, 'pages', String(index))));
    const base = {
      studentId: uid,
      studentName,
      sessionId: session.id,
      sessionDate: session.date || '',
      topics,
      status: 'submitted',
      checkedAt: null,
      pageCount: originals.length,
      originalsDeletedAt: null,
    };
    if (isLast) {
      batch.set(subRef, {
        ...base,
        submittedAt: serverTimestamp(),
        thumbnails,
        pageTopics,
        uploading: false,
      });
      batch.update(doc(db, 'sessions', session.id), {
        homeworkStatus: 'submitted',
        homeworkSubmittedAt: serverTimestamp(),
      });
    } else {
      batch.set(subRef, { ...base, uploading: true });
    }
    try {
      await withTimeout(batch.commit(), 90000);
    } catch (err) {
      if (err?.message === TIMEOUT_MESSAGE) throw new Error('network', { cause: err });
      if (err?.code === 'permission-denied' && !prevSnap) throw new Error('already-checked', { cause: err });
      throw err;
    }
  };

  const commitWithRetry = async (part, isLast) => {
    try {
      await commitBatch(part, isLast);
    } catch (err) {
      if (err?.code !== 'resource-exhausted') throw err;
      await sleep(1500);
      await commitBatch(part, isLast);
    }
  };

  for (let i = 0; i < plan.length; i += 1) {
    onProgress?.({ done: i, total: plan.length });
    await commitWithRetry(plan[i], i === plan.length - 1);
  }
  onProgress?.({ done: plan.length, total: plan.length });

  notifyTeacherHomeworkSubmitted({ uid, studentName, pageCount: originals.length })
    .catch((err) => console.warn('[homework] notify failed (non-fatal):', err?.message || err));

  return {
    originals,
    thumbnails,
    submittedPages: originals.map((image, index) => ({ image, ...pageTopics[index] })),
  };
}

export async function fetchSubmission(sessionId) {
  const snap = await getDoc(doc(db, SUBMISSIONS, sessionId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function fetchSubmissionPages(sessionId, pageCount) {
  const snap = await getDocs(collection(db, SUBMISSIONS, sessionId, 'pages'));
  const limit = Number(pageCount) > 0 ? Number(pageCount) : Infinity;   // leftovers from a longer earlier submit
  return snap.docs
    .map((d) => d.data())
    .filter((p) => (p.index ?? 0) < limit)
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .filter((p) => p.image)
    .map((p) => ({
      image: p.image,
      index: p.index,
      topicId: p.topicId || null,
      topicLabel: p.topicLabel || (p.topicId ? '' : 'Earlier combined notes'),
    }));
}

// Submitted, not yet checked: read from the lesson sessions, not from homework_submissions — those docs carry page
// thumbnails (~170 KB each) and the list only needs names and topics. The session is flagged 'submitted' in the same
// commit that completes the upload, so half-uploaded work never shows. No date window: old unchecked work stays listed.
export async function fetchPendingSubmissions() {
  const snap = await getDocs(query(collection(db, 'sessions'), where('homeworkStatus', '==', 'submitted')));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((a) => a.isHomeworkCompleted !== true)
    .map((a) => ({
      id: a.id,
      studentName: a.studentName || '',
      sessionDate: a.date || '',
      topics: (a.learnedTopics || [])
        .map((t) => ({ id: t?.id || '', label: t?.label || t?.title || t?.id || '' }))
        .filter((t) => t.id),
      submittedAt: a.homeworkSubmittedAt || null,
    }))
    .sort((x, y) => (x.submittedAt?.toMillis?.() || 0) - (y.submittedAt?.toMillis?.() || 0));
}

// Assigned sessions still awaiting completion. Homework can be represented by
// topic selections on older sessions even when the free-text field is empty.
// Only the last ASSIGNMENT_WINDOW_DAYS of sessions are read (a range query on
// `date`), and the result is reused for ASSIGNMENT_CACHE_MS, so reopening the
// dashboard does not re-read it. The old version read every session ever.
const ASSIGNMENT_WINDOW_DAYS = HOMEWORK_ACTIVE_WINDOW_DAYS;
const ASSIGNMENT_CACHE_MS = 10 * 60 * 1000;
let assignmentsCache = null; // { at, list, sessions }
let assignmentsInFlight = null; // the inbox asks for the list twice at once; read the sessions once

const dateKeyDaysAgo = (days) => {
  const d = new Date(Date.now() - days * 86400000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export async function fetchHomeworkAssignments({ force = false } = {}) {
  if (!force && assignmentsCache && Date.now() - assignmentsCache.at < ASSIGNMENT_CACHE_MS) {
    return assignmentsCache.list;
  }
  if (!force && assignmentsInFlight) return assignmentsInFlight;
  assignmentsInFlight = loadHomeworkAssignments().finally(() => { assignmentsInFlight = null; });
  return assignmentsInFlight;
}

async function loadHomeworkAssignments() {
  const snap = await getDocs(query(collection(db, 'sessions'), where('date', '>=', dateKeyDaysAgo(ASSIGNMENT_WINDOW_DAYS))));
  const sessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const assignments = sessions.filter((session) => (
    Boolean(String(session.homework || '').trim())
    || (Array.isArray(session.learnedTopics) && session.learnedTopics.length > 0)
  ));

  const list = assignments
    .filter((assignment) => (
      assignment.homeworkStatus !== 'checked'
      && assignment.isHomeworkCompleted !== true
      && assignment.homeworkStatus !== 'excused'
      && assignment.homeworkStatus !== 'deleted'
    ))
    .map((assignment) => {
      const next = sessions
        .filter((session) => session.studentId === assignment.studentId && (session.date || '') > (assignment.date || ''))
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];
      return {
        ...assignment,
        homeworkDueDate: assignment.homeworkDueDate || next?.date || '',
        displayHomeworkStatus: assignment.homeworkStatus === 'submitted' ? 'Submitted' : 'Awaiting',
      };
    })
    .sort((a, b) => (a.homeworkDueDate || a.date || '').localeCompare(b.homeworkDueDate || b.date || ''));
  assignmentsCache = { at: Date.now(), list, sessions };
  return list;
}

/**
 * Every lesson of the window above, from the same read as the homework list. When that list is a few minutes old, only the
 * lessons `recheckIds(list)` names are read again (one just written up in Class must not still be listed as empty).
 */
export async function fetchDashboardSessions(recheckIds) {
  const reused = Boolean(assignmentsCache) && Date.now() - assignmentsCache.at < ASSIGNMENT_CACHE_MS;
  await fetchHomeworkAssignments();
  const sessions = assignmentsCache?.sessions || [];
  const ids = reused ? recheckIds(sessions) : [];
  if (!ids.length) return sessions;
  const now = new Map((await Promise.all(ids.map((id) => getDoc(doc(db, 'sessions', id))))).map((s) => [s.id, s.exists() ? { id: s.id, ...s.data() } : null]));
  return sessions.map((s) => (now.has(s.id) ? now.get(s.id) : s)).filter(Boolean);
}

// A late lesson record. patches: Map(sessionId → fields), one per student of the lesson, saved together.
export async function saveLessonRecord(patches) {
  const batch = writeBatch(db);
  patches.forEach((fields, id) => batch.update(doc(db, 'sessions', id), { ...fields, classUpdatedAt: serverTimestamp(), updatedAt: new Date().toISOString() }));
  await withTimeout(batch.commit(), 15000);
  clearHomeworkTopicHistoryCache();
  if (assignmentsCache) assignmentsCache = { ...assignmentsCache, sessions: assignmentsCache.sessions.map((s) => (patches.has(s.id) ? { ...s, ...patches.get(s.id) } : s)) };
}

// One write each, no reads: the cached list just drops the card, so the dashboard does not re-read every session.
const closeAssignment = async (sessionId, fields) => {
  await withTimeout(updateDoc(doc(db, 'sessions', sessionId), fields), 15000);
  clearHomeworkTopicHistoryCache();
  if (assignmentsCache) assignmentsCache = { ...assignmentsCache, list: assignmentsCache.list.filter((a) => a.id !== sessionId) };
};

// The student no longer has to do it; it stays in their history as "Excused".
export const excuseHomework = (sessionId) => closeAssignment(sessionId, { homeworkStatus: 'excused' });

// As if it was never assigned. learnedTopics stay: they are also the record of what the lesson covered.
export const deleteHomework = (sessionId) => closeAssignment(sessionId, { homeworkStatus: 'deleted', homework: '', homeworkDueDate: '' });

// `grade` (optional, from the marking panel): { score, total, marks, comment }.
// Stored on the session so the weekly report's Homework Mark and the
// student's history pick it up with no extra reads.
export async function markHomeworkChecked(sessionId, grade = null, notify = null) {
  const gradeFields = {};
  if (grade && grade.total > 0) {
    gradeFields.homeworkScore = grade.score;
    gradeFields.homeworkTotal = grade.total;
    gradeFields.homeworkMarks = grade.marks || {};
  }
  if (grade?.comment?.trim()) gradeFields.homeworkComment = grade.comment.trim();
  const batch = writeBatch(db);
  batch.update(doc(db, SUBMISSIONS, sessionId), {
    status: 'checked',
    checkedAt: serverTimestamp(),
    purgeAfter: purgeAfterDate(new Date()),
  });
  batch.update(doc(db, 'sessions', sessionId), {
    isHomeworkCompleted: true,
    homeworkCompletedAt: new Date().toISOString(),
    homeworkStatus: 'checked',
    ...gradeFields,
  });
  await batch.commit();
  assignmentsCache = null;
  clearHomeworkTopicHistoryCache();
  // Tell the student it is back. Push + in-app only (no email), and never blocks or fails the check.
  if (notify?.studentId) {
    notifyStudentHomeworkChecked({ studentId: notify.studentId, sessionId, topics: notify.topics || [], grade })
      .catch((err) => console.warn('[homework] student notify failed (non-fatal):', err?.message || err));
  }
}

// The teacher hands checked homework back (the student sent it unfinished): it is open again and can be resubmitted.
// The earlier marks stay on the session until the next check overwrites them.
export async function reopenHomework(sessionId, { hasSubmission }) {
  const batch = writeBatch(db);
  if (hasSubmission) {
    batch.update(doc(db, SUBMISSIONS, sessionId), { status: 'submitted', checkedAt: null, purgeAfter: deleteField() });
  }
  batch.update(doc(db, 'sessions', sessionId), {
    isHomeworkCompleted: false,
    homeworkCompletedAt: null,
    homeworkStatus: deleteField(),
  });
  await batch.commit();
  assignmentsCache = null;
  clearHomeworkTopicHistoryCache();
}

const notifyStudentHomeworkChecked = async ({ studentId, sessionId, topics, grade }) => {
  const { subject, text, score } = buildCheckedNotification({ topics, grade });
  const response = await fetch('/api/send-notif', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId,
      skipEmail: true,
      subject,
      text,
      metadata: { type: 'homework_checked', sessionId, ...(score ? { score } : {}) },
    }),
  });
  if (!response.ok) console.warn('[homework] send-notif (student) returned', response.status);
};

// Textbook answer keys (answer_keys/{topicId}, teacher-only). Memory first, then
// the device cache (a key read once is not read again for two weeks), then one
// Firestore read per topic.
const answerKeyCache = new Map();
const persistentAnswerKeys = createAnswerKeyCache(idbAnswerKeyAdapter());
export async function fetchAnswerKeys(topicIds = []) {
  const ids = [...new Set(topicIds.filter(Boolean))];
  await Promise.all(ids.filter((id) => !answerKeyCache.has(id)).map(async (id) => {
    try {
      const saved = await persistentAnswerKeys.get(id);
      if (saved) { answerKeyCache.set(id, saved); return; }
      const snap = await getDoc(doc(db, 'answer_keys', id));
      const data = snap.exists() ? snap.data() : null;
      answerKeyCache.set(id, data);
      persistentAnswerKeys.set(id, data);
    } catch (err) {
      // Not cached, so it is retried next open. Reported as an error rather
      // than "no key" — e.g. permission-denied before the rule is deployed.
      console.warn('[homework] answer key load failed:', id, err?.code || err);
    }
  }));
  return Object.fromEntries(ids.map((id) => [
    id,
    answerKeyCache.has(id) ? answerKeyCache.get(id) : { error: true },
  ]));
}

const PDF_MAP_TIMEOUT_MS = 10000;
const PDF_MAP_STORE_KEY = 'sapere:hwPdfMap';
const readSavedPdfMap = () => {
  try { return JSON.parse(localStorage.getItem(PDF_MAP_STORE_KEY) || '{}') || {}; } catch { return {}; }
};
const savePdfMap = (map) => {
  try { localStorage.setItem(PDF_MAP_STORE_KEY, JSON.stringify({ ...readSavedPdfMap(), ...map })); } catch { /* storage full / blocked */ }
};

// 1–3 reads per homework open. Fetched fresh (not from LearningPath's cache)
// so a PDF the teacher just added shows up immediately. The docs come from the
// homework's own topic ids as well as the profile. A read that fails or gets no
// answer used to be swallowed, so a blocked connection looked like "No worksheet
// for this topic" (2026-11-03, Noah): now the last list this device loaded fills
// in, and if a topic is still missing the error is thrown for the screen to show.
export async function loadTopicPdfMap(profile, topicIds = []) {
  const ids = curriculumDocIdsForHomework(profile, topicIds);
  const results = await Promise.all(ids.map((id) => withTimeout(getDoc(doc(db, 'curriculum', id)), PDF_MAP_TIMEOUT_MS)
    .then((snap) => ({ snap }), (error) => ({ id, error }))));
  const map = buildTopicPdfMap(results.filter((r) => r.snap?.exists()).map((r) => r.snap.data()));
  const failed = results.filter((r) => r.error);
  if (failed.length === 0) {
    savePdfMap(map);
    return map;
  }
  failed.forEach((r) => console.warn('[homework] worksheet list load failed:', r.id, r.error?.code || r.error?.message || r.error));
  const merged = { ...readSavedPdfMap(), ...map };
  if (topicIds.every((id) => merged[id])) return merged;
  const err = failed[0].error;
  throw Object.assign(new Error(err?.message || 'worksheet list load failed'), { code: err?.code || err?.message || 'unknown' });
}
