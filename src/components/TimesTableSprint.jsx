import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { dailyTasksLeft } from '../utils/dailyTasksLeft';
import SprintHub from './sprint/SprintHub';
import SprintRunner from './sprint/SprintRunner';
import { markSprintIntroSeen } from '../services/timesTableSprintService';
import './sprint/sprint.css';

/**
 * Daily Challenge tab: the five-sprint hub, or one sprint's run once a card
 * is picked. `key={typeId}` gives every sprint a fresh runner (its own board,
 * listener and state).
 */
const TimesTableSprint = ({ onBack, onGoStudy, setIsLocked, onQuizActiveChange }) => {
  const { user, isAdmin } = useAuth();
  const { profile } = useProfile();
  const [typeId, setTypeId] = useState(null);

  // Clears the dashboard card's "New" badge the first time the tab opens.
  useEffect(() => { if (!isAdmin) markSprintIntroSeen(user?.uid); }, [user?.uid, isAdmin]);

  // Sprints open once today's must-do rounds are done. Only the hub is gated, so a run already under way is never
  // pulled away. The teacher is never gated; nothing is locked until the profile has loaded.
  const tasksLeft = !isAdmin && profile ? dailyTasksLeft(profile) : [];

  if (!typeId && tasksLeft.length > 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="app-page">
        <div className="tts-hub">
          <div className="tts-hub__head">
            <div>
              <h2>Daily Challenge</h2>
              <p>Five weekly sprints</p>
            </div>
          </div>
          <div className="tts-gate" role="status">
            <span className="tts-gate__icon" aria-hidden="true">🔒</span>
            <h3>Finish today's tasks first</h3>
            <p>Sprints unlock once these are done.</p>
            <ul className="tts-gate__list">
              {tasksLeft.map((t) => (<li key={t.key}><span aria-hidden="true">○</span>{t.label}</li>))}
            </ul>
            <button type="button" className="tts-gate__go" onClick={onGoStudy}>Go to Daily Study</button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!typeId) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="app-page">
        <SprintHub uid={user?.uid} onPick={setTypeId} onBack={onBack} />
      </motion.div>
    );
  }
  return (
    <SprintRunner
      key={typeId}
      typeId={typeId}
      onBack={() => setTypeId(null)}
      setIsLocked={setIsLocked}
      onQuizActiveChange={onQuizActiveChange}
    />
  );
};

export default TimesTableSprint;
