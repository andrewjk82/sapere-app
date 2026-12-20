// "Continue studying": the chapter / topic a student opened last, kept only in this
// browser (localStorage, one small record per student). Nothing here touches Firestore.

const keyOf = (uid) => `sapere:lastStudy:v1:${uid}`;

const str = (v) => (typeof v === 'string' ? v : '');

const clean = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const record = {
    trackKey: str(raw.trackKey),
    chapterId: str(raw.chapterId),
    chapterTitle: str(raw.chapterTitle),
    topicId: str(raw.topicId),
    topicCode: str(raw.topicCode),
    topicTitle: str(raw.topicTitle),
    // Set when the last thing opened was the topic's worksheet PDF (its raw homeworkPdfUrl).
    pdfUrl: str(raw.pdfUrl),
    at: Number.isFinite(raw.at) ? raw.at : 0,
  };
  return record.trackKey && record.chapterId ? record : null;
};

export const loadLastStudy = (uid, storage = globalThis.localStorage) => {
  if (!uid) return null;
  try {
    return clean(JSON.parse(storage.getItem(keyOf(uid))));
  } catch {
    return null;
  }
};

// Merge a new visit into the stored record. Opening a different chapter forgets the old
// chapter's topic (a topic only means something inside its own chapter).
export const mergeLastStudy = (previous, visit, now = Date.now()) => {
  const base = clean(previous);
  const sameChapter = base && base.chapterId === visit.chapterId && base.trackKey === visit.trackKey;
  return clean({
    trackKey: visit.trackKey,
    chapterId: visit.chapterId,
    chapterTitle: visit.chapterTitle || (sameChapter ? base.chapterTitle : ''),
    topicId: visit.topicId ?? (sameChapter ? base.topicId : ''),
    topicCode: visit.topicId ? visit.topicCode : (visit.topicId === undefined && sameChapter ? base.topicCode : ''),
    topicTitle: visit.topicId ? visit.topicTitle : (visit.topicId === undefined && sameChapter ? base.topicTitle : ''),
    // Any later visit that is not a PDF (chapter or practice) replaces the PDF as "last studied".
    pdfUrl: visit.pdfUrl || '',
    at: now,
  });
};

export const saveLastStudy = (uid, visit, storage = globalThis.localStorage, now = Date.now()) => {
  if (!uid || !visit?.trackKey || !visit?.chapterId) return null;
  const next = mergeLastStudy(loadLastStudy(uid, storage), visit, now);
  try {
    if (next) storage.setItem(keyOf(uid), JSON.stringify(next));
  } catch { /* private mode / quota: simply not remembered */ }
  return next;
};

// "Chapter 5: Quadratic equations" → "Chapter 5" for a small button caption.
export const shortChapterLabel = (title) => {
  const text = String(title || '').trim();
  const head = text.split(':')[0].trim();
  if (head.length <= 24) return head;
  const cut = head.slice(0, 24);
  const atWord = cut.lastIndexOf(' ') > 12 ? cut.slice(0, cut.lastIndexOf(' ')) : cut;
  return `${atWord.replace(/[\s,;:–-]+$/, '')}…`;
};

// Dashboard "Continue" chip caption: the topic code ("20D"), else the short chapter name.
export const continueCaption = (record) => (record ? record.topicCode || shortChapterLabel(record.chapterTitle) : '');

// True when a topic was opened on a later day than the lesson (YYYY-MM-DD, local time).
export const openedSinceLesson = (record, lessonDate) => Boolean(
  record?.topicId && record.at && lessonDate && new Date(record.at).toLocaleDateString('en-CA') > lessonDate,
);

// One-shot hand-off from the Dashboard to the Curriculum tab: "open where I left off".
// sessionStorage, so it never outlives the tab and never fires on a later visit.
const CONTINUE_FLAG = 'sapere:continueStudy:v1';
const session = () => globalThis.sessionStorage;
export const requestContinueStudy = (storage = session()) => {
  try { storage.setItem(CONTINUE_FLAG, '1'); } catch { /* storage blocked: the tab still opens */ }
};
export const peekContinueStudy = (storage = session()) => {
  try { return storage.getItem(CONTINUE_FLAG) === '1'; } catch { return false; }
};
export const consumeContinueStudy = (storage = session()) => {
  const wanted = peekContinueStudy(storage);
  try { storage.removeItem(CONTINUE_FLAG); } catch { /* nothing to clear */ }
  return wanted;
};

// One-shot hand-off from the Dashboard's Next Lesson card: open a topic's worksheet (with this device's notes).
// { topicIds, mode }: 'first' opens the earliest of them in curriculum order (last lesson), 'next' the topic after the furthest of them (this lesson).
const OPEN_TOPIC_FLAG = 'sapere:openTopic:v1';
export const requestOpenTopic = (topicIds, mode = 'first', storage = session()) => {
  try { storage.setItem(OPEN_TOPIC_FLAG, JSON.stringify({ topicIds, mode })); } catch { /* storage blocked: the tab still opens */ }
};
export const peekOpenTopic = (storage = session()) => {
  try {
    const raw = JSON.parse(storage.getItem(OPEN_TOPIC_FLAG));
    const topicIds = Array.isArray(raw?.topicIds) ? raw.topicIds.filter((id) => typeof id === 'string' && id) : [];
    return topicIds.length ? { topicIds, mode: raw.mode === 'next' ? 'next' : 'first' } : null;
  } catch {
    return null;
  }
};
export const consumeOpenTopic = (storage = session()) => {
  const wanted = peekOpenTopic(storage);
  try { storage.removeItem(OPEN_TOPIC_FLAG); } catch { /* nothing to clear */ }
  return wanted;
};
