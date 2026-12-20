import {
  arrayUnion,
  arrayRemove,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  deleteDoc,
} from "firebase/firestore";
import { readChapterIndex } from "./questionIndexService";
import { getQuestionsByIds as cdnByIds } from "./contentLoader";
import { db } from "../firebase/config";
import { CURRICULUM_DATA } from "../constants/curriculumData";
import {
  getQuestionBlueprint,
  getQuestionTargets,
  generateQuestion,
} from "./questionGenerator";
import { localCache } from "./localCacheService";
import { pickPrepAssignment } from "../utils/prepAssignment";
import { canGrade } from "../utils/secretNote";
import { retryOnTimeout, shareInFlight } from "../utils/withTimeout";
import {
  getYearNumber,
  normalizeYearLabel,
  getValidChapterIdsForYears,
} from "../utils/challengeUtils";
import {
  deriveBinaryMathAnswer as deriveSimpleMathAnswer,
  verifyAndRepairGeneratedQuestion,
} from "../utils/generatedAnswerGuard.js";

const DEFAULT_YEAR = "Year 1";
const DEFAULT_CHAPTER_ID = "y1-number";
const DEFAULT_BLUEPRINT = getQuestionBlueprint(DEFAULT_YEAR, DEFAULT_CHAPTER_ID);
const ASSIGNMENT_CACHE_VERSION = 1;

const getDateKey = (date = new Date()) => date.toLocaleDateString("en-CA");

// sync_meta/questions changes at most once a day (the off-peak cron bumps membershipVersion when the published
// question set changes), yet every Daily Practice start and every next-day prep re-read it. Keep the last answer
// for a while, on this device, and never wait long for it: a stale counter only delays a pool rebuild, while a
// read that hangs on bad Wi-Fi used to hold the "Loading…" screen until the 45s timeout.
const SYNC_META_CACHE_KEY = "sync-meta-questions:v1";
const SYNC_META_TTL_MS = 15 * 60 * 1000;
const SYNC_META_READ_TIMEOUT_MS = 6000;
let syncMetaMemo = null; // { data, at }

const readCachedSyncMeta = () => {
  if (syncMetaMemo) return syncMetaMemo;
  const stored = localCache.get(SYNC_META_CACHE_KEY);
  if (stored && typeof stored === "object" && stored.data) syncMetaMemo = stored;
  return syncMetaMemo;
};

export const readQuestionsSyncMeta = async ({ maxAgeMs = SYNC_META_TTL_MS } = {}) => {
  const cached = readCachedSyncMeta();
  if (cached && Date.now() - Number(cached.at || 0) < maxAgeMs) return cached.data;
  try {
    const snap = await Promise.race([
      getDoc(doc(db, "sync_meta", "questions")),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), SYNC_META_READ_TIMEOUT_MS)),
    ]);
    const data = snap?.exists() ? snap.data() : {};
    // Only the version counters are needed — don't park anything else in localStorage.
    const slim = { version: data.version ?? null, membershipVersion: data.membershipVersion ?? null };
    syncMetaMemo = { data: slim, at: Date.now() };
    localCache.set(SYNC_META_CACHE_KEY, syncMetaMemo);
    return slim;
  } catch {
    return cached?.data || {};
  }
};

// Daily assignments are cached per date and were never cleaned up, so a device used for months kept every past
// day's full question set in localStorage. Once that fills the quota, Firestore's multi-tab manager (also
// localStorage-backed) throws an internal assertion and Daily Challenge / Secret Note spin forever.
export const pruneStaleDailyAssignmentCache = (uid, keepDateKeys = [getDateKey()]) => {
  if (typeof window === "undefined" || !uid) return;
  try {
    const keep = new Set(keepDateKeys.map((d) => `sapere-cache:${getDailyAssignmentCacheKey(uid, d)}`));
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith("sapere-cache:daily-assignment:") && !keep.has(k))
      .forEach((k) => window.localStorage.removeItem(k));
  } catch { /* cache only */ }
};

// A Firestore write promise only settles on server acknowledgement — on a stalled connection it never does. The
// persistent cache queues the write and sends it when the connection recovers, so the screen must not wait for it.
const writeInBackground = (promise, label) => {
  Promise.resolve(promise).catch((e) => console.warn(`[dailyAssignment] ${label} write failed (non-fatal):`, e?.code || e));
};

// Recursively strips `undefined` values — Firestore's setDoc/updateDoc reject
// them ("Unsupported field value: undefined"). Generated questions sometimes
// carry undefined optional fields (hint/extras/etc.).
const stripUndefined = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item));
  }
  // Only recurse into plain objects — leave Firestore FieldValue sentinels
  // (e.g. serverTimestamp()), Dates and class instances untouched.
  if (value && typeof value === "object" && value.constructor === Object) {
    const out = {};
    Object.keys(value).forEach((key) => {
      const cleaned = stripUndefined(value[key]);
      if (cleaned !== undefined) out[key] = cleaned;
    });
    return out;
  }
  return value;
};

export const getAssignedChapters = (profile, assignedYear) => {
  if (Array.isArray(profile?.assignedChapters) && profile.assignedChapters.length > 0) {
    return profile.assignedChapters;
  }
  return assignedYear === DEFAULT_YEAR ? [DEFAULT_CHAPTER_ID] : [];
};

// Map every curriculum chapter id → its year label, so a chapter-only daily
// practice selection can still resolve the correct year.
const CHAPTER_YEAR_MAP = (() => {
  const map = {};
  Object.entries(CURRICULUM_DATA).forEach(([yearLabel, yearData]) => {
    const lists = Array.isArray(yearData) ? [yearData] : Object.values(yearData || {});
    lists.forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((chapter) => { if (chapter?.id) map[chapter.id] = yearLabel; });
      }
    });
  });
  return map;
})();

// Builds a stable signature of the inputs that drive Daily Practice question
// generation — i.e. the teacher's Daily Practice Settings (dailyPracticeConfig)
// plus the enrolled-year fallback. When any of these change, the signature
// changes and a previously-generated daily assignment is regenerated.
// NOTE: the Curriculum tab's progress tracking (assignedChapters/assignedTopics)
// is intentionally excluded — it does not affect daily practice.
export const getCurriculumSignature = (studentProfile = {}, membershipVersion) => {
  const rawYear = studentProfile.assignedYear || studentProfile.year || DEFAULT_YEAR;
  const years = (Array.isArray(rawYear)
    ? rawYear
    : String(rawYear).split(",").map((y) => y.trim()).filter(Boolean))
    .map(normalizeYearLabel).filter(Boolean).sort();
  const courses = (Array.isArray(studentProfile.assignedCourse)
    ? studentProfile.assignedCourse
    : [studentProfile.assignedCourse || "Advanced"]).slice().sort();
  const config = studentProfile.dailyPracticeConfig || {};
  const cfgYears = (Array.isArray(config.years) ? config.years : []).map(normalizeYearLabel).filter(Boolean).sort();
  const cfgChapters = (Array.isArray(config.chapters) ? config.chapters : []).slice().sort();
  // membershipVersion is accepted for backwards compatibility but deliberately
  // NOT part of the signature any more. It is a single GLOBAL counter, so
  // folding it in here meant one chapter's edit changed every student's
  // signature and rebuilt every practice_pool. practicePoolService now compares
  // the student's own chapters against their question_index docs instead, which
  // is both precise and strictly fresher (2026-07-29 incident).
  void membershipVersion;
  return JSON.stringify({ years, courses, cfgYears, cfgChapters });
};

