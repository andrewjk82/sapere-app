// Offline mode: Daily Practice sets kept on the student's device for when there is no internet. Pure rules only;
// services/offlineSetsService.js does the reading and writing.
//
// Teacher's setting, on the student: offlineMode: { enabled, sets }
// On the device (IndexedDB):        { signature, size, sets: [{ id, preparedAt, questions, reserved, startedAt? }] }
// For the teacher, on users/{uid}:  offlineDevices: { [deviceId]: { label, ready, wanted, at } }

export const OFFLINE_DEFAULT_SETS = 3;
export const OFFLINE_MAX_SETS = 10;
/** An unused set is replaced after this long, so corrected questions reach the device. */
export const OFFLINE_SET_DAYS = 14;
const DAY = 86400000;

export const offlineSettings = (profile) => {
  const n = Math.round(Number(profile?.offlineMode?.sets));
  return {
    enabled: profile?.offlineMode?.enabled === true,
    sets: Number.isFinite(n) && n > 0 ? Math.min(OFFLINE_MAX_SETS, n) : OFFLINE_DEFAULT_SETS,
  };
};

const svgOnly = (figure) => !figure || Object.keys(figure).length === 0 || (typeof figure.svg === 'string' && figure.svg.trim().startsWith('<svg'));
const inlineImage = (url) => !url || String(url).startsWith('data:');

/** Can this question be answered, marked and explained with nothing but what is inside it? Multiple choice, no linked files. */
export const worksOffline = (q) => Boolean(q?.id)
  && q.type === 'multiple_choice'
  && Array.isArray(q.options) && q.options.length >= 2
  && !(q.subQuestions?.length)
  && q.requiresManualGrading !== true
  && svgOnly(q.graphData) && inlineImage(q.questionImage)
  && q.options.every((o) => typeof o === 'string' || (inlineImage(o?.imageUrl) && svgOnly(o?.graphData)))
  && (q.solutionSteps || []).every((s) => svgOnly(s?.graphData))
  && !/<img|https?:\/\/[^\s"']+\.(png|jpe?g|gif|webp|svg)/i.test([q.question, ...q.options.map((o) => (typeof o === 'string' ? o : o?.text))].join(' '));

/**
 * What to do with the sets on this device.
 * A set the student has started is always kept: its answers may not have been sent yet.
 * @returns {{ keep: object[], drop: object[], missing: number }}
 */
export const planOfflineSets = ({ record, settings, signature, size, now = Date.now() }) => {
  const keep = []; const drop = []; let unused = 0;
  (record?.sets || []).forEach((set) => {
    if (set.startedAt) { keep.push(set); return; }
    const current = settings.enabled && record.signature === signature && record.size === size
      && now - set.preparedAt < OFFLINE_SET_DAYS * DAY && unused < settings.sets;
    if (current) { unused += 1; keep.push(set); } else drop.push(set);
  });
  return { keep, drop, missing: settings.enabled ? settings.sets - unused : 0 };
};

export const readySets = (sets = []) => sets.filter((s) => !s.startedAt).length;

/** "iPad", "Windows computer"… An iPad asking for desktop sites calls itself a Mac, but a Mac has no touch screen. */
export const deviceLabel = ({ userAgent = '', maxTouchPoints = 0 } = {}) => {
  if (/iPhone/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(userAgent)) return /Mobile/.test(userAgent) ? 'Android phone' : 'Android tablet';
  if (/CrOS/.test(userAgent)) return 'Chromebook';
  if (/Macintosh/.test(userAgent)) return 'Mac';
  if (/Windows/.test(userAgent)) return 'Windows computer';
  return 'Computer';
};

/** The teacher's list, newest first. A report older than the life of a set says nothing about what is there now. */
export const offlineDeviceRows = (devices, now = Date.now()) => Object.entries(devices || {})
  .map(([id, d]) => ({ id, label: d?.label || 'Device', ready: Number(d?.ready) || 0, wanted: Number(d?.wanted) || 0, at: Number(d?.at) || 0 }))
  .filter((d) => d.at > 0)
  .map((d) => ({ ...d, old: now - d.at > OFFLINE_SET_DAYS * DAY }))
  .sort((a, b) => b.at - a.at);
