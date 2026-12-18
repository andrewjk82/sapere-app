import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { RefreshCw } from "lucide-react";
import { db } from "../../firebase/config";
import { OFFLINE_MAX_SETS, OFFLINE_SET_DAYS, offlineDeviceRows, offlineSettings } from "../../utils/offlineSets";

const when = (at) => {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
};
const sets = (n) => `${n} set${n === 1 ? "" : "s"}`;

/** Turns offline mode on, sets how many Daily Practice sets to keep ready, and shows which devices have them. */
export default function OfflineModeSettings({ student, accountUid, onUpdateSetting }) {
  const { enabled, sets: wanted } = offlineSettings(student);
  const [devices, setDevices] = useState(null);      // null while loading, false when it could not be read
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    if (!enabled || !accountUid) return undefined;
    let gone = false;
    getDoc(doc(db, "users", accountUid))
      .then((snap) => { if (!gone) setDevices(offlineDeviceRows(snap.data()?.offlineDevices)); })
      .catch(() => { if (!gone) setDevices(false); });
    return () => { gone = true; };
  }, [enabled, accountUid, asked]);

  const save = (next) => onUpdateSetting("offlineMode", { enabled, sets: wanted, ...next });

  return (
    <section className="sd-tile">
      <div className="sd-switch-row">
        <span>Offline mode<small>keeps Daily Practice sets on the student&apos;s device for when there is no internet</small></span>
        <button type="button" role="switch" aria-checked={enabled} aria-label="Offline mode" className="sd-switch" disabled={!accountUid} onClick={() => save({ enabled: !enabled })} />
      </div>
      {!accountUid && <p className="sd-muted sd-off-note">This student has no app account yet.</p>}
      {enabled && accountUid && (
        <div className="sd-off">
          <label>
            Sets to keep ready
            <select value={wanted} onChange={(e) => save({ sets: Number(e.target.value) })}>
              {Array.from({ length: OFFLINE_MAX_SETS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <small>{student?.dailyQuestionCount || 10} questions each</small>
          </label>
          <div className="sd-off-devices">
            <div className="sd-off-head">
              <b>Devices</b>
              <button type="button" className="sd-hw-toggle" onClick={() => { setDevices(null); setAsked((n) => n + 1); }}><RefreshCw size={14} aria-hidden="true" /> Check again</button>
            </div>
            {devices === null && <p className="sd-muted">Loading…</p>}
            {devices === false && <p className="sd-muted">Could not load the devices. Check your connection, then choose Check again.</p>}
            {Array.isArray(devices) && devices.length === 0 && <p className="sd-off-wait">Not ready yet. The student needs to open the app once with internet, and keep it open for about a minute.</p>}
            {Array.isArray(devices) && devices.length > 0 && (
              <ul>
                {devices.map((d) => (
                  <li key={d.id}>
                    <b>{d.label}</b>
                    <span>{d.old ? `Not opened online for over ${OFFLINE_SET_DAYS} days` : d.ready < wanted ? `${sets(d.ready)} of ${wanted} ready` : `${sets(d.ready)} ready`}</span>
                    <small>updated {when(d.at)}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
