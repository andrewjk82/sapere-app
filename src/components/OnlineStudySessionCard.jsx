import { useEffect, useState } from 'react';
import { Video } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import FilmingGuidelinesModal from './FilmingGuidelinesModal';
import { useAuth } from '../context/AuthContext';
import { markActivity } from '../utils/bingoActivity';

const START_MIN = 19 * 60 + 30; // 7:30 PM
const END_MIN = 22 * 60 + 30;   // 10:30 PM

function sydneyTotalMinutes() {
  const parts = new Intl.DateTimeFormat('en-AU', {
    hour: 'numeric', minute: 'numeric', hour12: false, timeZone: 'Australia/Sydney',
  }).formatToParts(new Date());
  const h = parseInt(parts.find((p) => p.type === 'hour').value, 10);
  const m = parseInt(parts.find((p) => p.type === 'minute').value, 10);
  return h * 60 + m;
}

// Card in the right column of the student Dashboard (StudentHome) for the nightly 7:30–10:30 PM Zoom study room.
// Visible inside that Sydney-time window (while enabled + a link is set),
// OR any time an admin has flipped the manual "Open Study Session Now"
// override in Settings — that lets the teacher open the room on demand
// instead of waiting for the fixed schedule. See Settings.jsx.
const OnlineStudySessionCard = ({ onConfig }) => {
  const { user } = useAuth();
  const [config, setConfig] = useState(null);
  const [nowMin, setNowMin] = useState(sydneyTotalMinutes);
  const [showGuidelines, setShowGuidelines] = useState(null);   // the link to open after the guidelines

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'system_config', 'onlineStudySession'), (snap) => {
      const next = snap.exists() ? snap.data() : null;
      setConfig(next);
      onConfig?.(next);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onConfig is a setter from the dashboard
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowMin(sydneyTotalMinutes()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const inWindow = nowMin >= START_MIN && nowMin < END_MIN;
  const isOpen = config?.manualOpen || (config?.enabled && inWindow);
  if (!isOpen || !config?.zoomLink) return null;
  // The second (Zoom) room only runs until 10:30 PM, even when the main room is opened manually.
  const zoomRoomOpen = Boolean(config?.zoomLink2) && nowMin < END_MIN && nowMin >= 6 * 60;

  return (
    <>
    <div id="sapere-study-room" className="home-card home-room">
      <span className="home-label">Study room</span>
      <strong>{config?.manualOpen && !inWindow ? 'Open now' : 'Open to 10:30'}</strong>
      <div className="home-room__joins">
        <button type="button" onClick={() => setShowGuidelines(config.zoomLink)}><Video size={18} aria-hidden="true" /> {zoomRoomOpen ? 'Online' : 'Join'}</button>
        {zoomRoomOpen && <button type="button" onClick={() => setShowGuidelines(config.zoomLink2)} title="Open until 10:30 PM only"><Video size={18} aria-hidden="true" /> Zoom</button>}
      </div>
    </div>

    <FilmingGuidelinesModal
      open={Boolean(showGuidelines)}
      onCancel={() => setShowGuidelines(null)}
      onProceed={() => {
        const link = showGuidelines;
        setShowGuidelines(null);
        markActivity(user?.uid, 'studyRoom');
        window.open(link, '_blank', 'noopener,noreferrer');
      }}
    />
    </>
  );
};

export default OnlineStudySessionCard;
