// A subject's binder (Study Planner → subject chip → "Open notebook"): sections (divider tabs) holding notes.
// Only the list lives here (localStorage, per student + subject); each note's ink is stored like every other notepad
// (IndexedDB via useCurriculumNote, key = note.noteKey). Nothing goes to Firebase.
export const SECTION_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6', '#ef4444', '#84cc16'];

const key = (uid, subject) => `sapere:binder:v1:${uid}:${subject}`;
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const loadBinder = (uid, subject) => {
  try {
    const b = JSON.parse(localStorage.getItem(key(uid, subject)) || 'null');
    if (b && Array.isArray(b.sections) && b.sections.length && Array.isArray(b.notes)) return b;
  } catch { /* unreadable: start a fresh binder */ }
  // First open: one "General" section. The single notebook this subject had before binders becomes its first note.
  const general = { id: newId(), name: 'General', color: SECTION_COLORS[0] };
  const now = Date.now();
  return {
    sections: [general],
    notes: [{ id: newId(), sectionId: general.id, title: 'My notes', noteKey: `subject-note:${uid}:${subject}`, createdAt: now, updatedAt: now }],
  };
};

export const saveBinder = (uid, subject, binder) => {
  try { localStorage.setItem(key(uid, subject), JSON.stringify(binder)); } catch { /* storage blocked: kept for this visit */ }
  return binder;
};

export const addSection = (b, name) => {
  const section = { id: newId(), name: name.trim().slice(0, 30) || 'Section', color: SECTION_COLORS[b.sections.length % SECTION_COLORS.length] };
  return [{ ...b, sections: [...b.sections, section] }, section];
};

export const addNote = (b, uid, subject, sectionId, title) => {
  const id = newId();
  const now = Date.now();
  const note = { id, sectionId, title: title.trim().slice(0, 60) || 'Untitled', noteKey: `binder-note:${uid}:${subject}:${id}`, createdAt: now, updatedAt: now };
  return [{ ...b, notes: [note, ...b.notes] }, note];
};

export const patchNote = (b, id, patch) => ({ ...b, notes: b.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });
export const removeNote = (b, id) => ({ ...b, notes: b.notes.filter((n) => n.id !== id) });
export const patchSection = (b, id, patch) => ({ ...b, sections: b.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
// Only an empty section can go (its notes would otherwise be orphaned); the last section always stays.
export const removeSection = (b, id) => (b.sections.length > 1 && !b.notes.some((n) => n.sectionId === id)
  ? { ...b, sections: b.sections.filter((s) => s.id !== id) } : b);

/** Notes whose title or section name contains every word of the query (case-insensitive). */
export const searchNotes = (b, query) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const sec = Object.fromEntries(b.sections.map((s) => [s.id, s]));
  return b.notes
    .filter((n) => { const hay = `${n.title} ${sec[n.sectionId]?.name || ''}`.toLowerCase(); return words.every((w) => hay.includes(w)); })
    .sort((x, y) => y.updatedAt - x.updatedAt);
};

// Restore from Google Drive: a stored binder is kept as it is and only gains what the backup has and it lacks
// (by id for sections, by noteKey for notes); a device with no stored binder takes the backup whole.
export const mergeRestoredBinder = (uid, subject, remote) => {
  let local = null;
  try { local = JSON.parse(localStorage.getItem(key(uid, subject)) || 'null'); } catch { /* treat as none */ }
  if (!local || !Array.isArray(local.sections) || !Array.isArray(local.notes)) { saveBinder(uid, subject, remote); return remote; }
  const secIds = new Set(local.sections.map((s) => s.id));
  const noteKeys = new Set(local.notes.map((n) => n.noteKey));
  const merged = {
    sections: [...local.sections, ...remote.sections.filter((s) => !secIds.has(s.id))],
    notes: [...local.notes, ...remote.notes.filter((n) => !noteKeys.has(n.noteKey))],
  };
  return saveBinder(uid, subject, merged);
};
