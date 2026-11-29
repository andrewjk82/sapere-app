import { useContext } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronRight } from 'lucide-react';
import { StudyHubContext } from './studyHubContext';

/**
 * One entry of the Daily Study hub: a row in the list on the left and, while selected, its preview in the pane on the
 * right (on a phone the preview opens under the row). The owner keeps its own data, dialogs and start logic.
 */
const HubItem = ({ id, icon: Icon, title, sub, tone = 'plain', done = false, badge, text, actions = [], children }) => {
  const { selected, select, host, wide } = useContext(StudyHubContext);
  const on = selected === id;

  const preview = on && (
    <div className={`hub-view hub-tone--${tone}`}>
      <span className="hub-view__ico"><Icon aria-hidden="true" /></span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      <div className="hub-view__actions">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            className={`hub-btn${a.secondary ? ' hub-btn--soft' : ''}`}
            onClick={a.onClick}
            disabled={a.disabled}
          >
            {a.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  );

  return (
    <>
      <button type="button" className={`hub-row hub-tone--${tone}${on ? ' is-on' : ''}${done ? ' is-done' : ''}`} onClick={() => select(id)} aria-pressed={on}>
        <span className="hub-row__ico"><Icon aria-hidden="true" /></span>
        <span className="hub-row__main">
          <strong>{title}</strong>
          {sub && <span>{sub}</span>}
        </span>
        {badge && <span className="hub-row__badge">{badge}</span>}
        {done ? <Check size={20} className="hub-row__check" aria-label="Done" /> : <ChevronRight size={20} className="hub-row__go" aria-hidden="true" />}
      </button>
      {wide ? preview && host && createPortal(preview, host) : preview}
    </>
  );
};

export default HubItem;
