import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { onlineLinkFor } from "../../utils/onlineLesson";
import MeetLinkField from "../MeetLinkField";

/** "Always online": every lesson of this student shows the Join button without pressing Online in Class. */
export default function OnlineLessonSettings({ student, accountUid, onUpdateSetting }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const on = student?.alwaysOnline === true;

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      const link = on ? "" : await onlineLinkFor(accountUid, user?.uid);
      if (!on && !link) { setError("Save a Meet link first: below, or the default one in Class."); return; }
      await onUpdateSetting({ alwaysOnline: !on, onlineLink: link });
    } catch {
      setError("Couldn’t save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sd-tile">
      <div className="sd-switch-row">
        <span>Always online<small>every lesson shows the Join button · for one in-person lesson, turn Online off in Class</small></span>
        <button type="button" role="switch" aria-checked={on} aria-label="Always online" className="sd-switch" disabled={!accountUid || busy} onClick={toggle} />
      </div>
      {error && <p className="sd-muted sd-off-note" role="alert">{error}</p>}
      {accountUid ? <div style={{ marginTop: 12 }}><MeetLinkField key={accountUid} uids={[accountUid]} /></div> : <p className="sd-muted sd-off-note">This student has no app account yet.</p>}
    </section>
  );
}
