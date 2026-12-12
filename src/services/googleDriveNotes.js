// Optional Google Drive backup for the student's notebooks. Uses Google Identity Services (token model, scope drive.file:
// the app only ever sees the files it created itself — a "Sapere Notes" folder in the student's own Drive).
// Nothing is stored on our servers; the access token lives in memory only, the per-device settings in localStorage.
// Hidden unless VITE_GOOGLE_CLIENT_ID is set (a Web OAuth client of the Firebase project with Drive API enabled).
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
  try { return { connected: false, autoSync: false, folderId: '', files: {}, synced: {}, ...JSON.parse(localStorage.getItem(settingsKey(uid)) || '{}') }; } catch { return { connected: false, autoSync: false, folderId: '', files: {}, synced: {} }; }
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
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (r?.access_token) { token = r.access_token; tokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000; tokenUid = uid; done(token); } else done(null);
      },
      error_callback: () => done(null),
    });
    client.requestAccessToken({ prompt: interactive ? (firstTime ? 'consent' : '') : 'none' });
  });
};

export const disconnectDrive = (uid) => {
  if (token && window.google?.accounts?.oauth2) { try { window.google.accounts.oauth2.revoke(token, () => {}); } catch { /* ignore */ } }
  clearToken();
  return writeDriveSettings(uid, { connected: false, autoSync: false, folderId: '', files: {}, synced: {} });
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

const findFile = async (uid, noteKey, title) => {
  const st = readDriveSettings(uid);
  if (st.files[noteKey]) {
    const ok = await call(`${API}/files/${st.files[noteKey]}?fields=id,trashed`).then((r) => r.json()).then((f) => !f.trashed).catch(() => false);
    if (ok) return st.files[noteKey];
  }
  const folderId = await ensureFolder(uid);
  const found = await call(`${API}/files?q=${q(`name='${fileName(title).replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed=false`)}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`).then((r) => r.json());
  const id = found.files?.[0]?.id || '';
  if (id) writeDriveSettings(uid, { ...readDriveSettings(uid), files: { ...readDriveSettings(uid).files, [noteKey]: id } });
  return id;
};

/** Upload (create or replace) one notebook as JSON. Needs a token (getToken first). */
export const backupNote = async (uid, noteKey, title, pagesData) => {
  if (!hasToken(uid)) throw new Error('auth');
  const body = JSON.stringify({ app: 'sapere', kind: 'notebook', title, savedAt: new Date().toISOString(), data: pagesData });
  const existing = await findFile(uid, noteKey, title);
  const meta = existing ? {} : { name: fileName(title), parents: [await ensureFolder(uid)], mimeType: 'application/json' };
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
