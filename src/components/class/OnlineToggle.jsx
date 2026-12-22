import { useState } from 'react';
import MeetLinkField from '../MeetLinkField';
import { setLessonOnline } from '../../utils/onlineLesson';
import { isOnlineFor } from '../../utils/meetLink';

// Class header: choose whether this lesson is online. Only online lessons show students a Join button.
// accountOf(session) → the student's record, so an "always online" student's lesson already reads Online.
export default function OnlineToggle({ unit, teacherUid, accountOf }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const on = unit.sessions.every((s) => isOnlineFor(s, accountOf?.(s)));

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
      <button type="button" className="cls-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>Meet link</button>
      {open && teacherUid && (
        <div style={{ flexBasis: '100%' }}>
          <MeetLinkField uids={[teacherUid]} label="Default Meet link (students without their own link)" />
        </div>
      )}
    </>
  );
}
