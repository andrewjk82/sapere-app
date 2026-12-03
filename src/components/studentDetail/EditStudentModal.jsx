import { useState } from "react";
import { motion } from "framer-motion";
import { X, Check } from "lucide-react";
import { CURRICULUM_DATA, trackLabel } from "../../constants/curriculumData";

const TABS = [["study", "Study"], ["profile", "Profile"], ["parent", "Parent report"]];
const COURSES = ["Standard", "Advanced", "Extension 1", "Extension 2"];

// Year chips by school stage; anything without a year number (Daily Calculation, special tests) goes under Other.
const yearNo = (y) => (/^Year \d+$/.test(y) ? Number(y.slice(5)) : 0);
const YEAR_GROUPS = [
  ["Primary", (n) => n >= 1 && n <= 6],
  ["Years 7–10", (n) => n >= 7 && n <= 10],
  ["Senior", (n) => n >= 11],
  ["Other", (n) => n === 0],
];

const labelStyle = { display: "block", marginBottom: "8px", fontWeight: 800, fontSize: "0.8rem", color: "#64748b" };
const inputStyle = { width: "100%", minWidth: 0, padding: "14px", borderRadius: "14px", border: "1px solid #e2e8f0", fontWeight: 700, background: "#fff", color: "#1e1b4b" };
const twoCols = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" };

const chipStyle = (on) => ({
  minWidth: "44px",
  padding: "9px 16px",
  borderRadius: "12px",
  border: `2px solid ${on ? "#6366f1" : "#e2e8f0"}`,
  background: on ? "#f5f3ff" : "white",
  color: on ? "#4f46e5" : "#64748b",
  fontWeight: 800,
  fontSize: "0.8rem",
  cursor: "pointer",
});

