import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crosshair } from 'lucide-react';
import { getChapterQuestions } from '../services/contentLoader';
import { isTestable } from '../utils/scholarshipTest';
import { weakChaptersFromHistory, pickWeakSet, WEAK_PER_CHAPTER } from '../utils/weakChapters';
import ScholarshipTest from './ScholarshipTest';
import HubItem from './challenge/HubItem';

/**
 * Daily Study card "Weak spots": 10 random questions from each of the chapters this student gets wrong most (worked out
 * from their Daily Study history), on the same test screen as the daily sets — score, review, history kept on the device.
 * Questions come from the content files (no Firestore). Unlimited: each start draws a new set, unseen questions first.
 */
const WeakChapterCard = ({ profile, history }) => {
  const [open, setOpen] = useState(false);
  const weak = useMemo(() => weakChaptersFromHistory(history), [history]);
  const ids = useMemo(() => weak.map((c) => c.chapterId), [weak]);
  const ready = weak.length > 0;
  const names = weak.map((c) => c.title).join(', ');

  return (
    <>
      <HubItem
        id="weak-chapters"
        icon={Crosshair}
        title="Weak spots"
        sub={ready ? `${weak.length} chapter${weak.length === 1 ? '' : 's'} to fix` : 'Needs more practice data'}
        tone="plain"
        text={ready
          ? `${WEAK_PER_CHAPTER} random questions from each chapter you miss most: ${names}.`
          : 'Do a few more Daily Practice rounds. Then this builds a set from the chapters you get wrong most.'}
        actions={ready ? [{ label: 'Start', onClick: () => setOpen(true) }] : []}
      />
      {open && ready && createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 2100, background: '#f6f1ff', overflowY: 'auto', padding: '16px 12px 40px' }}>
          <ScholarshipTest
            topic={{ id: 'weak-chapters', title: 'Weak spots', code: '' }}
            chapter={{ id: 'weak-chapters', title: 'Weak spots' }}
            profile={profile}
            storageId="weak:chapters"
            startLabel="Start weak-spot set"
            seconds={90 * 60}
            size={WEAK_PER_CHAPTER * ids.length}
            homeNote={`${WEAK_PER_CHAPTER} questions from each of: ${names}. Answers and solutions after you submit, then review each question step by step.`}
            loadQuestions={() => Promise.all(ids.map((cid) => getChapterQuestions(cid)
              .then((qs) => (qs || []).map((q) => ({ ...q, _chapterId: cid })))))
              .then((lists) => lists.flat().filter((q) => isTestable([q])))}
            pickQuestions={({ questions, state }) => {
              const set = pickWeakSet({ questions, chapterIds: ids, done: state.done });
              return { questionIds: set.questionIds, round: set.reused ? state.round + 1 : state.round };
            }}
            onBack={() => setOpen(false)}
          />
        </div>,
        document.body,
      )}
    </>
  );
};

export default WeakChapterCard;