const getOptions = (question) => {
  if (!question) return [];
  if (Array.isArray(question.options)) return question.options;
  if (Array.isArray(question.choices)) return question.choices;
  return [];
};

const toAnswerText = (option) => {
  if (option === null || option === undefined) return "";
  if (typeof option === "string" || typeof option === "number") return String(option).trim();
  return String(option.text ?? option.label ?? option.value ?? "").trim();
};

const normalizeText = (value) => String(value ?? "")
  .replace(/\$\$/g, "")
  .replace(/[−–—]/g, "-")
  .replace(/×/g, "x")
  .trim();

const correctQuestionAnswer = (question) => {
  if (!question) return question;
  const guarded = verifyAndRepairGeneratedQuestion(question);
  const expectedAnswer = deriveSimpleMathAnswer(question?.question);
  if (expectedAnswer === null) return guarded;

  const options = getOptions(guarded);
  const repaired = {
    ...guarded,
    solution: guarded.solution || `${normalizeText(question.question).replace(/\?$/, expectedAnswer)}`,
    answer: expectedAnswer,
  };

  if (question?.isManual) {
    const matchingOptionIndex = options.findIndex(
      (option) => toAnswerText(option) === expectedAnswer,
    );
    if (matchingOptionIndex >= 0) {
      return { ...repaired, answer: String(matchingOptionIndex) };
    }
    return {
      ...repaired,
      isManual: false,
      answer: expectedAnswer,
      options: options.length
        ? [expectedAnswer, ...options.filter((option) => toAnswerText(option) !== expectedAnswer)].slice(0, 4)
        : options,
    };
  }

  // AI / procedural: always value form, never option index.
  if (!options.length || options.some((option) => toAnswerText(option) === expectedAnswer)) {
    return { ...repaired, answer: expectedAnswer };
  }

  return {
    ...repaired,
    answer: expectedAnswer,
    options: [expectedAnswer, ...options.filter((option) => toAnswerText(option) !== expectedAnswer)].slice(0, 4),
  };
};

const removeDataUrl = (value) =>
  typeof value === "string" && value.startsWith("data:") && !value.startsWith("data:image/svg+xml")
    ? ""
    : value;

const slimQuestion = (data) => {
  // Seeds/Firestore often store MC keys as `a` (index) without `answer`.
  // Grading + option shuffle only read `answer` — copy `a` across or students
  // who pick the correct choice (e.g. 370.802) are marked wrong.
  let answer = data.answer;
  if (answer === undefined || answer === null || answer === '') {
    if (data.a !== undefined && data.a !== null && data.a !== '') {
      answer = data.a;
    }
  }
  return {
  id: data.id,
  type: data.type || "manual",
  question: data.question || "",
  questionImage: removeDataUrl(data.questionImage || data.imageUrl || ""),
  options: getOptions(data).map((option) => (
    (typeof option === "object" && option !== null)
      ? { ...option, imageUrl: removeDataUrl(option.imageUrl || option.image || "") }
      : String(option)
  )),
  answer,
  a: data.a,
  solution: data.solution || "",
  solutionSteps: Array.isArray(data.solutionSteps) ? data.solutionSteps : [],
  hint: data.hint || "",
  timeLimit: data.timeLimit || 60,
  difficulty: data.difficulty || "manual",
  year: data.year || "",
  chapterId: data.chapterId || "",
  chapterTitle: data.chapterTitle || "",
  topicId: data.topicId || "",
  topicCode: data.topicCode || "",
  topicTitle: data.topicTitle || "",
  topicGroup: data.topicGroup || "",
  graphData: data.graphData || (data.diagram ? { diagram: data.diagram } : null),
  subQuestions: Array.isArray(data.subQuestions) && data.subQuestions.length > 0
    ? data.subQuestions
    : (Array.isArray(data.parts) ? data.parts : []),
  // fill_blank questions carry their per-blank metadata (label + answer)
  // in `blanks`; without this they'd render as a single short-answer.
  blanks: Array.isArray(data.blanks) ? data.blanks : [],
  requiresManualGrading: data.requiresManualGrading === true,
  isManual: data.isManual !== false,
  examPaper: data.examPaper || "",
};
};

// Fisher-Yates — the old `sort(() => Math.random() - 0.5)` is biased and
// leaves much of the input order intact, which (combined with Firestore's
// deterministic default doc-ID ordering) made low-ID questions repeat.
const shuffle = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// assignedChapters is shared storage for both the Curriculum tab's progress
// tracking AND the Daily Calculation / Clock manual-topic picker (calc-*/
// clock-* ids — see DailyChallenge.jsx startCalculationQuiz). Daily Challenge
// ('daily') has its own dedicated flow for those (startCalculationQuiz /
// generateCalculationSet) and must never pull the 'Daily Calculation'
// pseudo-year into its own target pool, regardless of calculationEnabled —
// otherwise calc/clock chapters leak into ordinary daily practice questions.
const isDailyCalcChapterId = (chapterId) =>
  typeof chapterId === "string" && (chapterId.startsWith("calc-") || chapterId.startsWith("clock-"));

const excludeDailyCalcChapters = (chapterIds) =>
  (Array.isArray(chapterIds) ? chapterIds : []).filter((id) => !isDailyCalcChapterId(id));

