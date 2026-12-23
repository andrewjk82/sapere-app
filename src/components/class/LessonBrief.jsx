import { useEffect, useMemo, useState } from 'react';
import { getPastPaper } from '../../services/contentLoader';
import { loadTopicHistory } from '../../services/topicHistoryService';
import { lessonBrief } from '../../utils/lessonBrief';
import { examsSoon, markedPaperIds, studentWeakness } from '../../utils/studentWeakness';
import { withHistory } from '../../utils/topicHistory';

// Three lines before a one-student lesson. The lessons are already loaded by the Class page; this adds one or two reads per
// student (Daily Practice by topic), kept for the visit. Exam Prep has no dates, so it stays in the student's Weak points.
const KEEP_MS = 10 * 60 * 1000;
const cache = new Map();         // uid → { at, days }
const readHistory = async (uid) => {
  const hit = cache.get(uid);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.days;
  const days = await loadTopicHistory(uid);
  cache.set(uid, { at: Date.now(), days });
  return days;
};

const result = (c) => (c.change !== null && Math.abs(c.change) >= 15 ? `${c.before}% → ${c.now}%` : `${c.now}% of ${c.n} questions`);

export default function LessonBrief({ student, sessions, date }) {
  const uid = student.registeredUid || student.uid || student.id;
  const paperKey = markedPaperIds(sessions).join('|');
  const [days, setDays] = useState(null);
  const [papers, setPapers] = useState({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    readHistory(uid).then((d) => { if (!cancelled) setDays(d); }).catch(() => { if (!cancelled) { setDays({}); setFailed(true); } });
    return () => { cancelled = true; };
  }, [uid]);
  useEffect(() => {
    if (!paperKey) return undefined;
    let cancelled = false;
    Promise.all(paperKey.split('|').map((id) => getPastPaper(id).catch(() => null))).then((list) => {
      if (!cancelled) setPapers(Object.fromEntries(list.filter(Boolean).map((p) => [p.id, p])));
    });
    return () => { cancelled = true; };
  }, [paperKey]);

  const brief = useMemo(() => (sessions && days
    ? lessonBrief(studentWeakness({ sessions, papers, practice: withHistory([], days), exams: examsSoon(student), today: date }), date)
    : null), [sessions, days, papers, student, date]);

  if (!brief) return <section className="cls-brief cls-brief--wait" aria-busy="true"><p><i>Loading…</i></p></section>;
  const { good, bad, focus, enough } = brief;
  return (
    <section className="cls-brief" aria-label="Before this lesson">
      <p><span>Going well</span>{good ? <b>{good.title} <em className="is-g">{result(good)}</em></b> : <i>{enough ? 'Nothing stands out in the last 2 weeks.' : 'Not enough marked work in the last 2 weeks.'}</i>}</p>
      <p><span>Struggling</span>{bad ? <b>{bad.title} <em className="is-r">{result(bad)}</em></b> : <i>{enough ? 'Nothing in the last 2 weeks.' : 'Not enough marked work in the last 2 weeks.'}</i>}</p>
      <p><span>Today</span>{focus ? <b>{focus.title} <small>{focus.why} {focus.next}</small></b> : <i>No weak topic. Go on with the course.</i>}</p>
      {failed && <p role="alert"><i>Daily Practice could not be loaded, so it is not counted here.</i></p>}
    </section>
  );
}
