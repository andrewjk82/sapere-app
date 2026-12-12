import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Search, Plus, Pencil, Trash2, X, Check } from 'lucide-react';
import MyNotePad from '../MyNotePad';
import SubjectExamPanel from './SubjectExamPanel';
import { useFullscreenOverlay } from '../../utils/useFullscreenOverlay';
import { normalizeSubjectLabel } from '../../utils/subjectLabels';
import { driveAvailable, readDriveSettings, getToken, hasToken, backupBinder } from '../../services/googleDriveNotes';
import { loadBinder, saveBinder, addSection, addNote, patchNote, removeNote, patchSection, removeSection, searchNotes } from '../../utils/subjectBinder';
import './subject-binder.css';

const when = (ms) => {
  const d = new Date(ms);
  const today = new Date();
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
};

// One-line text entry used for new / renamed sections and notes.
const InlineInput = ({ initial = '', placeholder, onSave, onCancel, max = 60 }) => {
  const [v, setV] = useState(initial);
  return (
    <form className="sb-inline" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSave(v.trim()); }}>
      <input autoFocus value={v} maxLength={max} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }} aria-label={placeholder} />
      <button type="submit" disabled={!v.trim()} aria-label="Save"><Check size={16} strokeWidth={3} /></button>
      <button type="button" onClick={onCancel} aria-label="Cancel" className="sb-ghost"><X size={16} strokeWidth={3} /></button>
    </form>
  );
};

/**
 * A subject's binder: divider tabs (sections) on the right, the open section's notes on the page, search across all of
 * them. Each note opens on the shared notepad (MyNotePad: local storage + optional Google Drive backup).
 */