export const buildDailyTargets = (studentProfile = {}) => {
  const config = studentProfile.dailyPracticeConfig || {};
  const configChapters = excludeDailyCalcChapters(config.chapters);
  const hasConfigYears = Array.isArray(config.years) && config.years.length > 0;
  const hasConfigChapters = configChapters.length > 0;

  // Curriculum-tab chapter assignment — used as fallback when no dailyPracticeConfig is set.
  const curriculumChapters = excludeDailyCalcChapters(studentProfile.assignedChapters);
  const hasCurriculumChapters = curriculumChapters.length > 0;

  let assignedYears;
  if (hasConfigYears || hasConfigChapters) {
    // Union of the wholesale-ticked years and the years the ticked chapters live in.
    // Deriving this from config.years alone meant a chapter ticked inside a year that
    // was not itself ticked never got visited here, so getValidChapterIdsForYears
    // filtered it out and getQuestionTargets replaced it with the whole of the ticked
    // year instead ("Year 11 (All) + y12e1-1..4" → all of Year 11, no Year 12 at all).
    assignedYears = [...new Set([
      ...(hasConfigYears ? config.years : []),
      ...configChapters.map((chapterId) => CHAPTER_YEAR_MAP[chapterId]),
    ].map(normalizeYearLabel).filter(Boolean))];
  } else if (hasCurriculumChapters) {
    // No dailyPracticeConfig set — fall back to curriculum-tab chapter assignment.
    assignedYears = [...new Set(
      curriculumChapters.map((chapterId) => CHAPTER_YEAR_MAP[chapterId]).filter(Boolean),
    )].map(normalizeYearLabel).filter(Boolean);
  }
  // Keep only labels that resolve to a real curriculum year. A profile whose
  // year is a truncated "Y" (someone typing "Year 7" and stopping) normalises
  // to the string "Y" — not empty, so it used to survive as assignedYears:["Y"].
  // getQuestionTargets then silently fell back to a Year-1 target pool while
  // this function still reported ["Y"], so the year-range gate in
  // buildQuestionsForStudent rejected every fetched question → 4 empty top-up
  // rounds + legacy path → "Assignment load timed out" for the student.
  const keepRealYears = (labels) => (labels || []).filter((label) => CURRICULUM_DATA[label]);
  assignedYears = keepRealYears(assignedYears);
  if (assignedYears.length === 0) {
    const rawYear = studentProfile.assignedYear || studentProfile.year || DEFAULT_YEAR;
    assignedYears = keepRealYears((Array.isArray(rawYear)
      ? rawYear
      : String(rawYear).split(",").map((year) => year.trim()).filter(Boolean))
      .map(normalizeYearLabel).filter(Boolean));
  }
  if (assignedYears.length === 0) assignedYears = [DEFAULT_YEAR];

  // Priority: dailyPracticeConfig.chapters → curriculum assignedChapters → all chapters of year.
  //
  // IMPORTANT: dailyPracticeConfig is the source of truth for daily practice.
  // When the teacher set config.years (e.g. "Year 9 (All)") but left
  // config.chapters empty, that explicitly means "all chapters of those years"
  // — we must NOT narrow it down with the Curriculum-tab assignedChapters
  // (which is progress tracking, not a practice scope). Falling back to
  // assignedChapters here used to shrink "Year 9 (All)" down to the 1-2
  // progress-tracked chapters, which could yield an empty target pool and
  // break daily practice entirely. The curriculum-tab fallback therefore only
  // applies when NO dailyPracticeConfig (years or chapters) is set at all.
  const hasDailyConfig = hasConfigYears || hasConfigChapters;
  let assignedChapters = hasConfigChapters
    ? configChapters.slice()
    : hasDailyConfig
      ? [] // config.years only → all chapters of those years
      : hasCurriculumChapters
        ? curriculumChapters.slice()
        : [];

  const assignedTopics = [];

  // Derive courses: include all courses that contain the assigned chapters.
  const assignedCourses = (() => {
    const profileCourses = Array.isArray(studentProfile.assignedCourse)
      ? studentProfile.assignedCourse
      : [studentProfile.assignedCourse || "Advanced"];
    if (assignedChapters.length === 0) return profileCourses;
    // Find which courses in curriculum contain these chapter IDs.
    const chapterSet = new Set(assignedChapters);
    const found = new Set();
    assignedYears.forEach((yr) => {
      const yearData = CURRICULUM_DATA[yr];
      if (!yearData) return;
      if (Array.isArray(yearData)) {
        yearData.forEach((ch) => { if (chapterSet.has(ch.id)) found.add("Standard"); });
      } else {
        Object.entries(yearData).forEach(([course, chapters]) => {
          if (Array.isArray(chapters)) {
            chapters.forEach((ch) => { if (chapterSet.has(ch.id)) found.add(course); });
          }
        });
      }
    });
    if (found.size === 0) return profileCourses;
    // A ticked chapter can sit in a course the profile does not list (a Year 12
    // Extension 1 chapter for a mostly-Advanced student), but a wholesale-ticked year
    // still needs the profile's own courses — deriving courses from the chapters alone
    // dropped every Advanced chapter of a ticked year (Jamie Chan lost all 13 of y11a).
    if (!hasConfigYears) return [...found];
    return [...new Set([...profileCourses, ...found])];
  })();

  const validChapterIds = getValidChapterIdsForYears(assignedYears, assignedCourses);
  assignedChapters = assignedChapters.filter((chapterId) => validChapterIds.has(chapterId));

  const targetPool = getQuestionTargets({
    year: assignedYears,
    course: assignedCourses,
    assignedChapters,
    assignedTopics,
    // Only dailyPracticeConfig distinguishes "whole year" from "these chapters". The
    // curriculum-tab fallback has no whole-year notion, so it keeps the old scoping.
    fullYears: hasDailyConfig ? (hasConfigYears ? config.years : []) : null,
  });
  const targetChapterIds = new Set(targetPool.map((target) => target.chapterId));
  if (targetPool.length === 0) {
    throw new Error("No valid curriculum targets found for this student.");
  }

  return {
    assignedYears,
    assignedCourses,
    assignedChapters,
    assignedTopics,
    targetPool,
    targetChapterIds,
    validChapterIds,
  };
};

const filterManualQuestion = (question, targets) => {
  // ✓ GATE 1: Year metadata is mandatory — reject questions missing it.
  // (Missing year = origin unclear; could be wrongly classified question.)
  if (!question.year) {
    console.warn(`Question ${question.id} missing year metadata — filtered out`);
    return false;
  }

  const qYearNum = getYearNumber(question.year);
  const yearMatches = qYearNum !== null
    && targets.assignedYears.some((year) => getYearNumber(year) === qYearNum);

  if (!yearMatches) {
    console.warn(`Question ${question.id} year="${question.year}" not in assigned years [${targets.assignedYears}] — filtered out`);
    return false;
  }

  const hasAssignedChapters = targets.assignedChapters && targets.assignedChapters.length > 0;
  const hasChapterMetadata = Boolean(question.chapterId);
  const chapterIsValidForYear = hasChapterMetadata && targets.validChapterIds.has(question.chapterId);
  const chapterMatches = hasAssignedChapters
    ? hasChapterMetadata && targets.targetChapterIds.has(question.chapterId)
    : chapterIsValidForYear;

  if (!chapterMatches) {
    console.warn(`Question ${question.id} chapter="${question.chapterId}" not in valid chapters — filtered out`);
    return false;
  }

  return true;
};

