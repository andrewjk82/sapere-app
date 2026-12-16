import { useEffect, useState } from 'react';
import { CloudUpload, WifiOff } from 'lucide-react';
import { getOfflineUser, OFFLINE_PAGE } from '../utils/offlineAccess';

const SEEN_KEY = 'sapere:offlineUnfinishedSeen';
const seen = () => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; } };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The connection dropped while the app is open, or answers given offline have just been sent. The student is never
// moved: what is on screen may not be saved yet. Only on a device that has offline sets.
export default function OfflineNotice() {
  const [offline, setOffline] = useState(false);
  const [sent, setSent] = useState(null);
  useEffect(() => {
    let timer = null;
    const off = () => { clearTimeout(timer); timer = setTimeout(() => setOffline(navigator.onLine === false && Boolean(getOfflineUser())), 4000); };
    const on = () => { clearTimeout(timer); setOffline(false); };
    const onSent = (e) => {
      const d = e.detail || {};
      const left = getOfflineUser() && d.unfinished?.length && seen() !== d.unfinished.join() ? d.unfinished : [];
      if (d.sets || left.length) setSent({ ...d, unfinished: left });
    };
    if (navigator.onLine === false) off();
    window.addEventListener('offline', off); window.addEventListener('online', on); window.addEventListener('sapere:offline-sent', onSent);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('offline', off); window.removeEventListener('online', on); window.removeEventListener('sapere:offline-sent', onSent);
    };
  }, []);

  if (offline) {
    return (
      <div role="status" className="offline-notice">
        <WifiOff size={18} aria-hidden="true" />
        <span>No internet. Finish what is on this screen first, or do a saved set.</span>
        <button type="button" onClick={() => { window.location.href = '/'; }}>Offline practice</button>
        <button type="button" className="is-quiet" onClick={() => setOffline(false)}>Stay here</button>
      </div>
    );
  }
  if (!sent) return null;
  const close = () => {
    if (sent.unfinished.length) try { localStorage.setItem(SEEN_KEY, sent.unfinished.join()); } catch { /* asked again next time */ }
    setSent(null);
  };
  return (
    <div role="status" className="offline-notice">
      <CloudUpload size={18} aria-hidden="true" />
      <span>
        {sent.sets > 0 && `Your offline practice is saved: ${plural(sent.sets, 'set')}, ${sent.score} of ${sent.total}, +${sent.xp} XP.`}
        {sent.sets > 0 && sent.unfinished.length > 0 && ' '}
        {sent.unfinished.length > 0 && `You have ${plural(sent.unfinished.length, 'unfinished offline set')}.`}
      </span>
      {sent.unfinished.length > 0 && <button type="button" onClick={() => { window.location.href = OFFLINE_PAGE; }}>Finish it</button>}
      <button type="button" className="is-quiet" onClick={close}>Close</button>
    </div>
  );
}
