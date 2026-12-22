// A student's Google Meet link lives on users/{uid}.meetLink (set by the teacher).
// Only Meet addresses are accepted, both when saving and before showing a Join button.
export const meetLinkOf = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  const url = /^https?:\/\//i.test(text) ? text.replace(/^http:/i, 'https:') : `https://${text}`;
  return /^https:\/\/meet\.google\.com\/[a-z0-9][a-z0-9/_-]*(\?[^\s]*)?$/i.test(url) ? url : '';
};

// Is this lesson online for this student? The lesson's own Online choice (true/false) always wins; with no choice made,
// users/{uid}.alwaysOnline decides (set by the teacher in the student's Settings).
export const isOnlineFor = (lesson, account) => (typeof lesson?.online === 'boolean' ? lesson.online : account?.alwaysOnline === true);

// The room for this lesson. The student's Join button and the teacher's Start meeting button both use this, so they
// always open the same one.
export const roomFor = (lesson, account) => (isOnlineFor(lesson, account) ? meetLinkOf(lesson?.meetLink) || meetLinkOf(account?.onlineLink) : '');

const JOIN_WINDOW_MS = 3 * 60 * 60 * 1000;

/**
 * The link for the student's Join button, or ''. A lesson that has started keeps the button for 3 hours; otherwise it is
 * for the next lesson. lessons: [{ s: session, at: start in ms }] sorted by start.
 */
export const joinLinkFor = (lessons, account, now = Date.now()) => {
  const open = (l) => l && l.s.attendance !== 'cancelled' && isOnlineFor(l.s, account);
  const live = lessons.find((l) => l.at <= now && now - l.at < JOIN_WINDOW_MS && open(l));
  const next = lessons.find((l) => l.at > now);
  const lesson = live || (open(next) ? next : null);
  return lesson ? roomFor(lesson.s, account) : '';
};
