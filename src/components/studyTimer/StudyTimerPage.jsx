import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { doc, setDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { useToast } from '../../context/ToastContext';
import { randomSubjectColor } from '../../utils/subjectColors';
import SubjectStopwatch from './SubjectStopwatch';
import DriveRestoreBanner from './DriveRestoreBanner';
import StudyNotesPage from './StudyNotesPage';
import StudyStatsCharts from './StudyStatsCharts';
import StudyTimeLeaderboard from './StudyTimeLeaderboard';
import { studySubjectsFor } from '../../utils/studySubjects';
import { useStudyTimer } from '../../context/studyTimerStore';

/**
 * Study Timer page: per-subject stopwatch + auto stats on the left,
 * study-time leaderboard (icon + rank only) on the right. See
 * src/services/studyTimeService.js for the low-traffic data model.
 */
const StudyTimerPage = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { showToast } = useToast();
  const [isMobile] = useState(window.innerWidth < 768);
  // The session (and its last flush / all-time total) lives app-wide — see context/StudyTimerContext.jsx.
  const { subject: activeSubject, lastFlush, myTotalSec } = useStudyTimer();
  const [notesRefreshKey, setNotesRefreshKey] = useState(0);
  const [view, setView] = useState('timer'); // 'timer' | 'notes'
  const [logSubject, setLogSubject] = useState(null); // subject the Study log opens on (set from a subject's notebook)

  const subjects = useMemo(() => studySubjectsFor(profile), [profile]);

  const subjectColors = profile?.studySubjectColors || {};
  const examDates = profile?.studySubjectExamDates || {};

  const handleSetExamDate = async (subjectName, dateStr) => {
    if (!user?.uid) return;
    try {
      await setDoc(doc(db, 'users', user.uid), { studySubjectExamDates: { [subjectName]: dateStr } }, { merge: true });
    } catch (e) {
      console.warn('[studytime] exam date save failed:', e?.code || e);
      showToast?.('Could not save that exam date — try again.', 'error');
    }
  };
  const assigningColorRef = useRef(new Set());
  const lastAssignedColorRef = useRef(null);

  const handleSetSubjectColor = async (subjectName, color) => {
    if (!user?.uid) return;
    try {
      await setDoc(doc(db, 'users', user.uid), { studySubjectColors: { [subjectName]: color } }, { merge: true });
    } catch (e) {
      console.warn('[studytime] color save failed:', e?.code || e);
      showToast?.('Could not save that color — try again.', 'error');
    }
  };

  // First time a subject shows up with no saved color, hand it a random one
  // from the palette — a single small merge write, then the live profile
  // listener carries it back down (no local/optimistic state needed).
  useEffect(() => {
    subjects.forEach((s) => {
      if (subjectColors[s] || assigningColorRef.current.has(s)) return;
      assigningColorRef.current.add(s);
      const color = randomSubjectColor(lastAssignedColorRef.current);
      lastAssignedColorRef.current = color;
      handleSetSubjectColor(s, color).finally(() => assigningColorRef.current.delete(s));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects, subjectColors, user?.uid]);

  const handleAddSubject = async (name) => {
    const trimmed = name.trim();
    if (!trimmed || !user?.uid) return;
    if (subjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      showToast?.('That subject is already in your list.', 'info');
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid), {
        customStudySubjects: arrayUnion(trimmed),
        hiddenStudySubjects: arrayRemove(trimmed), // re-adding a previously-hidden name un-hides it
      }, { merge: true });
    } catch (e) {
      console.warn('[studytime] add subject failed:', e?.code || e);
      showToast?.('Could not add that subject — try again.', 'error');
    }
  };

  const handleRemoveSubject = async (name) => {
    if (!name || !user?.uid) return;
    if (subjects.length <= 1) {
      showToast?.("You need at least one subject — add another before removing this one.", 'info');
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid), { hiddenStudySubjects: arrayUnion(name) }, { merge: true });
    } catch (e) {
      console.warn('[studytime] remove subject failed:', e?.code || e);
      showToast?.('Could not remove that subject — try again.', 'error');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="app-page">
      <div className="app-page__header" style={{ marginBottom: 20 }}>
        <div className="app-page__title">
          <h2>Study Planner</h2>
          <p>Start the clock, pick a subject, and watch your progress add up.</p>
        </div>
      </div>

      {view === 'timer' && <DriveRestoreBanner uid={user?.uid} hasBackup={Boolean(profile?.driveNotesBackup)} />}

      {view === 'notes' && (
        <StudyNotesPage
          uid={user?.uid}
          subjects={subjects}
          subjectColors={subjectColors}
          initialSubject={logSubject || activeSubject || 'all'}
          refreshKey={notesRefreshKey}
          onBack={() => { setView('timer'); setLogSubject(null); }}
        />
      )}

      <div style={{ display: view === 'timer' ? 'grid' : 'none', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) minmax(320px, 0.3fr)', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <SubjectStopwatch
            uid={user?.uid}
            subjectColors={subjectColors}
            onSetSubjectColor={handleSetSubjectColor}
            onAddSubject={handleAddSubject}
            onRemoveSubject={handleRemoveSubject}
            onNotesSaved={() => setNotesRefreshKey((k) => k + 1)}
            examDates={examDates}
            onSetExamDate={handleSetExamDate}
            onOpenStudyLog={(s) => { setLogSubject(s); setView('notes'); window.scrollTo({ top: 0 }); }}
          />
          <StudyStatsCharts uid={user?.uid} lastFlush={lastFlush} subjectColors={subjectColors} />
        </div>
        <StudyTimeLeaderboard uid={user?.uid} profile={profile} myTotalSec={myTotalSec} lastFlush={lastFlush} />
      </div>
    </motion.div>
  );
};

export default StudyTimerPage;