const pickBalancedManualQuestions = (manualQuestions, questionCount) => {
  const manualByChapter = shuffle(manualQuestions).reduce((acc, question) => {
    const chapterId = question.chapterId || "unknown";
    if (!acc[chapterId]) acc[chapterId] = [];
    acc[chapterId].push(question);
    return acc;
  }, {});

  Object.keys(manualByChapter).forEach((chapterId) => {
    manualByChapter[chapterId] = shuffle(manualByChapter[chapterId]);
  });

  const selected = [];
  const chapterIds = shuffle(Object.keys(manualByChapter));
  let hasMore = true;
  let roundIdx = 0;

  while (selected.length < questionCount && hasMore) {
    hasMore = false;
    for (const chapterId of chapterIds) {
      if (manualByChapter[chapterId][roundIdx]) {
        selected.push(manualByChapter[chapterId][roundIdx]);
        hasMore = true;
        if (selected.length >= questionCount) break;
      }
    }
    roundIdx += 1;
  }

  return selected;
};

// Chapters the assignment will draw from today.
// All assigned chapters are considered so that questions can be found
// even if they are heavily clustered in only a few chapters.
const pickChaptersToQuery = (targets) => {
  const chaptersByYear = {};
  Array.from(targets.targetChapterIds).forEach((chapterId) => {
    const yr = CHAPTER_YEAR_MAP[chapterId] || "unknown";
    if (!chaptersByYear[yr]) chaptersByYear[yr] = [];
    chaptersByYear[yr].push(chapterId);
  });
  return Object.values(chaptersByYear).flatMap((ids) =>
    shuffle([...ids])
  );
};

// Fetch specific questions by ID from the content build (/content/). Ids it does not
// serve (removed from the bank) are simply absent from the result.
export const fetchQuestionsByIds = async (ids) => (await cdnByIds(ids)).docs;

/**
 * Uniform-random, seen-aware question selection.
 *
 * Per chapter: read the ID index (1 doc), drop IDs the student has already
 * seen, and shuffle the remainder. If a chapter's pool is exhausted the
 * chapter recycles — every ID becomes available again and its seen entries
 * are queued for pruning so the seen doc stays bounded.
 *
 * Candidate IDs are then drawn round-robin across chapters (balanced spread,
 * like the old pickBalancedManualQuestions) with a small over-sample buffer,
 * and only those candidates are fetched.
 */
const fetchManualQuestions = async (targets, { questionCount = 10, recentlySeen = new Set() } = {}) => {
  const chaptersToQuery = pickChaptersToQuery(targets);
  const pruneIds = [];

  const chapterPools = await Promise.all(chaptersToQuery.map(async (chapterId) => {
    const index = await readChapterIndex(chapterId);
    // A chapter with no questions in the content build has nothing to draw.
    if (!index || index.ids.length === 0) return { chapterId, ids: null };
    const all = index.ids;
    let unseen = all.filter((id) => !recentlySeen.has(String(id)));
    if (unseen.length === 0 && all.length > 0) {
      // Whole chapter completed — start a new cycle and prune its seen IDs.
      unseen = all;
      pruneIds.push(...all.filter((id) => recentlySeen.has(String(id))));
    }
    return { chapterId, ids: shuffle(unseen) };
  }));

  // Round-robin draw across chapters with ~50% over-sample so that questions
  // failing the year/chapter filter below can be replaced without re-reading.
  const sampleTarget = Math.min(
    chapterPools.reduce((sum, p) => sum + (p.ids ? p.ids.length : 0), 0),
    Math.ceil(questionCount * 1.5) + 2,
  );
  const candidateIds = [];
  let round = 0;
  let drained = false;
  while (candidateIds.length < sampleTarget && !drained) {
    drained = true;
    for (const pool of shuffle(chapterPools)) {
      if (pool.ids && pool.ids[round]) {
        candidateIds.push(pool.ids[round]);
        drained = false;
        if (candidateIds.length >= sampleTarget) break;
      }
    }
    round += 1;
  }

  // Fetch only the sampled IDs.
  const docs = candidateIds.length ? await fetchQuestionsByIds(candidateIds) : [];
  // Preserve the balanced round-robin order of the sample.
  const orderById = new Map(candidateIds.map((id, i) => [String(id), i]));
  docs.sort((a, b) => (orderById.get(String(a.id)) ?? 0) - (orderById.get(String(b.id)) ?? 0));

  const questions = docs
    .filter((data) => data.isActive !== false)
    .map(slimQuestion)
    .filter((question) => filterManualQuestion(question, targets));

  return { questions, pruneIds };
};

const seenQuestionsRef = (uid) => doc(db, "users", uid, "seen_questions", "current_week");

// Hard cap on seen IDs — prevents unbounded doc growth for high-question years
// (e.g. Y7 ~1,500 questions). Pruning happens naturally per-chapter when a
// chapter pool exhausts, but this cap is a safety-net for slow-cycling pools.
const MAX_SEEN_IDS = 2000;

// Returns the Set of question IDs the student has seen (1 Firestore read).
// Cumulative — entries are pruned per chapter only when that chapter's whole
// pool has been exhausted and recycles, so a student keeps getting NEW
// questions until they've genuinely run out.
const fetchRecentlySeenQuestionIds = async (uid) => {
  const seen = new Set();
  if (!uid) return seen;
  try {
    const snap = await retryOnTimeout(() => getDoc(seenQuestionsRef(uid)));
    if (!snap.exists()) return seen;
    (snap.data().questionIds || []).forEach((id) => seen.add(String(id)));
  } catch {
    // permission denied or network error — skip silently
  }
  return seen;
};