function Chips({ label, options, selected, onToggle, text = (v) => v }) {
  return (
    <div>
      <span style={labelStyle}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={selected.includes(o)} onClick={() => onToggle(o)} style={chipStyle(selected.includes(o))}>
            {selected.includes(o) && <Check size={13} style={{ marginRight: 4, verticalAlign: "-2px" }} />}
            {text(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", ...rest }) {
  return (
    <label style={{ display: "block", minWidth: 0 }}>
      <span style={labelStyle}>{label}</span>
      <input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} style={inputStyle} {...rest} />
    </label>
  );
}

export default function EditStudentModal({ editForm, setEditForm, roleOptions, onClose, onSave }) {
  // A missing role has to be fixed first, so open on the tab that holds it.
  const [tab, setTab] = useState(editForm.role ? "study" : "profile");
  const set = (patch) => setEditForm({ ...editForm, ...patch });
  const toggle = (key, value) => {
    const list = editForm[key];
    set({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });
  };
  const subjects = (editForm.subject || "").split(",").map((s) => s.trim()).filter(Boolean);
  const toggleSubject = (s) => set({ subject: (subjects.includes(s) ? subjects.filter((v) => v !== s) : [...subjects, s]).join(", ") });
  const years = Object.keys(CURRICULUM_DATA);
  const extra = editForm.parentExtraEmails || [];

  return (
    <div className="app-modal" style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{ position: "relative", background: "white", borderRadius: "28px", width: "100%", maxWidth: "620px", height: "min(720px, 90vh)", display: "flex", flexDirection: "column", overflow: "hidden" }}
      >
        <div style={{ padding: "24px 28px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ fontWeight: 900, margin: 0, fontSize: "1.4rem" }}>Edit Student Profile</h2>
            <button type="button" aria-label="Close" onClick={onClose} style={{ background: "#f1f5f9", border: "none", borderRadius: "10px", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748b" }}>
              <X size={20} />
            </button>
          </div>
          <div role="tablist" style={{ display: "flex", gap: "4px", padding: "4px", borderRadius: "14px", background: "#f1f5f9" }}>
            {TABS.map(([key, name]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                style={{ flex: 1, padding: "10px 8px", borderRadius: "11px", border: 0, cursor: "pointer", fontWeight: 800, fontSize: "0.85rem", background: tab === key ? "#fff" : "transparent", color: tab === key ? "#4f46e5" : "#64748b", boxShadow: tab === key ? "0 2px 8px rgba(30,27,75,0.1)" : "none" }}>
                {name}
                {key === "profile" && !editForm.role && <span style={{ color: "#e11d48" }}> •</span>}
              </button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "20px 28px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {tab === "study" && (
            <>
              {YEAR_GROUPS.map(([name, match]) => {
                const options = years.filter((y) => match(yearNo(y)));
                return options.length > 0 && (
                  <Chips key={name} label={name} options={options} selected={editForm.assignedYear} onToggle={(y) => toggle("assignedYear", y)}
                    text={(y) => (yearNo(y) ? String(yearNo(y)) : trackLabel(y))} />
                );
              })}
              <Chips label="Course level(s)" options={COURSES} selected={editForm.assignedCourse} onToggle={(c) => toggle("assignedCourse", c)} />
              <Chips label="Enrolled subjects" options={["Maths", "English"]} selected={subjects} onToggle={toggleSubject} />
              <button type="button" role="switch" aria-checked={Boolean(editForm.showHscGraph)} onClick={() => set({ showHscGraph: !editForm.showHscGraph })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", padding: "14px 16px", borderRadius: "16px", textAlign: "left", cursor: "pointer", font: "inherit", background: editForm.showHscGraph ? "#f5f3ff" : "#f8fafc", border: `1.5px solid ${editForm.showHscGraph ? "#c4b5fd" : "#e2e8f0"}` }}>
                <span>
                  <span style={{ display: "block", fontWeight: 900, color: "#1e1b4b" }}>Show HSC graph to student</span>
                  <span style={{ display: "block", marginTop: "2px", fontSize: "0.78rem", color: "#64748b", fontWeight: 700 }}>Adds the HSC score trend to the top of the student Curriculum page.</span>
                </span>
                <span style={{ width: "48px", height: "28px", borderRadius: "999px", background: editForm.showHscGraph ? "#7c3aed" : "#cbd5e1", position: "relative", flexShrink: 0 }}>
                  <span style={{ position: "absolute", top: "4px", left: editForm.showHscGraph ? "24px" : "4px", width: "20px", height: "20px", borderRadius: "50%", background: "white", transition: "left 0.2s" }} />
                </span>
              </button>
            </>
          )}

          {tab === "profile" && (
            <>
              <label style={{ display: "block" }}>
                <span style={{ ...labelStyle, color: editForm.role ? "#64748b" : "#e11d48" }}>Account role</span>
                <select value={editForm.role} onChange={(e) => set({ role: e.target.value })} style={{ ...inputStyle, cursor: "pointer", borderColor: editForm.role ? "#e2e8f0" : "#fda4af" }}>
                  {roleOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                {!editForm.role && (
                  <span style={{ display: "block", marginTop: "8px", color: "#be123c", fontSize: "0.78rem", fontWeight: 700 }}>
                    This account is missing a role. Set it to Student or Parent so automations and lists can classify it correctly.
                  </span>
                )}
              </label>
              <div style={twoCols}>
                <Field label="Full name" value={editForm.name} onChange={(name) => set({ name })} />
                <Field label="Phone" value={editForm.phone} onChange={(phone) => set({ phone })} />
                <Field label="School / institution" value={editForm.school} onChange={(school) => set({ school })} />
                <Field label="Dream career / goal" value={editForm.dreamJob} onChange={(dreamJob) => set({ dreamJob })} />
              </div>
              <label style={{ display: "block" }}>
                <span style={labelStyle}>Address</span>
                <textarea value={editForm.address || ""} onChange={(e) => set({ address: e.target.value })} style={{ ...inputStyle, height: "80px", resize: "none" }} />
              </label>
            </>
          )}

          {tab === "parent" && (
            <>
              <div>
                <Field label="Parent email (weekly report)" type="email" value={editForm.parentEmail} placeholder="parent@example.com" onChange={(parentEmail) => set({ parentEmail })} />
                {extra.map((email, i) => (
                  <div key={i} style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                    <input type="email" value={email} aria-label={`Extra report email ${i + 1}`} placeholder="another@example.com"
                      onChange={(e) => set({ parentExtraEmails: extra.map((v, j) => (j === i ? e.target.value : v)) })} style={{ ...inputStyle, flex: 1 }} />
                    <button type="button" aria-label={`Remove extra email ${i + 1}`} onClick={() => set({ parentExtraEmails: extra.filter((_, j) => j !== i) })}
                      style={{ padding: "0 14px", borderRadius: "14px", border: "1px solid #e2e8f0", background: "#fff", color: "#64748b", cursor: "pointer" }}>
                      <X size={16} />
                    </button>
                  </div>
                ))}
                {extra.length < 4 && (
                  <button type="button" onClick={() => set({ parentExtraEmails: [...extra, ""] })}
                    style={{ marginTop: "8px", padding: "8px 14px", borderRadius: "12px", border: "1.5px dashed #c4b5fd", background: "#f5f3ff", color: "#6d28d9", fontWeight: 800, fontSize: "0.8rem", cursor: "pointer" }}>
                    + Add email
                  </button>
                )}
              </div>
              <label style={{ display: "block" }}>
                <span style={labelStyle}>Report language</span>
                <select value={editForm.parentLang === "ko" ? "ko" : "en"} onChange={(e) => set({ parentLang: e.target.value })} style={inputStyle}>
                  <option value="en">English</option>
                  <option value="ko">한국어</option>
                </select>
              </label>
            </>
          )}
        </div>

        <div style={{ padding: "14px 28px 22px", borderTop: "1px solid #f1f5f9" }}>
          <button type="button" onClick={onSave} style={{ width: "100%", padding: "16px", borderRadius: "16px", background: "#6366f1", color: "white", border: 0, fontWeight: 900, fontSize: "1rem", cursor: "pointer" }}>
            Save All Changes
          </button>
        </div>
      </motion.div>
    </div>
  );
}
