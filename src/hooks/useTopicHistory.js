import { useEffect, useRef, useState } from 'react';
import { loadTopicHistory } from '../services/topicHistoryService';

const SETTLE_MS = 4000;

/**
 * One student's Daily Practice results per topic: { days, failed }; days is null until loaded. Read from the server only
 * when `signal` has changed since the last read (see loadTopicHistory). Pass null while the signal itself is loading.
 */
export default function useTopicHistory(uid, source, signal) {
  const [state, setState] = useState({ uid: '', days: null, failed: false });
  const loadedFor = useRef('');
  useEffect(() => {
    if (!uid || signal === null) return undefined;
    let cancelled = false;
    const load = () => loadTopicHistory(uid, source, signal)
      .then((days) => { if (!cancelled) { loadedFor.current = uid; setState({ uid, days, failed: false }); } })
      .catch((err) => {
        console.warn('Practice by topic not loaded:', err?.code || err);
        if (!cancelled) setState((cur) => (cur.uid === uid && cur.days ? cur : { uid, days: {}, failed: true }));
      });
    // A change seen live: the history is a separate write and can land a moment after the result.
    const timer = window.setTimeout(load, loadedFor.current === uid ? SETTLE_MS : 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [uid, source, signal]);
  return state.uid === uid ? state : { days: null, failed: false };
}
