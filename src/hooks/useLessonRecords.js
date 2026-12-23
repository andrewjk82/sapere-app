import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchDashboardSessions, lastDashboardSessions } from '../services/homeworkService';
import { missingRecords } from '../utils/lessonRecords';

// Past lessons with nothing written down, for the teacher Dashboard. `lessons` is null while loading.
// Shares the one read of recent lessons with the homework lists.
export default function useLessonRecords() {
  const [sessions, setSessions] = useState(() => lastDashboardSessions()?.sessions || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchDashboardSessions()
      .then((list) => { if (!cancelled) setSessions(list); })
      .catch((err) => {
        console.warn('[lesson records] load failed:', err?.message || err);
        if (!cancelled) { setSessions([]); setFailed(true); }
      });
    return () => { cancelled = true; };
  }, []);

  const lessons = useMemo(() => (sessions ? missingRecords(sessions) : null), [sessions]);
  // patches: Map(sessionId → saved fields)
  const applySaved = useCallback((patches) => setSessions((list) => (list || []).map((s) => (patches.has(s.id) ? { ...s, ...patches.get(s.id) } : s))), []);
  return { lessons, sessions, failed, applySaved };
}
