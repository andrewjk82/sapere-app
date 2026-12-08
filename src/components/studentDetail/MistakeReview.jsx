import { useMemo, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { ReviewPage } from '../class/ExamMistakes';
import { examMistakes, markReviewed } from '../../utils/examMistakes';

/**
 * "Review the mistakes" (teacher, student page): the same screen as the Class page's exam-mistake review — one missed
 * OC / Selective / Scholarship question at a time with a highlighter and notepad — for this student only.
 * No Firestore read: the ids are on the student document the page already listens to.
 */
export default function MistakeReview({ student }) {
  const [open, setOpen] = useState(false);
  const [reviewedTick, setReviewedTick] = useState(0);
  const name = String(student?.firstName || student?.name || 'this student').trim().split(/\s+/)[0];
  const items = useMemo(
    () => examMistakes([{ id: student?.id, name, specialWeekly: student?.specialWeekly }]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reviewedTick re-reads this device's reviewed list
    [student?.id, name, student?.specialWeekly, reviewedTick],
  );
  const done = (item) => { item.who.forEach((w) => markReviewed(w.id, item.id)); setReviewedTick((n) => n + 1); };

  // Only students with the special tests switched on (or that still have questions to review) get the button.
  if (student?.scholarshipEnabled !== true && items.length === 0 && !open) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="app-button"
        title="Go through the OC / Selective / Scholarship questions this student missed, one at a time"
        style={{ padding: '8px 16px', borderRadius: 12, background: '#fff1f2', color: '#be123c', fontWeight: 700, border: '1px solid #fecdd3', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
      >
        <ClipboardCheck size={16} />
        Review the mistakes
        {items.length > 0 && <span style={{ background: '#be123c', color: '#fff', borderRadius: 99, padding: '0 7px', fontSize: '0.72rem', lineHeight: '18px' }}>{items.length}</span>}
      </button>
      {open && <ReviewPage items={items} onDone={done} onClose={() => setOpen(false)} />}
    </>
  );
}
