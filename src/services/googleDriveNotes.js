// Optional Google Drive backup for the student's notebooks. Uses Google Identity Services (token model, scope drive.file:
// the app only ever sees the files it created itself — a "Sapere Notes" folder in the student's own Drive).
// Nothing is stored on our servers; the access token lives in memory only, the per-device settings in localStorage.
// Hidden unless VITE_GOOGLE_CLIENT_ID is set (a Web OAuth client of the Firebase project with Drive API enabled).
import { loadCurriculumNoteChecked, saveCurriculumNote } from '../utils/curriculumLocalNotes';
import { mergeRestoredBinder } from '../utils/subjectBinder';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_NAME = 'Sapere Notes';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';

export const driveAvailable = () => Boolean(CLIENT_ID);

let gisPromise = null;
export const loadGis = () => {
  if (!driveAvailable()) return Promise.reject(new Error('drive-off'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { gisPromise = null; reject(new Error('gis-load')); };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
};

// ---- per-device settings ------------------------------------------------------------------------
const settingsKey = (uid) => `sapere:drive:v1:${uid}`;
export const readDriveSettings = (uid) => {
  try { return { connected: false, autoSync: false, folderId: '', files: {}, synced: {}, googleId: '', googleEmail: '', ...JSON.parse(localStorage.getItem(settingsKey(uid)) || '{}') }; } catch { return { connected: false, autoSync: false, folderId: '', files: {}, synced: {} }; }
};
export const writeDriveSettings = (uid, next) => {
  try { localStorage.setItem(settingsKey(uid), JSON.stringify(next)); } catch { /* storage blocked */ }
  return next;
};

// ---- token --------------------------------------------------------------------------------------
// The token belongs to the app user who connected it: on a shared device another student signing in must never reuse it.
let token = '';
let tokenExp = 0;
let tokenUid = '';
const clearToken = () => { token = ''; tokenExp = 0; tokenUid = ''; };
export const hasToken = (uid) => Boolean(token) && Boolean(uid) && uid === tokenUid && Date.now() < tokenExp - 60_000;

// interactive: may show Google's popup — call it straight from a click (popups opened later are blocked).
// silent: ask Google for a fresh token with no UI (works while the student is still signed in to Google and has already
// allowed the app; a browser may refuse it without a tap, then this resolves null and the caller falls back to a tap).
let silentFailedAt = 0;
let wrongAccount = false;
/** True once after a sign-in came back for a different Google account than the one connected (then reset). */
export const takeWrongAccount = () => { const w = wrongAccount; wrongAccount = false; return w; };
const SILENT_RETRY_MS = 10 * 60 * 1000;
export const getToken = (uid, { interactive = false, firstTime = false, silent = false } = {}) => {
  if (!uid) return Promise.resolve(null);
  if (hasToken(uid)) return Promise.resolve(token);
  if (token && tokenUid !== uid) clearToken();
  if (!window.google?.accounts?.oauth2) return Promise.resolve(null);
  if (!interactive) {
    if (!silent || Date.now() - silentFailedAt < SILENT_RETRY_MS) return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => { if (settled) return; settled = true; window.clearTimeout(timer); if (!v && !interactive) silentFailedAt = Date.now(); if (v) silentFailedAt = 0; resolve(v); };
    const timer = window.setTimeout(() => done(null), interactive ? 120000 : 15000);
    const saved = readDriveSettings(uid);
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      ...(saved.googleEmail ? { login_hint: saved.googleEmail } : {}),
      callback: async (r) => {
        if (!r?.access_token) { done(null); return; }
        // Whose Drive is this token for? It must be the Google account that connected Drive on this app account
        // (on a shared device another Google account may be the one signed in). First connection saves the account.
        try {
          const me = await fetch(`${API}/about?fields=user(permissionId,emailAddress)`, { headers: { Authorization: `Bearer ${r.access_token}` } }).then((x) => (x.ok ? x.json() : null));
          const id = me?.user?.permissionId;
          if (!id) { done(null); return; }
          const cur = readDriveSettings(uid);
          if (cur.googleId && cur.googleId !== id) {
            try { window.google.accounts.oauth2.revoke(r.access_token, () => {}); } catch { /* ignore */ }
            wrongAccount = true;
            done(null);
            return;
          }
          if (!cur.googleId) writeDriveSettings(uid, { ...cur, googleId: id, googleEmail: me.user.emailAddress || '' });
        } catch { done(null); return; }
        token = r.access_token; tokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000; tokenUid = uid; done(token);
      },
      error_callback: () => done(null),
    });
    client.requestAccessToken({ prompt: interactive ? (firstTime ? 'consent' : '') : 'none' });
  });
};

