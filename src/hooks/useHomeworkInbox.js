import { useEffect, useState } from 'react';
import { deleteHomework, excuseHomework, fetchHomeworkAssignments, fetchPendingSubmissions, lastDashboardSessions } from '../services/homeworkService';
import { useToast } from '../context/ToastContext';

// The teacher Dashboard's homework: submissions waiting for a check, and homework that is set but not checked yet.
// `items` / `assigned` are null while loading; `failed` says which of the two could not be loaded.
export default function useHomeworkInbox() {
  const [items, setItems] = useState(null);
  const [assigned, setAssigned] = useState(() => lastDashboardSessions()?.list || null);
  const [failed, setFailed] = useState({ items: false, assigned: false });
  const [closingId, setClosingId] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    const load = (fetcher, set, key) => fetcher()
      .then((list) => { if (!cancelled) set(list); })
      .catch((err) => {
        console.warn(`[homework] ${key} load failed:`, err?.message || err);
        if (cancelled) return;
        set([]);
        setFailed((f) => ({ ...f, [key]: true }));
      });
    load(fetchPendingSubmissions, setItems, 'items');
    load(fetchHomeworkAssignments, setAssigned, 'assigned');
    return () => { cancelled = true; };
  }, []);

  const closeAssignment = async (assignment, kind) => {
    const name = assignment.studentName || 'this student';
    const question = kind === 'delete'
      ? `Delete this homework for ${name}? It will disappear from their app and their history.`
      : `Excuse ${name} from this homework? It will leave their to-do list and show as Excused in their history.`;
    if (!window.confirm(question)) return;
    setClosingId(assignment.id);
    try {
      await (kind === 'delete' ? deleteHomework : excuseHomework)(assignment.id);
      setAssigned((prev) => prev.filter((a) => a.id !== assignment.id));
      showToast(kind === 'delete' ? 'Homework deleted.' : 'Homework excused.', 'success');
    } catch (err) {
      console.warn('[homework] close assignment failed:', err?.code || err?.message || err);
      showToast('Could not update this homework. Please try again.', 'error');
    } finally {
      setClosingId(null);
    }
  };

  const markChecked = (id) => {
    setItems((prev) => (prev || []).filter((i) => i.id !== id));
    setAssigned((prev) => (prev || []).filter((a) => a.id !== id));
  };

  return { items, assigned, failed, closingId, closeAssignment, markChecked };
}