// Call this after each quiz completion to record which questions were seen.
export const updateSeenQuestions = async (uid, questionIds) => {
  if (!uid || !Array.isArray(questionIds) || questionIds.length === 0) return;
  const ids = questionIds.filter(Boolean).map(String);
  if (ids.length === 0) return;
  try {
    // Fast path: arrayUnion (no read required).
    // If the doc is approaching MAX_SEEN_IDS, read + trim before writing so
    // the doc stays bounded. This extra read is rare (only triggers once the
    // student has seen ~1,980+ unique questions without a full chapter cycle).
    const snap = await getDoc(seenQuestionsRef(uid)).catch(() => null);
    const existing = snap?.exists() ? (snap.data().questionIds || []) : [];
    const merged = [...new Set([...existing, ...ids])];
    if (merged.length > MAX_SEEN_IDS) {
      // Keep the most recent MAX_SEEN_IDS entries (tail = newest after arrayUnion ordering).
      const trimmed = merged.slice(merged.length - MAX_SEEN_IDS);
      await setDoc(seenQuestionsRef(uid), {
        questionIds: trimmed,
        updatedAt: serverTimestamp(),
      }, { merge: false });
    } else {
      await setDoc(seenQuestionsRef(uid), {
        questionIds: arrayUnion(...ids),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
  } catch (err) {
    console.warn("updateSeenQuestions failed (non-critical):", err?.code || err);
  }
};

// Removes recycled chapters' IDs so the seen doc stays bounded by the number
// of active questions the student is currently assigned.
const pruneSeenQuestions = async (uid, ids) => {
  if (!uid || !Array.isArray(ids) || ids.length === 0) return;
  try {
    await setDoc(seenQuestionsRef(uid), {
      questionIds: arrayRemove(...ids.map(String)),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (err) {
    console.warn("pruneSeenQuestions failed (non-critical):", err?.code || err);
  }
};

// Stable content hash for generated questions so they get an ID — enabling
// seen-tracking and within-quiz de-duplication for the procedural pool too.
const hashGeneratedQuestion = (question) => {
  const text = `${question?.question || ""}|${question?.answer ?? ""}`;
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) {
    h = ((h << 5) + h + text.charCodeAt(i)) | 0; // djb2
  }
  return `gen-${(h >>> 0).toString(36)}`;
};

const HSC_PAST_PAPER_POOL_REF = doc(db, "sync_meta", "hsc_past_paper_pool");

// Teacher opt-in add-on: draws from a flat pool of every exam:* chapter's
// question ids (rebuildHscPastPaperPool.mjs), independent of the student's
// curriculum chapter assignment. Reuses the same global seen-tracking as the
// main draw so a student doesn't keep re-seeing the same trial-paper question.
const fetchHscPastPaperQuestions = async (uid, count, excludeIds = new Set()) => {
  try {
    const poolSnap = await retryOnTimeout(() => getDoc(HSC_PAST_PAPER_POOL_REF));
    if (!poolSnap.exists()) return [];
    const allIds = poolSnap.data().ids || [];
    if (allIds.length === 0) return [];

    const recentlySeen = await fetchRecentlySeenQuestionIds(uid);
    let candidates = allIds.filter((id) => !excludeIds.has(String(id)) && !recentlySeen.has(String(id)));
    if (candidates.length === 0) {
      // Whole pool seen — recycle (still respects this draw's own excludeIds).
      candidates = allIds.filter((id) => !excludeIds.has(String(id)));
    }
    const picked = shuffle(candidates).slice(0, count);
    if (picked.length === 0) return [];

    const docs = await fetchQuestionsByIds(picked);
    return docs
      .filter((d) => d && d.isActive !== false)
      .map(slimQuestion)
      .map(correctQuestionAnswer);
  } catch (err) {
    console.warn("fetchHscPastPaperQuestions failed (non-critical):", err?.code || err);
    return [];
  }
};

// Year 1-4 banks are thin on multiple choice, so what the pool cannot supply is made procedurally. Year 5+ stay
// bank-only. Adds to `questions` and `usedIds`; returns how many it made.
const addGeneratedQuestions = (targets, questions, usedIds, questionCount) => {
  const generationYears = targets.assignedYears.filter((y) => getYearNumber(y) < 5);
  if (generationYears.length === 0 || questions.length >= questionCount) return 0;
  const need = questionCount - questions.length;
  const difficulties = ["easy", "medium", "hard"];
  const maxAttempts = need * 6 + 6;
  let generatedCount = 0;
  for (let attempt = 0; attempt < maxAttempts && generatedCount < need; attempt += 1) {
    let generated;
    try {
      generated = generateQuestion({
        year: generationYears,
        course: targets.assignedCourses,
        assignedChapters: targets.assignedChapters,
        assignedTopics: targets.assignedTopics,
      }, difficulties[generatedCount % difficulties.length]);
    } catch (err) {
      console.warn("Daily question generation failed:", err?.message || err);
      break;
    }
    const withId = correctQuestionAnswer({ ...generated, id: hashGeneratedQuestion(generated) });
    if (usedIds.has(String(withId.id))) continue;
    usedIds.add(String(withId.id));
    questions.push(withId);
    generatedCount += 1;
  }
  return generatedCount;
};

const buildQuestionsForStudent = async (studentProfile, questionCount, uid, membershipVersion) => {
  const { ensurePracticePool, selectDailyQuestions, pickExtraPoolIds } = await import("./practicePoolService");

  // 1. 풀 초기화 / 커리큘럼·문제집합(add·delete) 변경 감지 (이미 최신이면 1 read만 발생)
  await ensurePracticePool(uid, studentProfile, membershipVersion);

  // 2. 풀에서 균등+약점 보충 알고리즘으로 ID 선택 (1 read)
  // Oversample by +5 so isActive/option filters rarely leave a shortfall.
  const oversampleCount = questionCount + 5;
  const { selectedIds, chapterBreakdown } = await selectDailyQuestions(uid, oversampleCount);

  // 3. 선택된 ID로 실제 문제 내용 fetch (~2 reads)
  const rawDocs = selectedIds.length ? await fetchQuestionsByIds(selectedIds) : [];

  // ID 순서 보존 (selectDailyQuestions가 이미 셔플 완료)
  const orderById = new Map(selectedIds.map((id, i) => [String(id), i]));
  rawDocs.sort((a, b) => (orderById.get(String(a.id)) ?? 0) - (orderById.get(String(b.id)) ?? 0));

  const targets = buildDailyTargets(studentProfile);

  // Year 1-4: seed MCQ only from bank; open-ended skipped; shortfall → generator.
  // Year 5+: all active seed types (short answer allowed); pool top-up only.
  const isPrimaryStudent = targets.assignedYears.some((y) => getYearNumber(y) < 5);

  const passesBankFilter = (d) => {
    if (!d || d.isActive === false) return false;
    if (isPrimaryStudent && !(Array.isArray(d.options) && d.options.length >= 2)) return false;
    return true;
  };

  // ✓ GATE 2: Final year-range validation after fetch — catch misclassified questions
  // from practice_pool rebuild or question_index stale data. Any question outside
  // the assigned year range is rejected, with logging for post-mortem.
  const validateQuestionYear = (q) => {
    if (!q.year) {
      console.warn(`Question ${q.id} missing year — rejected in final gate`);
      return false;
    }
    const qYearNum = getYearNumber(q.year);
    const isInRange = targets.assignedYears.some((y) => getYearNumber(y) === qYearNum);
    if (!isInRange) {
      console.warn(`Question ${q.id} year="${q.year}" outside assigned range [${targets.assignedYears}] — rejected in final gate`);
      return false;
    }
    return true;
  };

  let questions = rawDocs
    .filter(passesBankFilter)
    .filter(validateQuestionYear)  // ← Extra year validation before sliming
    .map(slimQuestion)
    .map(correctQuestionAnswer)
    .slice(0, questionCount);

  // question_index 미구축으로 practicePool이 0개를 반환한 경우 legacy 경로로 폴백.
  if (questions.length === 0) {
    const recentlySeen = await fetchRecentlySeenQuestionIds(uid);
    const { questions: legacyQs, pruneIds } = await fetchManualQuestions(targets, { questionCount, recentlySeen });
    questions = legacyQs
      .filter((q) => !isPrimaryStudent || (Array.isArray(q.options) && q.options.length >= 2))
      .filter(validateQuestionYear)  // ← Year validation on legacy path too
      .map(correctQuestionAnswer);
    if (pruneIds.length > 0) pruneSeenQuestions(uid, pruneIds).catch(() => {});
  }

  // ── Top-up from remaining pool IDs (all years, esp. Year 5–6 seed-only) ──
  // If isActive:false / filter losses left us short, pull more IDs from the
  // practice pool (prefer undone, then recycled) instead of shipping a short quiz.
  const usedIds = new Set(questions.map((q) => String(q.id)).filter(Boolean));
  let poolTopUpCount = 0;
  let topUpRounds = 0;
  while (questions.length < questionCount && topUpRounds < 4) {
    topUpRounds += 1;
    const need = questionCount - questions.length;
    const extraIds = await pickExtraPoolIds(uid, {
      excludeIds: [...usedIds],
      count: need + 8,
    });
    if (!extraIds.length) break;

    const extraDocs = await fetchQuestionsByIds(extraIds);
    let addedThisRound = 0;
    for (const d of extraDocs) {
      if (questions.length >= questionCount) break;
      const sid = String(d?.id || "");
      if (!sid || usedIds.has(sid) || !passesBankFilter(d)) continue;
      const q = correctQuestionAnswer(slimQuestion(d));
      usedIds.add(sid);
      questions.push(q);
      poolTopUpCount += 1;
      addedThisRound += 1;
    }
    // All candidates filtered out → stop to avoid extra reads with no progress.
    if (addedThisRound === 0) break;
  }

  // Top up any remaining shortfall with procedural generation for Year 1–4 only.
  // Year 5+ stay seed-only (pool top-up above is their fill path).
  // Primary (Y1–4) bank is thin on MCQs — without this, students get 0 questions.
  const generatedCount = addGeneratedQuestions(targets, questions, usedIds, questionCount);

  // ── HSC past-paper add-on (teacher-controlled, additive to questionCount) ──
  // These questions live under exam:* chapters, which aren't part of any
  // student's curriculum chapter set, so they never reach the draw above.
  // sync_meta/hsc_past_paper_pool is a flat union of ids across every exam:*
  // chapter (see rebuildHscPastPaperPool.mjs) — no per-question topic mapping
  // needed, unlike the main chapter-based pool.
  let hscPastPaperCount = 0;
  const hscCount = Number(studentProfile?.hscPastPaperCount || 0);
  if (studentProfile?.hscPastPaperEnabled === true && hscCount > 0) {
    const hscQuestions = await fetchHscPastPaperQuestions(uid, hscCount, usedIds);
    questions.push(...hscQuestions);
    hscPastPaperCount = hscQuestions.length;
  }

  return {
    questions: shuffle(questions),
    source: {
      years: targets.assignedYears,
      courses: targets.assignedCourses,
      chapters: Object.keys(chapterBreakdown),
      assignedChapters: targets.assignedChapters,
      assignedTopics: targets.assignedTopics,
      manualQuestionCount: questions.length - generatedCount - hscPastPaperCount,
      generatedQuestionCount: generatedCount,
      poolTopUpCount,
      hscPastPaperCount,
    },
  };
};

export const getDailyAssignmentCacheKey = (uid, dateKey = getDateKey()) =>
  `daily-assignment:v${ASSIGNMENT_CACHE_VERSION}:${uid}:${dateKey}`;

export const createDailyAssignment = async ({
  uid,
  studentProfile,
  dateKey = getDateKey(),
  questionCount,
  generatedBy = "system",
  forceVersion = Date.now(),
  // Caller may already have a fresh sync_meta/questions read (e.g.
  // fetchOrCreateDailyAssignment fetches it to check staleness) — skip the
  // redundant re-read on the hot "first request of the day" path, where every
  // extra sequential round trip eats into the 20s client timeout budget.
  syncData: presetSyncData = null,
}) => {
  if (!uid) throw new Error("Daily assignment requires a user id.");
  const resolvedQuestionCount = Math.max(1, Math.min(50, Number(questionCount || studentProfile?.dailyQuestionCount || 10)));

  // Read question-bank versions FIRST. `version` (content) is stored on the
  // assignment to detect future content edits; `membershipVersion` (add/delete)
  // feeds the practice_pool signature so the pool rebuilds ONLY when the set of
  // question IDs changed — not on every content edit.
  const syncData = presetSyncData || await readQuestionsSyncMeta();
  const questionsVersion = syncData.version || 0;
  const membershipVersion = syncData.membershipVersion ?? questionsVersion;

  const { questions, source } = await buildQuestionsForStudent(studentProfile, resolvedQuestionCount, uid, membershipVersion);

  // Never persist an empty open assignment — readers treat questions:[] as
  // "needs regen" and re-run the full pool/index path on every open (traffic
  // amplifier when bank/filter yields 0 MCQs).
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("No daily assignment questions were generated.");
  }

  const assignment = {
    date: dateKey,
    status: "open",
    version: forceVersion,
    questionCount: questions.length,
    requestedQuestionCount: resolvedQuestionCount,
    curriculumSignature: getCurriculumSignature(studentProfile),
    questionsVersion,
    membershipVersion,       // ← persisted so stale-check can compare correctly
    questionIds: questions.map((question) => question.id).filter(Boolean),
    questions,
    source,
    generatedBy,
    generatedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  };

  const cacheValue = { ...assignment, updatedAt: null, savedAt: Date.now() };
  localCache.set(getDailyAssignmentCacheKey(uid, dateKey), cacheValue);
  writeInBackground(setDoc(doc(db, "users", uid, "daily_assignments", dateKey), stripUndefined(assignment), { merge: false }), "assignment");
  return cacheValue;
};

// ── Extra rounds ─────────────────────────────────────────────────────────────
// A round is built with no Firestore reads beyond the pool document (see pickExtraRoundPoolIds); the questions come
// from the published content files. Only machine-marked questions: extra rounds never add to the teacher's marking.
const extraRoundSeenKey = (uid) => `extra-round-seen:${uid}`;
const extraRoundSeenToday = (uid, dateKey) => {
  const seen = localCache.get(extraRoundSeenKey(uid));
  return seen?.date === dateKey ? seen.ids || [] : [];
};

// Today's questions, tomorrow's prepared set when this device has it, and everything already shown in extra rounds today.
const extraRoundExcludeIds = (uid, dateKey) => [
  ...(localCache.get(getDailyAssignmentCacheKey(uid, dateKey))?.questionIds || []),
  ...(localCache.get(`next-daily-assignment:${uid}`)?.questionIds || []),
  ...extraRoundSeenToday(uid, dateKey),
].map(String);

// `used` collects every id looked at; `accept` can refuse more questions than the usual checks do.
const drawFromPool = async ({ uid, studentProfile, questionCount, used, accept = () => true }) => {
  const { pickExtraRoundPoolIds } = await import("./practicePoolService");
  const targets = buildDailyTargets(studentProfile);
  const years = new Set(targets.assignedYears.map(getYearNumber));
  const isPrimary = targets.assignedYears.some((y) => getYearNumber(y) < 5);
  const usable = (d) => Boolean(d) && d.isActive !== false && Boolean(d.year) && years.has(getYearNumber(d.year))
    && canGrade(d) && (!isPrimary || (Array.isArray(d.options) && d.options.length >= 2));

  const questions = [];
  for (let round = 0; round < 4 && questions.length < questionCount; round += 1) {
    const ids = await pickExtraRoundPoolIds(uid, { excludeIds: [...used], count: questionCount - questions.length + 5 });
    if (ids.length === 0) break;
    ids.forEach((id) => used.add(String(id)));
    const docs = await fetchQuestionsByIds(ids);
    docs.filter(usable).map((d) => correctQuestionAnswer(slimQuestion(d))).filter(accept)
      .slice(0, questionCount - questions.length).forEach((q) => questions.push(q));
  }
  addGeneratedQuestions(targets, questions, used, questionCount);
  return questions;
};

// One Daily Practice set to keep on the device for offline mode (offlineSetsService).
export const buildOfflineSet = async ({ uid, studentProfile, questionCount, excludeIds = [], accept }) => {
  const { ensurePracticePool } = await import("./practicePoolService");
  const sync = await readQuestionsSyncMeta();
  await ensurePracticePool(uid, studentProfile, sync.membershipVersion ?? (sync.version || 0));
  const used = new Set([...extraRoundExcludeIds(uid, getDateKey()), ...excludeIds.map(String)]);
  return shuffle((await drawFromPool({ uid, studentProfile, questionCount, used, accept })).filter(accept));
};

export const buildExtraRound = async ({ uid, studentProfile, questionCount = 10, sessionIds = [] }) => {
  const dateKey = getDateKey();
  const used = new Set([...extraRoundExcludeIds(uid, dateKey), ...sessionIds.map(String)]);
  const questions = await drawFromPool({ uid, studentProfile, questionCount, used });

  localCache.set(extraRoundSeenKey(uid), {
    date: dateKey,
    ids: [...extraRoundSeenToday(uid, dateKey), ...questions.map((q) => String(q.id))],
  });
  return shuffle(questions);
};

export const prepareNextDailyAssignment = async ({
  uid,
  studentProfile,
  questionCount,
}) => {
  if (!uid) throw new Error("Daily assignment prep requires a user id.");
  const resolvedQuestionCount = Math.max(1, Math.min(50, Number(questionCount || studentProfile?.dailyQuestionCount || 10)));
  const syncData = await readQuestionsSyncMeta();
  const questionsVersion = syncData.version || 0;
  const membershipVersion = syncData.membershipVersion ?? questionsVersion;
  const { questions, source } = await buildQuestionsForStudent(studentProfile, resolvedQuestionCount, uid, membershipVersion);

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("No daily assignment questions were generated.");
  }

  const prepAssignment = {
    date: "next_prep",
    status: "prepared",
    version: Date.now(),
    questionCount: questions.length,
    requestedQuestionCount: resolvedQuestionCount,
    // Assignment-level signature is curriculum-only (no version) so it matches
    // the expectedSignature computed in fetchOrCreateDailyAssignment and the
    // prepared assignment is actually reused. Content/membership staleness is
    // handled separately (questionsVersion + practice_pool signature).
    curriculumSignature: getCurriculumSignature(studentProfile),
    questionsVersion,
    membershipVersion,
    questionIds: questions.map((question) => question.id).filter(Boolean),
    questions,
    source,
    generatedBy: "proactive-prep",
    generatedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  };

  // Save to Firestore as 'next_prep'
  await setDoc(doc(db, "users", uid, "daily_assignments", "next_prep"), stripUndefined(prepAssignment), { merge: false });
  
  // Save to Local Cache (use prefix to distinguish from normal cache)
  const cacheValue = { ...prepAssignment, updatedAt: null, savedAt: Date.now() };
  localCache.set(`next-daily-assignment:${uid}`, cacheValue);
  
  return cacheValue;
};

// Starts under way, by student + day + scope. When the 45s start guard gives up, the work behind it is still
// running; a second tap used to start the whole thing again beside it (same reads, two transactions fighting over
// the pool document). It now joins the run already going, so a slow first load carries on instead of starting over.
const assignmentsInFlight = new Map();

export const fetchOrCreateDailyAssignment = (args = {}) => {
  const { uid, studentProfile, dateKey = getDateKey(), questionCount } = args;
  if (!uid) return Promise.reject(new Error("Daily assignment requires a user id."));
  const count = Math.max(1, Math.min(50, Number(questionCount || studentProfile?.dailyQuestionCount || 10)));
  const key = `${uid}|${dateKey}|${count}|${getCurriculumSignature(studentProfile)}`;
  return shareInFlight(assignmentsInFlight, key, () => loadDailyAssignment(args));
};

const loadDailyAssignment = async ({
  uid,
  studentProfile,
  dateKey = getDateKey(),
  questionCount,
}) => {
  const expectedQuestionCount = Math.max(1, Math.min(50, Number(questionCount || studentProfile?.dailyQuestionCount || 10)));
  const expectedSignature = getCurriculumSignature(studentProfile);
  const cacheKey = getDailyAssignmentCacheKey(uid, dateKey);
  const cached = localCache.get(cacheKey);
  pruneStaleDailyAssignmentCache(uid, [dateKey]);

  // Cache-first: today's assignment was already built (or started) on this device for exactly this curriculum
  // and question count → use it, with zero Firestore reads and no network wait. A teacher config change alters
  // the curriculum signature (and StudentDetail drops this cache key), so it still falls through to regenerate.
  if (
    cached
    && cached.date === dateKey
    && Array.isArray(cached.questions)
    && cached.questions.length > 0
    && (
      cached.status === "started"
      || cached.status === "completed"
      || (
        cached.status === "open"
        && Number(cached.requestedQuestionCount || cached.questionCount || 0) === expectedQuestionCount
        && cached.curriculumSignature === expectedSignature
      )
    )
  ) {
    return cached;
  }

  // Fetch the latest question-bank versions so we can detect structural changes.
  // membershipVersion bumps only on question add/delete (pool must rebuild).
  // contentVersion bumps on content edits (solutionSteps, LaTeX etc.) — does NOT
  // trigger assignment regeneration, so editing questions doesn't cost every student a re-gen.
  const [assignmentSnap, syncData] = await Promise.all([
    // Asked again if there is no answer in 8s — a stalled read never recovers by waiting on it.
    retryOnTimeout(() => getDoc(doc(db, "users", uid, "daily_assignments", dateKey))),
    readQuestionsSyncMeta(),
  ]);
  // membershipVersion tracks add/delete only. Prefer it over content `version`
  // so pure text/option edits do not force every open assignment to regenerate
  // (and every practice_pool to rebuild). Fall back to version only for legacy
  // meta docs that never wrote membershipVersion.
  const latestMembershipVersion = syncData.membershipVersion != null
    ? Number(syncData.membershipVersion) || 0
    : (Number(syncData.version) || 0);

  if (assignmentSnap.exists()) {
    const assignment = { id: assignmentSnap.id, ...assignmentSnap.data() };
    const hasQuestions = Array.isArray(assignment.questions) && assignment.questions.length > 0;
    const countMatches = Number(assignment.requestedQuestionCount || assignment.questionCount || 0) === expectedQuestionCount;
    const signatureMatches = assignment.curriculumSignature === expectedSignature;
    // Never overwrite a started or completed assignment.
    const isLocked = assignment.status === "started" || assignment.status === "completed";
    // Only regenerate if the SET of available questions changed (add/delete),
    // NOT when question content (solutionSteps, LaTeX) was edited.
    const assignmentMv = assignment.membershipVersion != null
      ? Number(assignment.membershipVersion) || 0
      : (Number(assignment.questionsVersion) || 0);
    let membershipStale = !isLocked
      && latestMembershipVersion > 0
      && latestMembershipVersion > assignmentMv;

    // The global counter only says "something in the bank changed" — not that
    // it was one of THIS student's chapters. Confirm against their own
    // question_index docs before regenerating: regeneration re-picks questions,
    // so a bump caused by an unrelated chapter used to silently swap out the
    // questions of every student's open assignment (and cost a pool rebuild +
    // question refetch each). Verified: false alarms are the common case —
    // one chapter edit bumps the counter for all 34 students.
    if (membershipStale && hasQuestions && countMatches && signatureMatches) {
      try {
        const { poolMembershipChanged } = await import("./practicePoolService");
        membershipStale = await poolMembershipChanged(uid, studentProfile, latestMembershipVersion);
        if (!membershipStale) {
          // Record the version we cleared so later sessions skip this check.
          setDoc(
            doc(db, "users", uid, "daily_assignments", dateKey),
            { membershipVersion: latestMembershipVersion },
            { merge: true },
          ).catch(() => {});
          assignment.membershipVersion = latestMembershipVersion;
        }
      } catch (err) {
        // Verification failed → keep the old, conservative behaviour (regenerate).
        console.warn("membership verification failed, regenerating:", err?.code || err);
      }
    }

    if (isLocked || (hasQuestions && countMatches && signatureMatches && !membershipStale)) {
      const value = { ...assignment, savedAt: Date.now() };
      localCache.set(cacheKey, value);
      return value;
    }
  }

  if (
    cached?.status === "open"
    && Array.isArray(cached.questions)
    && cached.questions.length > 0
    && Number(cached.requestedQuestionCount || cached.questionCount || 0) === expectedQuestionCount
    && cached.curriculumSignature === expectedSignature
  ) {
    return cached;
  }

  // --- NEW: PROACTIVE PREP CHECK ---
  // The server's next_prep is the source of truth — a local copy may already
  // have been used on another device (utils/prepAssignment).
  const prepCacheKey = `next-daily-assignment:${uid}`;
  const localPrep = localCache.get(prepCacheKey);
  const yesterday = new Date(`${dateKey}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const [prepRead, prevRead] = await Promise.all([
    retryOnTimeout(() => getDoc(doc(db, "users", uid, "daily_assignments", "next_prep"))).then((s) => ({ s }), () => ({ failed: true })),
    retryOnTimeout(() => getDoc(doc(db, "users", uid, "daily_assignments", getDateKey(yesterday)))).then((s) => s, () => null),
  ]);
  const picked = pickPrepAssignment({
    serverPrep: prepRead.s?.exists() ? { id: prepRead.s.id, ...prepRead.s.data() } : null,
    serverReadFailed: Boolean(prepRead.failed),
    localPrep,
    previousAssignment: prevRead?.exists() ? prevRead.data() : null,
  });
  if (picked.clearLocal) localCache.remove(prepCacheKey);
  const prepAssignment = picked.prep;

  if (
    prepAssignment
    && prepAssignment.status === "prepared"
    && Array.isArray(prepAssignment.questions)
    && prepAssignment.questions.length > 0
    && Number(prepAssignment.requestedQuestionCount || prepAssignment.questionCount || 0) === expectedQuestionCount
    && prepAssignment.curriculumSignature === expectedSignature
  ) {
    // Stamp the pre-generated assignment with today's date
    const stampedAssignment = {
      ...prepAssignment,
      id: dateKey,
      date: dateKey,
      status: "open",
      version: Date.now(),
      updatedAt: serverTimestamp(),
    };
    
    // Cache the active assignment, then save it to today's dateKey and drop the prep doc. The writes are
    // queued in order by the Firestore client; the student doesn't wait for the server to acknowledge them.
    const cacheValue = { ...stampedAssignment, updatedAt: null, savedAt: Date.now() };
    localCache.set(cacheKey, cacheValue);
    localCache.remove(prepCacheKey);
    writeInBackground(setDoc(doc(db, "users", uid, "daily_assignments", dateKey), stripUndefined(stampedAssignment), { merge: false }), "stamped prep");
    writeInBackground(deleteDoc(doc(db, "users", uid, "daily_assignments", "next_prep")), "prep cleanup");

    return cacheValue;
  }

  // Fallback to synchronous generation — pass along the sync_meta read we
  // already did above so createDailyAssignment doesn't re-fetch it.
  return createDailyAssignment({
    uid,
    studentProfile,
    dateKey,
    questionCount: expectedQuestionCount,
    generatedBy: assignmentSnap.exists() ? "profile-change" : "missing-assignment",
    syncData,
  });
};

export const markDailyAssignmentStarted = async (uid, dateKey = getDateKey()) => {
  if (!uid) return;
  // Local cache first: if the server write stalls, this device still knows the assignment is started.
  const cacheKey = getDailyAssignmentCacheKey(uid, dateKey);
  const cached = localCache.get(cacheKey);
  if (cached) localCache.set(cacheKey, { ...cached, status: "started", startedAt: new Date().toISOString() });
  await setDoc(doc(db, "users", uid, "daily_assignments", dateKey), {
    status: "started",
    startedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
};

export const queueDailyAssignmentCompleted = (batch, uid, dateKey = getDateKey()) => {
  if (!uid) return;
  // Local cache first: if the server write stalls, this device still knows the assignment is completed.
  const cacheKey = getDailyAssignmentCacheKey(uid, dateKey);
  const cached = localCache.get(cacheKey);
  if (cached) localCache.set(cacheKey, { ...cached, status: "completed", completedAt: new Date().toISOString() });
  batch.set(doc(db, "users", uid, "daily_assignments", dateKey), {
    status: "completed",
    completedAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
};

export const getDefaultDailyBlueprint = () => DEFAULT_BLUEPRINT;