export const disconnectDrive = (uid) => {
  if (token && window.google?.accounts?.oauth2) { try { window.google.accounts.oauth2.revoke(token, () => {}); } catch { /* ignore */ } }
  clearToken();
  return writeDriveSettings(uid, { connected: false, autoSync: false, folderId: '', files: {}, synced: {}, googleId: '', googleEmail: '' });
};

// ---- Drive calls --------------------------------------------------------------------------------
const call = async (url, init = {}) => {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  if (res.status === 401) { clearToken(); throw new Error('auth'); }
  if (!res.ok) throw new Error(`drive-${res.status}`);
  return res;
};
const q = (s) => encodeURIComponent(s);

const ensureFolder = async (uid) => {
  const st = readDriveSettings(uid);
  if (st.folderId) {
    const ok = await call(`${API}/files/${st.folderId}?fields=id,trashed`).then((r) => r.json()).then((f) => !f.trashed).catch(() => false);
    if (ok) return st.folderId;
  }
  const found = await call(`${API}/files?q=${q(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id)`).then((r) => r.json());
  const id = found.files?.[0]?.id || (await call(`${API}/files?fields=id`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
  }).then((r) => r.json())).id;
  writeDriveSettings(uid, { ...readDriveSettings(uid), folderId: id });
  return id;
};

const fileName = (title) => `${String(title).replace(/[\\/:*?"<>|]/g, '_')}.sapere-note.json`;

const lit = (v) => String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

// A backup file is tagged with the note it belongs to (appProperties.noteKey) — titles repeat across subjects ("My notes"),
// so the name alone cannot identify it. Older untagged files are matched by name only when exactly one exists.
const findFile = async (uid, noteKey, title) => {
  const st = readDriveSettings(uid);
  if (st.files[noteKey]) {
    const ok = await call(`${API}/files/${st.files[noteKey]}?fields=id,trashed`).then((r) => r.json()).then((f) => !f.trashed).catch(() => false);
    if (ok) return st.files[noteKey];
  }
  const folderId = await ensureFolder(uid);
  const tagged = await call(`${API}/files?q=${q(`appProperties has { key='noteKey' and value='${lit(noteKey)}' } and '${folderId}' in parents and trashed=false`)}&fields=files(id)&orderBy=modifiedTime desc`).then((r) => r.json());
  let id = tagged.files?.[0]?.id || '';
  if (!id) {
    const byName = await call(`${API}/files?q=${q(`name='${lit(fileName(title))}' and '${folderId}' in parents and trashed=false`)}&fields=files(id,appProperties)&orderBy=modifiedTime desc`).then((r) => r.json());
    const untagged = (byName.files || []).filter((f) => !f.appProperties?.noteKey);
    if (untagged.length === 1) id = untagged[0].id;
  }
  if (id) writeDriveSettings(uid, { ...readDriveSettings(uid), files: { ...readDriveSettings(uid).files, [noteKey]: id } });
  return id;
};

