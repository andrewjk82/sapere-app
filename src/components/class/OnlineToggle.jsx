import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Video } from 'lucide-react';
import { db } from '../../firebase/config';
import MeetLinkField from '../MeetLinkField';
import { setLessonOnline } from '../../utils/onlineLesson';
import { isOnlineFor, roomFor } from '../../utils/meetLink';

const studentOf = (s) => s.studentId || s.groupStudents?.[0]?.studentId || '';

// Class header: choose whether this lesson is online. Only online lessons show students a Join button.
// accountOf(session) → the student's record, so an "always online" student's lesson already reads Online.
export default function OnlineToggle({ unit, teacherUid, accountOf }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState({});
  // The class list can be a little old. For "always online" students read the account itself, or the teacher could open the
  // previous room after a link change. Lessons with their own link need no read.
  const watch = [...new Set(unit.sessions.filter((s) => !s.meetLink && isOnlineFor(s, accountOf?.(s))).map(studentOf).filter(Boolean))].join(',');
  useEffect(() => {
    const stops = watch.split(',').filter(Boolean).map((id) => onSnapshot(
      doc(db, 'users', id),
      (snap) => setAccounts((all) => ({ ...all, [id]: snap.data() || null })),
      () => {},
    ));
    return () => stops.forEach((stop) => stop());
  }, [watch]);
  const accountNow = (s) => accounts[studentOf(s)] || accountOf?.(s);
  const on = unit.sessions.every((s) => isOnlineFor(s, accountNow(s)));
  // One room for the class; members with their own link get a button each.
  const rooms = new Map();
  unit.sessions.forEach((s) => {
    const link = roomFor(s, accounts[studentOf(s)] || (s.meetLink ? accountOf?.(s) : null));
    if (link) rooms.set(link, [...(rooms.get(link) || []), String(s.studentName || '').trim().split(/\s+/)[0]]);
  });

  const toggle = async () => {
    setBusy(true);
    try {
      await setLessonOnline(unit, !on, teacherUid);
    } catch (err) {
      if (err.message === 'no-link') setOpen(true);
      else window.alert('Couldn’t save. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={`cls-pad-btn cls-makeup-btn${on ? ' is-on' : ''}`} aria-pressed={on} disabled={busy} onClick={toggle}>
        {on ? 'Online ✓' : 'Online'}
      </button>
      {[...rooms].map(([link, names]) => (
        <a key={link} className="cls-pad-btn cls-makeup-btn cls-meet" href={link} target="_blank" rel="noopener noreferrer">
          <Video size={16} aria-hidden="true" /> Start meeting{rooms.size > 1 ? `: ${names.join(', ')}` : ''}
        </a>
      ))}
      <button type="button" className="cls-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>Meet link</button>
      {open && teacherUid && (
        <div style={{ flexBasis: '100%' }}>
          <MeetLinkField uids={[teacherUid]} label="Default Meet link (students without their own link)" />
        </div>
      )}
    </>
  );
}
