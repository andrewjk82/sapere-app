// A student's Google Meet link lives on users/{uid}.meetLink (set by the teacher).
// Only Meet addresses are accepted, both when saving and before showing a Join button.
export const meetLinkOf = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  const url = /^https?:\/\//i.test(text) ? text.replace(/^http:/i, 'https:') : `https://${text}`;
  return /^https:\/\/meet\.google\.com\/[a-z0-9][a-z0-9/_-]*(\?[^\s]*)?$/i.test(url) ? url : '';
};