/** Upload (create or replace) one notebook as JSON. Needs a token (getToken first). */
export const backupNote = async (uid, noteKey, title, pagesData) => {
  if (!hasToken(uid)) throw new Error('auth');
  const body = JSON.stringify({ app: 'sapere', kind: 'notebook', noteKey, title, savedAt: new Date().toISOString(), data: pagesData });
  const existing = await findFile(uid, noteKey, title);
  const tag = { noteKey };
  const meta = existing ? { appProperties: tag } : { name: fileName(title), parents: [await ensureFolder(uid)], mimeType: 'application/json', appProperties: tag };
  const boundary = `sapere${Date.now()}`;
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const res = await call(existing ? `${UPLOAD}/files/${existing}?uploadType=multipart&fields=id` : `${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: existing ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  }).then((r) => r.json());
  const st = readDriveSettings(uid);
  writeDriveSettings(uid, { ...st, files: { ...st.files, [noteKey]: res.id }, synced: { ...st.synced, [noteKey]: Date.now() } });
  return res.id;
};

/** The notebook's backup from Drive (pages data), or null when there is none. Needs a token. */
export const restoreNote = async (uid, noteKey, title) => {
  if (!hasToken(uid)) throw new Error('auth');
  const id = await findFile(uid, noteKey, title);
  if (!id) return null;
  const json = await call(`${API}/files/${id}?alt=media`).then((r) => r.json());
  return json?.data && Array.isArray(json.data.pages) ? json.data : null;
};

/** Drop the in-memory token (sign-out / another user signed in). */
export const forgetDriveToken = () => clearToken();


// ---- binder list (which sections / notes exist) + whole-Drive restore -------------------------------------------
const binderFileName = (subject) => `${String(subject).replace(/[\\/:*?"<>|]/g, '_')}.sapere-binder.json`;

/** Back up one subject's binder list (sections + note titles). The note contents are separate files (backupNote). */
export const backupBinder = async (uid, subject, binder) => {
  if (!hasToken(uid)) throw new Error('auth');
  const folderId = await ensureFolder(uid);
  const found = await call(`${API}/files?q=${q(`appProperties has { key='binderSubject' and value='${lit(subject)}' } and '${folderId}' in parents and trashed=false`)}&fields=files(id)&orderBy=modifiedTime desc`).then((r) => r.json());
  const existing = found.files?.[0]?.id || '';
  const tag = { binderSubject: subject };
  const meta = existing ? { appProperties: tag } : { name: binderFileName(subject), parents: [folderId], mimeType: 'application/json', appProperties: tag };
  const body = JSON.stringify({ app: 'sapere', kind: 'binder', subject, savedAt: new Date().toISOString(), binder });
  const boundary = `sapere${Date.now()}`;
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  await call(existing ? `${UPLOAD}/files/${existing}?uploadType=multipart&fields=id` : `${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: existing ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
};

/**
 * Bring everything in the student's "Sapere Notes" folder onto this device (a fresh install): binder lists first, then
 * each note's pages. Never overwrites: a note that already has writing here is kept, a binder is merged.
 * Returns { subjects, notes }, or null when the Drive has no Sapere backup. Needs a token (getToken first).
 */
export const restoreEverything = async (uid, onProgress = () => {}) => {
  if (!hasToken(uid)) throw new Error('auth');
  const folders = await call(`${API}/files?q=${q(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id)`).then((r) => r.json());
  const folderId = folders.files?.[0]?.id;
  if (!folderId) return null;
  writeDriveSettings(uid, { ...readDriveSettings(uid), folderId });

  const files = [];
  let pageToken = '';
  do {
    const page = await call(`${API}/files?q=${q(`'${folderId}' in parents and trashed=false`)}&fields=nextPageToken,files(id,name,appProperties)&pageSize=200${pageToken ? `&pageToken=${pageToken}` : ''}`).then((r) => r.json());
    files.push(...(page.files || []));
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  const fetchJson = (id) => call(`${API}/files/${id}?alt=media`).then((r) => r.json());

  let subjects = 0;
  const binderNotes = [];   // { noteKey, title } from every restored binder
  for (const f of files.filter((x) => x.appProperties?.binderSubject)) {
    onProgress(`Restoring ${f.appProperties.binderSubject}…`);
    try {
      const j = await fetchJson(f.id);
      if (j?.binder?.sections && j?.binder?.notes) {
        mergeRestoredBinder(uid, f.appProperties.binderSubject, j.binder);
        j.binder.notes.forEach((n) => binderNotes.push({ noteKey: n.noteKey, title: n.title }));
        subjects += 1;
      }
    } catch (e) { if (e?.message === 'auth') throw e; }
  }

  // Note files: tagged ones by noteKey; an older untagged file only when a binder note's title matches it exactly once.
  const byKey = new Map(files.filter((x) => x.appProperties?.noteKey).map((x) => [x.appProperties.noteKey, x.id]));
  const untagged = files.filter((x) => !x.appProperties?.noteKey && !x.appProperties?.binderSubject && x.name.endsWith('.sapere-note.json'));
  binderNotes.forEach(({ noteKey, title }) => {
    if (byKey.has(noteKey)) return;
    const same = untagged.filter((x) => x.name === fileName(title));
    if (same.length === 1) byKey.set(noteKey, same[0].id);
  });

  let notes = 0;
  const entries = [...byKey.entries()];
  for (let i = 0; i < entries.length; i += 1) {
    const [noteKey, id] = entries[i];
    onProgress(`Restoring notes ${i + 1} of ${entries.length}…`);
    try {
      const local = await loadCurriculumNoteChecked(noteKey);
      if (local.ok && local.data) continue;           // already has writing on this device: keep it
      const j = await fetchJson(id);
      if (j?.data && Array.isArray(j.data.pages)) {
        await saveCurriculumNote(noteKey, j.data);
        const st = readDriveSettings(uid);
        writeDriveSettings(uid, { ...st, files: { ...st.files, [noteKey]: id } });
        notes += 1;
      }
    } catch (e) { if (e?.message === 'auth') throw e; }
  }
  return { subjects, notes };
};
