import { Check } from 'lucide-react';
import './daily-bingo.css';

// Student dashboard: today's must-do tasks as a checklist (left of the Bingo). Built from the same plan rows as the
// Bingo (Dashboard todayPlan, kind 'must'), so it is always this student's own list and ticks the moment a task is done.
export default function TodayChecklist({ planItems }) {
  const items = (planItems || []).filter((p) => p.kind === 'must');
  if (!items.length) return null;
  const left = items.filter((p) => p.done !== true).length;
  return (
    <section className="todo" aria-label="Must do today">
      <header className="todo-head">
        <h2>Must do today</h2>
        <span className={`todo-count${left === 0 ? ' is-all' : ''}`}>{left === 0 ? 'All done' : `${items.length - left}/${items.length}`}</span>
      </header>
      <ul className="todo-list">
        {items.map((p) => {
          const Icon = p.icon;
          const done = p.done === true;
          return (
            <li key={p.key}>
              <button type="button" className={`todo-item${done ? ' is-done' : ''}`} onClick={p.onClick} aria-label={`${p.title}${done ? ', done' : ', not done'}`}>
                <span className="todo-box" aria-hidden="true">{done && <Check size={16} strokeWidth={3.5} />}</span>
                <span className="todo-text">
                  <b>{p.title}</b>
                  <small>{p.sub}</small>
                </span>
                {Icon && <Icon size={20} className="todo-icon" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
