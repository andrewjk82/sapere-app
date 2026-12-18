// The page a student gets when the app is opened without internet (only where the teacher turned offline mode on).
// Everything comes from this device; nothing here talks to the network. Answers are kept question by question, in the
// same form Daily Practice uses, and the app sends them once it is open online again.
import { useEffect, useMemo, useRef, useState } from 'react';
import MathView from '../src/components/MathView';
import WorkedSolutionSteps from '../src/components/challenge/WorkedSolutionSteps';
import { idbGet, idbUpdate } from '../src/utils/idbStore';
import { getOfflineUser, offlineProgressKey, offlineSetsKey } from '../src/utils/offlineAccess';
import { answerOffline, nextQuestion, startProgress } from '../src/utils/offlineProgress';
import { FIRST_TRY, HINT_TRY, retryHints, sessionScore } from '../src/utils/answerAttempts';
import { gradeMcSelection, isDisplayedOptionCorrect, permutation, prepareShuffledMcOptions } from '../src/utils/mcOptionShuffle';
import { toDisplayText } from '../src/utils/mathPreprocess';

const setState = (set, p) => (p?.finishedAt ? 'done' : p ? 'started' : 'new');

function Option({ option, letter, state, disabled, onPick }) {
  const figure = typeof option === 'object' ? option?.graphData : null;
  const image = typeof option === 'object' ? option?.imageUrl : '';
  return (
    <button type="button" className={`of-option ${state}`} aria-pressed={state === 'picked'} disabled={disabled} onClick={onPick}>
      <span className="of-letter">{letter}</span>
      <span className="of-option-body">
        <MathView content={toDisplayText(option)} graphData={figure || undefined} />
        {image && <img src={image} alt="" />}
      </span>
      {state === 'right' && <span className="of-tag">Correct</span>}
      {state === 'wrong' && <span className="of-tag">Your answer</span>}
    </button>
  );
}

function Quiz({ set, progress, onSave, onLeave }) {
  // `view` is the question on screen; after it is settled it stays up until Next.
  const [index, setIndex] = useState(() => nextQuestion(set, progress));
  const [picked, setPicked] = useState(null);
  const [missed, setMissed] = useState([]);          // options already tried on this question
  const [settled, setSettled] = useState(null);       // { correct } once no more tries count
  const [saving, setSaving] = useState(false);
  const top = useRef(null);
  const source = set.questions[index];
  const order = progress.orders?.[index];
  const { q, options } = useMemo(() => {
    const copy = { ...source };
    return { q: copy, options: prepareShuffledMcOptions(copy, { order }) };
  }, [source, order]);
  const attempt = settled ? null : (progress.results[index] ? HINT_TRY : FIRST_TRY);

  useEffect(() => { top.current?.focus(); window.scrollTo(0, 0); }, [index]);

  const check = async () => {
    if (picked === null || saving) return;
    const text = toDisplayText(options[picked]);
    const correct = gradeMcSelection(q, text, picked, options);
    const next = answerOffline(progress, { set, index, question: source, text, optionIndex: picked, correct });
    setSaving(true);
    const ok = await onSave(next);
    setSaving(false);
    if (!ok) return;                                  // the page says so; the answer can be checked again
    if (correct || attempt === HINT_TRY) setSettled({ correct });
    else { setMissed([picked]); setPicked(null); }
  };
  const next = () => {
    if (progress.finishedAt) { onLeave(); return; }
    setIndex(nextQuestion(set, progress)); setPicked(null); setMissed([]); setSettled(null);
  };

  const stateOf = (i) => {
    if (settled) return isDisplayedOptionCorrect(q, options, i) ? 'right' : i === picked ? 'wrong' : 'quiet';
    if (missed.includes(i)) return 'tried';
    return i === picked ? 'picked' : '';
  };

  return (
    <main className="of-main">
      <div className="of-bar">
        <button type="button" className="of-link" onClick={onLeave}>All sets</button>
        <b ref={top} tabIndex={-1}>Question {index + 1} of {set.questions.length}</b>
      </div>
      <progress className="of-progress" max={set.questions.length} value={index + (settled ? 1 : 0)} aria-label="Progress" />
      <section className="of-card">
        {q.topicTitle && <p className="of-topic">{q.topicTitle}</p>}
        <div className="of-question">
          <MathView content={q.question} graphData={q.graphData || undefined} />
          {q.questionImage && <img src={q.questionImage} alt="" />}
        </div>
        {attempt === HINT_TRY && (
          <div className="of-note hint" role="status">
            <b>Not quite. Here is a hint, then try once more for half points.</b>
            {retryHints(source)[0].lines.map((line, i) => <MathView key={i} content={line} />)}
          </div>
        )}
        <div className="of-options">
          {options.map((o, i) => (
            <Option key={i} option={o} letter={String.fromCharCode(65 + i)} state={stateOf(i)} disabled={Boolean(settled) || missed.includes(i)} onPick={() => setPicked(i)} />
          ))}
        </div>
        {settled ? (
          <>
            <div className={`of-note ${settled.correct ? 'good' : 'bad'}`} role="status"><b>{settled.correct ? 'Correct!' : 'Not this time. Look at the correct answer and the solution.'}</b></div>
            <button type="button" className="of-main-button" onClick={next}>{progress.finishedAt ? 'Finish set' : 'Next question'}</button>
            <WorkedSolutionSteps question={source} compact />
          </>
        ) : (
          <button type="button" className="of-main-button" disabled={picked === null || saving} onClick={check}>Check answer</button>
        )}
      </section>
    </main>
  );
}

