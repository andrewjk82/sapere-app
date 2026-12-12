import { useState } from 'react';
import { CloudDownload, X } from 'lucide-react';
import { driveAvailable, loadGis, getToken, takeWrongAccount, readDriveSettings, writeDriveSettings, restoreEverything } from '../../services/googleDriveNotes';

const dismissKey = (uid) => `sapere:driveRestoreDismissed:${uid}`;

/**
 * Shown on a device that has never connected Google Drive while the account says it has Drive backups
 * (users/{uid}.driveNotesBackup, set when Drive was first connected): one tap restores every subject's binder and notes.
 */
export default function DriveRestoreBanner({ uid, hasBackup, onRestored }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [hidden, setHidden] = useState(() => { try { return Boolean(localStorage.getItem(dismissKey(uid))); } catch { return false; } });
  const [done, setDone] = useState(false);

  if (!driveAvailable() || !uid || !hasBackup || hidden || (!done && readDriveSettings(uid).connected)) return null;

  const dismiss = () => { try { localStorage.setItem(dismissKey(uid), '1'); } catch { /* ignore */ } setHidden(true); };

  const run = async () => {
    setBusy(true); setMsg('Connecting to Google…');
    try {
      await loadGis();
      const t = await getToken(uid, { interactive: true, firstTime: true });
      if (!t) { setMsg(takeWrongAccount() ? 'That Google account isn’t the one used for your backup. Sign in with the same account.' : 'Google sign-in was cancelled.'); return; }
      const result = await restoreEverything(uid, setMsg);
      writeDriveSettings(uid, { ...readDriveSettings(uid), connected: true, autoSync: true });
      if (!result || (!result.subjects && !result.notes)) { setMsg('No Sapere backup found in this Google account. Check you used the same account.'); return; }
      setDone(true);
      setMsg(`Restored ${result.notes} note${result.notes === 1 ? '' : 's'} in ${result.subjects} subject${result.subjects === 1 ? '' : 's'}. Auto-sync is on.`);
      onRestored?.();
    } catch {
      setMsg('Restore failed. Check the connection and try again.');
    } finally { setBusy(false); }
  };

  return (
    <div role="region" aria-label="Restore notes from Google Drive" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '14px 18px', marginBottom: 18, borderRadius: 20, background: '#ffefc2', border: '1px solid #f2d37a', color: '#5b3d00' }}>
      <CloudDownload size={22} aria-hidden="true" />
      <div style={{ flex: 1, minWidth: 220 }}>
        <b style={{ fontWeight: 900 }}>{done ? 'Your notes are back' : 'Restore your notes from Google Drive'}</b>
        <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{msg || 'You backed up notes on another device. Bring them to this one.'}</div>
      </div>
      {!done && (
        <button type="button" onClick={run} disabled={busy} style={{ border: 0, borderRadius: 12, padding: '10px 16px', background: '#7a5fd0', color: '#fff', fontWeight: 900, cursor: busy ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
          {busy ? 'Restoring…' : 'Restore notes'}
        </button>
      )}
      <button type="button" onClick={done ? () => setHidden(true) : dismiss} aria-label={done ? 'Close' : 'Not now'} style={{ border: 0, background: 'transparent', color: '#5b3d00', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, fontFamily: 'inherit' }}>
        {done ? <X size={18} /> : 'Not now'}
      </button>
    </div>
  );
}