export default function SubjectBinder({ uid, subject, color = '#6366f1', subjectColors = {}, examDates, onSetExamDate, onOpenStudyLog, onClose }) {
  const label = normalizeSubjectLabel(subject);
  useFullscreenOverlay();
  const [binder, setBinder] = useState(() => loadBinder(uid, subject));
  const [sectionId, setSectionId] = useState(() => binder.sections[0]?.id);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);   // 'new-section' | 'new-note' | 'section:<id>' | 'note:<id>'
  const [confirmDel, setConfirmDel] = useState(null); // note id waiting for a second tap
  const [openNote, setOpenNote] = useState(null);
  const commit = (next) => setBinder(saveBinder(uid, subject, next));

  // Keep the list of sections / notes in the student's Drive too (so a new device gets the structure back, not just the ink).
  // With auto-sync on, list changes upload a few seconds later; after any note backup the list goes up with it.
  const binderRef = useRef(binder);
  binderRef.current = binder;
  const pushBinder = async () => {
    if (hasToken(uid)) await backupBinder(uid, subject, binderRef.current);
  };
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return undefined; }
    if (!driveAvailable() || !uid) return undefined;
    const st = readDriveSettings(uid);
    if (!st.connected || !st.autoSync) return undefined;
    const t = window.setTimeout(async () => {
      if (await getToken(uid, { silent: true })) pushBinder().catch(() => {});
    }, 4000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binder]);

  const section = binder.sections.find((s) => s.id === sectionId) || binder.sections[0];
  const secById = useMemo(() => Object.fromEntries(binder.sections.map((s) => [s.id, s])), [binder.sections]);
  const searching = query.trim().length > 0;
  const notes = searching
    ? searchNotes(binder, query)
    : binder.notes.filter((n) => n.sectionId === section.id).sort((a, b) => b.updatedAt - a.updatedAt);

  const card = (n) => {
    const sec = secById[n.sectionId];
    if (editing === `note:${n.id}`) {
      return (
        <div key={n.id} className="sb-card is-editing">
          <InlineInput initial={n.title} placeholder="Note title" onCancel={() => setEditing(null)} onSave={(t) => { commit(patchNote(binder, n.id, { title: t })); setEditing(null); }} />
        </div>
      );
    }
    return (
      <div key={n.id} className="sb-card" style={{ '--sec': sec?.color || color }}>
        <button type="button" className="sb-card__open" onClick={() => setOpenNote(n)} aria-label={`Open ${n.title}`}>
          <span className="sb-card__paper" aria-hidden="true" />
          <b>{n.title}</b>
          <small>{searching && sec ? <><i className="sb-dot" style={{ background: sec.color }} />{sec.name} · </> : null}{when(n.updatedAt)}</small>
        </button>
        <div className="sb-card__tools">
          {confirmDel === n.id ? (
            <>
              <button type="button" className="sb-danger" onClick={() => { commit(removeNote(binder, n.id)); setConfirmDel(null); }}>Delete</button>
              <button type="button" className="sb-ghost" onClick={() => setConfirmDel(null)} aria-label="Keep note"><X size={14} /></button>
            </>
          ) : (
            <>
              <button type="button" className="sb-ghost" onClick={() => setEditing(`note:${n.id}`)} aria-label={`Rename ${n.title}`}><Pencil size={14} /></button>
              <button type="button" className="sb-ghost" onClick={() => setConfirmDel(n.id)} aria-label={`Delete ${n.title}`}><Trash2 size={14} /></button>
            </>
          )}
        </div>
      </div>
    );
  };

  return createPortal(
    <div className="sb" style={{ '--accent': color }}>
      <header className="sb-head">
        <button type="button" className="sb-back" onClick={onClose} aria-label="Back to Study Planner"><ArrowLeft size={18} /></button>
        <div className="sb-title">
          <h2>{label} binder</h2>
          <span>{binder.notes.length} note{binder.notes.length === 1 ? '' : 's'} · {binder.sections.length} section{binder.sections.length === 1 ? '' : 's'}</span>
        </div>
        <label className="sb-search">
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" aria-label="Search notes" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
        </label>
      </header>

      {(onSetExamDate || onOpenStudyLog) && (
        <div className="sb-info">
          <SubjectExamPanel bare subject={subject} subjectColors={subjectColors} examDates={examDates || {}} onSetExamDate={onSetExamDate} onOpenNotes={onOpenStudyLog} />
        </div>
      )}

      <div className="sb-body">
        <section className="sb-page" aria-label={searching ? 'Search results' : section.name}>
          <div className="sb-rings" aria-hidden="true"><i /><i /><i /></div>
          <div className="sb-page__inner">
            <div className="sb-page__head">
              {searching ? (
                <h3>{notes.length} result{notes.length === 1 ? '' : 's'} for “{query.trim()}”</h3>
              ) : editing === `section:${section.id}` ? (
                <InlineInput initial={section.name} max={30} placeholder="Section name" onCancel={() => setEditing(null)} onSave={(t) => { commit(patchSection(binder, section.id, { name: t })); setEditing(null); }} />
              ) : (
                <>
                  <h3><i className="sb-dot" style={{ background: section.color }} />{section.name}</h3>
                  <button type="button" className="sb-ghost" onClick={() => setEditing(`section:${section.id}`)} aria-label="Rename section"><Pencil size={14} /></button>
                  <span className="sb-count">{notes.length} note{notes.length === 1 ? '' : 's'}</span>
                </>
              )}
            </div>

            <div className="sb-grid">
              {!searching && (editing === 'new-note' ? (
                <div className="sb-card is-editing">
                  <InlineInput placeholder="New note title" onCancel={() => setEditing(null)} onSave={(t) => { const [next, note] = addNote(binder, uid, subject, section.id, t); commit(next); setEditing(null); setOpenNote(note); }} />
                </div>
              ) : (
                <button type="button" className="sb-new" onClick={() => setEditing('new-note')}><Plus size={22} /><span>New note</span></button>
              ))}
              {notes.map(card)}
            </div>

            {!searching && notes.length === 0 && binder.sections.length > 1 && (
              <button type="button" className="sb-remove-sec" onClick={() => { const next = removeSection(binder, section.id); commit(next); setSectionId(next.sections[0].id); }}>
                <Trash2 size={14} /> Remove this empty section
              </button>
            )}
            {searching && notes.length === 0 && <p className="sb-empty">No note titles match. Search looks at note and section names, not handwriting.</p>}
          </div>
        </section>

        <nav className="sb-tabs" aria-label="Sections">
          {binder.sections.map((s) => (
            <button key={s.id} type="button" className={`sb-tab${!searching && s.id === section.id ? ' is-on' : ''}`} style={{ '--tab': s.color }}
              onClick={() => { setQuery(''); setSectionId(s.id); setEditing(null); }} aria-pressed={!searching && s.id === section.id}>
              {s.name}
            </button>
          ))}
          {editing === 'new-section' ? (
            <div className="sb-tab-new"><InlineInput max={30} placeholder="Section name" onCancel={() => setEditing(null)} onSave={(t) => { const [next, sec] = addSection(binder, t); commit(next); setSectionId(sec.id); setQuery(''); setEditing(null); }} /></div>
          ) : (
            <button type="button" className="sb-tab sb-tab--add" onClick={() => setEditing('new-section')}><Plus size={14} /> Section</button>
          )}
        </nav>
      </div>

      {openNote && (
        <MyNotePad
          uid={uid}
          noteKey={openNote.noteKey}
          title={`${label} · ${openNote.title}`}
          afterBackup={pushBinder}
          onClose={() => { commit(patchNote(loadBinder(uid, subject), openNote.id, { updatedAt: Date.now() })); setOpenNote(null); }}
        />
      )}
    </div>,
    document.body,
  );
}
