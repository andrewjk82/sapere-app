import { useMemo, useState } from 'react';
import { arrayUnion, doc, writeBatch } from 'firebase/firestore';
import { lessonChanged } from '../../utils/lessonChanged';
import { db } from '../../firebase/config';
import { getPastPaper } from '../../services/contentLoader';
import { paperAssignments, papersToReview, resultText, reviewItems } from '../../utils/pastPapers';
import { useToast } from '../../context/ToastContext';
import { ReviewPage } from './ExamMistakes';
import PaperMarkModal from './PaperMarkModal';

// Past papers set in these lessons: what is still to mark first, then what has been marked (open it again to correct it).
// Wrong questions open from the question bank to solve together; in a group, one that several students missed comes up once.
const SHOWN = 5;
const shortDate = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '');

export default function PaperMarkList({ sessions, patchSessions, showWho = false }) {
  const [all, setAll] = useState(false);
  const [marking, setMarking] = useState(null);
  const list = useMemo(() => paperAssignments(sessions), [sessions]);
  const { showToast } = useToast();
  const toReview = useMemo(() => papersToReview(sessions), [sessions]);
  const [review, setReview] = useState(null); // { paper, data }
  const [opening, setOpening] = useState('');
  const items = useMemo(() => {
    const entry = review && toReview.find((e) => e.paper.id === review.paper.id);
    return entry ? reviewItems(entry, review.data) : [];
  }, [review, toReview]);

  const openReview = async (paper) => {
    setOpening(paper.id);
    try {
      setReview({ paper, data: await getPastPaper(paper.id) });
    } catch {
      showToast('Could not load the paper. Try again.', 'error');
    }
    setOpening('');
  };
  const setReviewed = (item, on) => patchSessions((cur) => cur.map((s) => {
    const result = s.paperMarks?.[review.paper.id];
    if (!result || !item.who.some((w) => w.id === s.id)) return s;
    const others = (result.reviewed || []).filter((id) => id !== item.id);
    return { ...s, paperMarks: { ...s.paperMarks, [review.paper.id]: { ...result, reviewed: on ? [...others, item.id] : others } } };
  }));
  const done = async (item) => {
    setReviewed(item, true);
    try {
      const batch = writeBatch(db);
      item.who.forEach((w) => batch.update(doc(db, 'sessions', w.id), { [`paperMarks.${review.paper.id}.reviewed`]: arrayUnion(item.id), ...lessonChanged() }));
      await batch.commit();
    } catch (err) {
      console.error(err);
      setReviewed(item, false);
      showToast('Could not save. Try again.', 'error');
    }
  };

  if (!list.length && !marking && !review) return null;
  return (
    <>
      <p className="cls-modal-label">Past papers</p>
      <ul className="cls-hw cls-pm-list">
        {(all ? list : list.slice(0, SHOWN)).map((item) => (
          <li key={`${item.session.id}:${item.paper.id}`}>
            <span className={`cls-hw-state${item.result ? ' is-in' : ''}`}>{item.result ? resultText(item.result) : 'To mark'}</span>
            <span className="cls-hw-text">{showWho && item.session.studentName ? `${item.session.studentName}: ` : ''}{item.paper.title}</span>
            <span className="cls-muted">{shortDate(item.session.date)}</span>
            <button type="button" className="cls-link" onClick={() => setMarking(item)}>{item.result ? 'Open' : 'Mark'}</button>
          </li>
        ))}
      </ul>
      {!all && list.length > SHOWN && <button type="button" className="cls-link" onClick={() => setAll(true)}>Show all {list.length}</button>}
      {toReview.length > 0 && (
        <div className="cls-hw-actions">
          {(all ? toReview : toReview.slice(0, SHOWN)).map((e) => (
            <button key={e.paper.id} type="button" className="cls-act cls-act--mistake" disabled={opening === e.paper.id} onClick={() => openReview(e.paper)}>
              Solve together ({e.count}){toReview.length > 1 ? ` · ${e.paper.title}` : ''}
            </button>
          ))}
        </div>
      )}
      {review && <ReviewPage items={items} onDone={done} onClose={() => setReview(null)} />}
      {marking && (
        <PaperMarkModal
          {...marking}
          onSaved={(fields) => patchSessions((cur) => cur.map((s) => (s.id === marking.session.id ? { ...s, ...fields } : s)))}
          onClose={() => setMarking(null)}
        />
      )}
    </>
  );
}
