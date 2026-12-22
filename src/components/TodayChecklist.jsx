import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { todayKey } from '../utils/bingoActivity';
import './daily-bingo.css';

// Student dashboard: today's must-do tasks as a checklist (left of the Bingo). Built from the same plan rows as the
// Bingo (Dashboard todayPlan, kind 'must'), so it is always this student's own list and ticks the moment a task is done.
// The student can add more: any other plan row (OC daily, Exam Prep, ...) or a task of their own. Those picks live on
// this device for today only (localStorage) — no Firestore reads or writes.
const MAX_CUSTOM = 8;
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

// Ticks this device has already drawn. A tick is drawn by hand once: when the app opens, or when the student comes back
// to the Dashboard after finishing a task. After that it is simply there.
const drawnTicks = new Set();
function Tick({ id }) {
  const [fresh] = useState(() => !drawnTicks.has(id));
  useEffect(() => { drawnTicks.add(id); }, [id]);
  return <Check size={16} strokeWidth={3.5} className={fresh ? 'is-drawing' : undefined} />;
}

export default function TodayChecklist({ uid, planItems }) {
  const storeKey = `sapere:todoExtra:v1:${uid}:${todayKey()}`;
  const [extra, setExtra] = useState(() => read(storeKey)); // { keys: string[], custom: {id,text,done}[] }
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => { setExtra(read(storeKey)); }, [storeKey]);
  const save = (next) => { setExtra(next); try { localStorage.setItem(storeKey, JSON.stringify(next)); } catch { /* storage blocked: kept for this visit only */ } };

  const plan = planItems || [];
  const keys = extra.keys || [];
  const custom = extra.custom || [];
  const musts = plan.filter((p) => p.kind === 'must');
  const picked = plan.filter((p) => p.kind !== 'must' && keys.includes(p.key));
  const choices = useMemo(() => plan.filter((p) => p.kind !== 'must' && !keys.includes(p.key)), [plan, keys]);
  if (!musts.length && !picked.length && !custom.length && !choices.length) return null;

  const rows = [
    ...musts.map((p) => ({ ...p, removable: false })),
    ...picked.map((p) => ({ ...p, removable: true, onRemove: () => save({ ...extra, keys: keys.filter((k) => k !== p.key) }) })),
    ...custom.map((c) => ({
      key: `c-${c.id}`, title: c.text, sub: 'My task', done: c.done, removable: true,
      onClick: () => { drawnTicks.delete(`${storeKey}:c-${c.id}`); save({ ...extra, custom: custom.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) }); },
      onRemove: () => save({ ...extra, custom: custom.filter((x) => x.id !== c.id) }),
    })),
  ];
  const left = rows.filter((r) => r.done !== true).length;
  const addCustom = (e) => {
    e.preventDefault();
    const t = text.trim().slice(0, 60);
    if (!t || custom.length >= MAX_CUSTOM) return;
    save({ ...extra, custom: [...custom, { id: Date.now().toString(36), text: t, done: false }] });
    setText('');
  };

  return (
    <section className="todo" aria-label="Must do today">
      <header className="todo-head">
        <h2>Must do</h2>
        <span className={`todo-count${left === 0 ? ' is-all' : ''}`}>{left === 0 ? 'All done' : `${rows.length - left}/${rows.length}`}</span>
      </header>
      <ul className="todo-list">
        {rows.map((p, i) => {
          const Icon = p.icon;
          const done = p.done === true;
          return (
            <li key={p.key} className="todo-li" style={{ '--i': i }}>
              <button type="button" className={`todo-item${done ? ' is-done' : ''}`} onClick={p.onClick} aria-label={`${p.title}${done ? ', done' : ', not done'}`}>
                <span className="todo-box" aria-hidden="true">{done && <Tick id={`${storeKey}:${p.key}`} />}</span>
                <span className="todo-text">
                  <b>{p.title}</b>
                  <small>{p.sub}</small>
                </span>
                {Icon && <Icon size={20} className="todo-icon" aria-hidden="true" />}
              </button>
              {p.removable && <button type="button" className="todo-x" onClick={p.onRemove} aria-label={`Remove ${p.title}`}><X size={14} strokeWidth={3} /></button>}
            </li>
          );
        })}
      </ul>
      {adding ? (
        <div className="todo-add">
          {choices.map((p) => (
            <button key={p.key} type="button" className="todo-pick" onClick={() => save({ ...extra, keys: [...keys, p.key] })}><Plus size={14} strokeWidth={3} /> {p.title}</button>
          ))}
          {custom.length < MAX_CUSTOM && (
            <form onSubmit={addCustom} className="todo-form">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="My own task" aria-label="My own task" autoFocus />
              <button type="submit" disabled={!text.trim()}>Add</button>
            </form>
          )}
          <button type="button" className="todo-close" onClick={() => setAdding(false)}>Done adding</button>
        </div>
      ) : (
        <button type="button" className="todo-addbtn" onClick={() => setAdding(true)}><Plus size={16} strokeWidth={3} /> Add to my list</button>
      )}
    </section>
  );
}