export default function OfflineApp() {
  const [uid] = useState(getOfflineUser);
  const [sets, setSets] = useState(null);
  const [progress, setProgress] = useState({});
  const [openId, setOpenId] = useState(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => {
    if (!uid) { setSets([]); return; }
    Promise.all([idbGet(offlineSetsKey(uid)), idbGet(offlineProgressKey(uid))]).then(([record, saved]) => {
      setProgress(saved || {});
      setSets(record?.sets || []);
    });
  }, [uid]);

  const save = async (id, value) => {
    const all = await idbUpdate(offlineProgressKey(uid), (saved) => ({ ...(saved || {}), [id]: value }));
    setSaveFailed(!all);
    if (all) setProgress(all);
    return Boolean(all);
  };
  const open = async (set) => {
    if (!progress[set.id] && !(await save(set.id, startProgress(set, (n) => permutation(n))))) return;
    setOpenId(set.id);
  };

  const current = sets?.find((s) => s.id === openId);
  const waiting = (sets || []).filter((s) => progress[s.id]).length;
  return (
    <>
      <header className="of-head">
        <h1>Secret Study</h1>
        {online
          ? <button type="button" className="of-online" onClick={() => { window.location.href = '/'; }}>Open the app</button>
          : <span className="of-offline">Offline</span>}
      </header>
      {saveFailed && <p className="of-alert" role="alert">This answer could not be saved on this device. Free up some storage, then try again.</p>}
      {current ? (
        <Quiz key={current.id} set={current} progress={progress[current.id]} onSave={(v) => save(current.id, v)} onLeave={() => { setOpenId(null); window.scrollTo(0, 0); }} />
      ) : (
        <main className="of-main">
          <section className="of-card">
            <h2>Offline practice</h2>
            {sets === null && <p>Loading…</p>}
            {sets?.length === 0 && <p>There are no practice sets on this device. Connect to the internet and open the app to get them.</p>}
            {sets?.length > 0 && <p>These sets are saved on this device, so they work without internet.</p>}
            <ul className="of-sets">
              {(sets || []).map((s, i) => {
                const p = progress[s.id]; const state = setState(s, p);
                return (
                  <li key={s.id}>
                    <div>
                      <b>Set {i + 1}</b>
                      <span>{state === 'done' ? `Finished: ${sessionScore(p.results)} of ${s.questions.length}`
                        : state === 'started' ? `${nextQuestion(s, p)} of ${s.questions.length} answered` : `${s.questions.length} questions`}</span>
                    </div>
                    {state === 'done' ? <span className="of-done">Done</span>
                      : <button type="button" className="of-main-button" onClick={() => open(s)}>{state === 'started' ? 'Continue' : 'Start'}</button>}
                  </li>
                );
              })}
            </ul>
            {waiting > 0 && <p className="of-small">Your answers are saved on this device. Open the app with internet to send them.</p>}
          </section>
        </main>
      )}
    </>
  );
}
