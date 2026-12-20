import { useState } from 'react';
import { createPortal } from 'react-dom';

// Teacher tool: text students one at a time from the teacher's own phone/Mac (sms: link opens Messages with the
// number and text filled in; the teacher presses send). No group message, no SMS service, nothing stored online.
const TEMPLATES = [
  { id: 'join', label: 'Join the online class', text: 'Hi {name}, our online class is starting. Please join now. - Secret Study' },
];
const LINK_KEY = 'sapere:sms-class-link';

const nameOf = (s) => s.name || s.displayName || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Student';
const cleanPhone = (p) => String(p || '').replace(/[^\d+]/g, '');
const readLink = () => { try { return localStorage.getItem(LINK_KEY) || ''; } catch { return ''; } };

export default function SmsModal({ students, preselected = [], onClose }) {
  const [picked, setPicked] = useState(() => students.filter((s) => cleanPhone(s.phone) && (preselected.includes(s.id) || preselected.includes(s.uid))).map((s) => s.id));
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [text, setText] = useState(TEMPLATES[0].text);
  const [link, setLink] = useState(readLink);
  const [queue, setQueue] = useState(null); // ids being sent, in order
  const [step, setStep] = useState(0);

  const list = [...students].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const bodyFor = (s) => [text.replaceAll('{name}', nameOf(s).split(' ')[0]), link.trim()].filter(Boolean).join('\n');
  const smsHref = (s) => `sms:${cleanPhone(s.phone)}?&body=${encodeURIComponent(bodyFor(s))}`;
  const start = () => {
    try { localStorage.setItem(LINK_KEY, link.trim()); } catch { /* not remembered */ }
    setQueue(picked);
    setStep(0);
  };
  const current = queue ? students.find((s) => s.id === queue[step]) : null;

  const btn = { padding: '12px 18px', borderRadius: 12, border: 0, fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer', textAlign: 'center', textDecoration: 'none' };
  const primary = { ...btn, background: '#6366f1', color: '#fff' };
  const quiet = { ...btn, background: '#f1f5f9', color: '#334155' };
  const field = { width: '100%', padding: '10px 12px', borderRadius: 12, border: '1px solid #e2e8f0', font: 'inherit', fontWeight: 600, color: '#1e1b4b' };
  const label = { display: 'block', fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', margin: '14px 0 6px' };

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(15,23,42,0.5)', display: 'grid', placeItems: 'center', padding: 16 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-label="Send text messages" style={{ width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 22, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, color: '#1e1b4b' }}>Send message</h3>
          <button type="button" style={quiet} onClick={onClose}>Close</button>
        </div>

        {!queue && (
          <>
            <span style={label}>Students ({picked.length} selected)</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
              {list.map((s) => {
                const on = picked.includes(s.id);
                const has = Boolean(cleanPhone(s.phone));
                return (
                  <button key={s.id} type="button" disabled={!has} aria-pressed={on} onClick={() => toggle(s.id)}
                    style={{ padding: '8px 12px', borderRadius: 10, border: `2px solid ${on ? '#6366f1' : '#e2e8f0'}`, background: on ? '#f5f3ff' : '#fff', color: on ? '#4f46e5' : '#475569', fontWeight: 800, fontSize: '0.82rem', cursor: has ? 'pointer' : 'not-allowed', opacity: has ? 1 : 0.45 }}>
                    {nameOf(s)}{!has && ' · no number'}
                  </button>
                );
              })}
            </div>
            <label style={label} htmlFor="sms-template">Message</label>
            <select id="sms-template" value={templateId} style={field}
              onChange={(e) => { setTemplateId(e.target.value); setText(TEMPLATES.find((t) => t.id === e.target.value).text); }}>
              {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <textarea aria-label="Message text" value={text} onChange={(e) => setText(e.target.value)} rows={4} style={{ ...field, marginTop: 8, resize: 'vertical' }} />
            <label style={label} htmlFor="sms-link">Class link (optional)</label>
            <input id="sms-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" style={field} />
            <button type="button" disabled={!picked.length || !text.trim()} onClick={start}
              style={{ ...primary, width: '100%', marginTop: 16, opacity: picked.length && text.trim() ? 1 : 0.5 }}>
              Send to {picked.length} one by one
            </button>
          </>
        )}

        {queue && current && (
          <>
            <p style={{ fontWeight: 800, color: '#1e1b4b', marginBottom: 4 }}>{step + 1} of {queue.length}: {nameOf(current)}</p>
            <p style={{ margin: '0 0 8px', color: '#64748b', fontSize: '0.85rem' }}>{current.phone}</p>
            <p style={{ whiteSpace: 'pre-wrap', background: '#f1f5f9', borderRadius: 12, padding: 12, color: '#334155' }}>{bodyFor(current)}</p>
            {/* A real link so iPhone/iPad open Messages; moving on happens in the same tap. */}
            <a key={current.id} href={smsHref(current)} onClick={() => setTimeout(() => setStep((n) => n + 1), 300)} style={{ ...primary, display: 'block' }}>
              Open message for {nameOf(current)}
            </a>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="button" style={{ ...quiet, flex: 1 }} onClick={() => setStep((n) => n + 1)}>Skip</button>
              <button type="button" style={{ ...quiet, flex: 1 }} onClick={() => setQueue(null)}>Back</button>
            </div>
          </>
        )}

        {queue && !current && (
          <>
            <p style={{ fontWeight: 800, color: '#047857' }}>All {queue.length} messages opened.</p>
            <button type="button" style={{ ...primary, width: '100%' }} onClick={onClose}>Done</button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
