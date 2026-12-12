import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PenLine, X, Cloud, CloudOff, RefreshCw, Download, Printer } from 'lucide-react';
import { printNotePages } from '../utils/printNote';
import WorkingOutCanvas from './WorkingOutCanvas';
import { useFullscreenOverlay } from '../utils/useFullscreenOverlay';
import './studyTimer/subject-binder.css';
import { useCurriculumNote } from '../utils/useCurriculumNote';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { driveAvailable, loadGis, getToken, takeWrongAccount, readDriveSettings, writeDriveSettings, disconnectDrive, backupNote, restoreNote } from '../services/googleDriveNotes';

const AUTO_SYNC_DELAY_MS = 60 * 1000;   // auto-sync: one upload a minute after the last stroke, and on close
const chip = (bg, fg) => ({ display: 'inline-flex', alignItems: 'center', gap: 5, border: 0, borderRadius: 10, padding: '7px 11px', background: bg, color: fg, fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer', whiteSpace: 'nowrap' });

// A free notepad for the student: Curriculum → "Note" (one per student) and the Study Planner's per-subject notebooks.
// Same pad and local, per-device storage as the worksheet notes (IndexedDB via useCurriculumNote): nothing goes to
// Firebase. Optional: back up to / restore from the student's own Google Drive, with auto-sync (services/googleDriveNotes).
export default function MyNotePad({ uid, onClose, noteKey, title = 'My Notes', afterBackup }) {
  const key = noteKey || `free-note:${uid || 'guest'}`;
  const canvasRef = useRef(null);
  useFullscreenOverlay();
  const { ready, unsaved, saveNow, onInkChange, retry } = useCurriculumNote(canvasRef, key, true);
  const showDrive = driveAvailable() && Boolean(uid);
  const [drive, setDrive] = useState(() => (uid ? readDriveSettings(uid) : null));
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);
  const dirtyRef = useRef(false);
  const timerRef = useRef(0);

  useEffect(() => { if (showDrive) loadGis().catch(() => {}); }, [showDrive]);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const update = (next) => setDrive(writeDriveSettings(uid, next));

  const upload = async ({ interactive }) => {
    const data = canvasRef.current?.getPagesData();
    if (!data) return false;
    const t = await getToken(uid, { interactive, silent: !interactive });
    if (!t) { if (takeWrongAccount()) setMsg(`That Google account isn't the one connected${drive?.googleEmail ? ` (${drive.googleEmail})` : ''}. Switch accounts, or disconnect and connect again.`); else if (interactive) setMsg('Google sign-in was cancelled.'); return false; }
    setBusy('sync');
    try {
      await backupNote(uid, key, title, data);
      try { await afterBackup?.(); } catch { /* the note itself is safe; the list is retried on the next backup */ }
      dirtyRef.current = false;
      setDrive(readDriveSettings(uid));
      setMsg(`Backed up to Google Drive · ${new Date().toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}`);
      return true;
    } catch (e) {
      setMsg(e?.message === 'auth' ? 'Google sign-in expired. Tap Back up now.' : 'Backup failed. Check the connection and try again.');
      return false;
    } finally { setBusy(''); }
  };

  const ink = () => {
    onInkChange();
    dirtyRef.current = true;
    if (showDrive && drive?.connected && drive.autoSync) {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(async () => {
        if (!dirtyRef.current) return;
        // Token expired (they last 1 h)? Renew it quietly first; if the browser refuses, say so and wait for a tap.
        const ok = await getToken(uid, { silent: true });
        if (ok) upload({ interactive: false });
        else setMsg(takeWrongAccount() ? 'Auto-sync paused: a different Google account is signed in. Switch back, then press Back up now.' : 'Auto-sync paused: Google needs a quick tap. Press Back up now, or just close the notebook.');
      }, AUTO_SYNC_DELAY_MS);
    }
  };

  const connect = async () => {
    const t = await getToken(uid, { interactive: true, firstTime: !drive?.connected });
    if (!t) { setMsg(takeWrongAccount() ? `That Google account isn't the one connected${drive?.googleEmail ? ` (${drive.googleEmail})` : ''}. Switch accounts, or disconnect and connect again.` : 'Google sign-in was cancelled.'); return; }
    update({ ...readDriveSettings(uid), connected: true });
    // Remember on the account (one tiny write) that this student has Drive backups, so a new device can offer to restore them.
    setDoc(doc(db, 'users', uid), { driveNotesBackup: true }, { merge: true }).catch(() => {});
    upload({ interactive: false });
  };

  const restore = async () => {
    setConfirmRestore(false);
    const t = await getToken(uid, { interactive: true });
    if (!t) { setMsg(takeWrongAccount() ? 'That Google account isn’t the one connected. Switch accounts and try again.' : 'Google sign-in was cancelled.'); return; }
    setBusy('restore');
    try {
      const data = await restoreNote(uid, key, title);
      if (!data) { setMsg('No backup of this notebook in your Drive yet.'); return; }
      canvasRef.current?.loadPagesData(data);
      onInkChange();
      await saveNow();
      setMsg('Restored from Google Drive.');
    } catch { setMsg('Restore failed. Check the connection and try again.'); } finally { setBusy(''); }
  };

  const print = async () => {
    setMsg('');
    try {
      const pages = await canvasRef.current?.exportPageImages({ includeStickerPages: true });
      if (!pages?.length) { setMsg('Nothing to print yet — this notebook is empty.'); return; }
      await printNotePages(pages, title);
    } catch { setMsg('Could not open the print window. Try again.'); }
  };

  const close = async () => {
    window.clearTimeout(timerRef.current);
    saveNow();
    // Closing is a tap, so a quick (silent where possible) token refresh is allowed here.
    if (showDrive && drive?.connected && drive.autoSync && dirtyRef.current) upload({ interactive: true });
    onClose();
  };

  const synced = drive?.synced?.[key];
  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: '#fff', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
        <PenLine size={18} color="#7c3aed" />
        <div style={{ flex: 1, minWidth: 120, fontWeight: 800, color: '#1e1b4b' }}>{title}</div>
        <button type="button" onClick={print} title="Print, or save as PDF" aria-label="Print or save as PDF" style={chip('#f5f3ff', '#5b21b6')}><Printer size={15} /> Print</button>
        {showDrive && !drive?.connected && (
          <button type="button" onClick={connect} style={chip('#eef2ff', '#3730a3')}><Cloud size={15} /> Connect Google Drive</button>
        )}
        {showDrive && drive?.connected && (
          <>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800, color: '#334155', cursor: 'pointer' }}>
              <input type="checkbox" checked={!!drive.autoSync} onChange={(e) => update({ ...drive, autoSync: e.target.checked })} />
              Auto-sync
            </label>
            <button type="button" disabled={!!busy} onClick={() => upload({ interactive: true })} style={chip('#ecfdf5', '#047857')}>
              <RefreshCw size={15} className={busy === 'sync' ? 'spin' : undefined} /> {busy === 'sync' ? 'Backing up…' : 'Back up now'}
            </button>
            {confirmRestore ? (
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: '0.75rem', fontWeight: 700, color: '#b45309' }}>
                Replace this notebook with the Drive copy?
                <button type="button" onClick={restore} style={chip('#ea580c', '#fff')}>Replace</button>
                <button type="button" onClick={() => setConfirmRestore(false)} style={chip('#f1f5f9', '#334155')}>Cancel</button>
              </span>
            ) : (
              <button type="button" disabled={!!busy} onClick={() => setConfirmRestore(true)} style={chip('#f8fafc', '#334155')}><Download size={15} /> Restore</button>
            )}
            <button type="button" onClick={() => setDrive(disconnectDrive(uid))} title="Disconnect Google Drive" aria-label="Disconnect Google Drive" style={chip('transparent', '#94a3b8')}><CloudOff size={15} /></button>
          </>
        )}
        <button type="button" aria-label="Close" onClick={close} style={{ border: 0, background: 'transparent', cursor: 'pointer', padding: 4, display: 'flex', color: '#64748b' }}>
          <X size={20} />
        </button>
      </div>
      {(msg || (showDrive && drive?.connected && synced)) && (
        <div role="status" style={{ padding: '6px 16px', fontSize: '0.75rem', fontWeight: 700, color: '#475569', background: '#f8fafc', borderBottom: '1px solid #eef2f7' }}>
          {msg || `Last backup: ${new Date(synced).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative', background: '#f8fafc', pointerEvents: ready ? 'auto' : 'none' }}>
        <WorkingOutCanvas ref={canvasRef} isSubmitted={false} hideTitle allowImages onInkChange={ink} />
        {!ready && <span style={{ position: 'absolute', right: 14, bottom: 12, fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>Loading notes…</span>}
        {ready && unsaved && (
          <span role="alert" style={{ position: 'absolute', right: 14, bottom: 12, display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.72rem', fontWeight: 700, color: '#b45309', background: 'rgba(255,251,235,0.97)', border: '1px solid #fdba74', borderRadius: 10, padding: '4px 4px 4px 10px' }}>
            Couldn’t open your saved notes — writing here isn’t saved yet
            <button type="button" onClick={retry} style={{ border: 0, borderRadius: 8, padding: '5px 10px', background: '#ea580c', color: '#fff', fontWeight: 800, fontSize: '0.72rem', cursor: 'pointer' }}>Try again</button>
          </span>
        )}
      </div>
    </div>,
    document.body
  );
}
