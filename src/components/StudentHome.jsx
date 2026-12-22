import { useEffect, useState } from 'react';
import { Flame, Star, Video } from 'lucide-react';
import Face from './hero/Face';
import TodayChecklist from './TodayChecklist';
import DailyBingoCard from './DailyBingoCard';
import TestScoresChart from './TestScoresChart';
import CountUp from './CountUp';
import Brand from './Brand';
import './student-home.css';

// The student's Dashboard: must-do list and week on the left, the Bingo in the middle, lesson / exams / last test on the
// right. Display only: the Dashboard passes everything in. `medals`, `studyRoom` and `journeyMap` are ready-made elements placed
// in the header and the right column.
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({ day, score: 0, total: 0, completed: false, isToday: false }));
const daysText = (n) => (n === 0 ? 'Today' : `${n} day${n === 1 ? '' : 's'}`);
// The opening animation plays once per app start, not every time the student comes back to this page.
const INTRO_MS = 3400;
let introPlayed = false;

export default function StudentHome({ uid, profile, name, streak, plan, week, lesson, exams, feedback, studyRoomOn, setActiveTab, showToast, compact, medals, studyRoom, journeyMap }) {
  const [intro, setIntro] = useState(() => !introPlayed);
  useEffect(() => {
    if (!intro) return undefined;
    const timer = setTimeout(() => { introPlayed = true; setIntro(false); }, INTRO_MS);
    return () => clearTimeout(timer);
  }, [intro]);
  const left = plan.filter((p) => p.kind === 'must' && p.done !== true).length;
  const days = week?.length ? week : WEEK;
  const [firstExam, ...otherExams] = exams;
  return (
    <div className={`home${intro ? ' is-intro' : ''}`}>
      <Brand className="brand--home" />
      <header className="home-top">
        <span className="home-face" aria-hidden="true"><Face hero={profile?.avatar} /></span>
        <h1>Hi {name}, {left ? `${WORDS[left] || left} more must-do${left === 1 ? '' : 's'} today` : 'all must-dos done'}</h1>
        <div className="home-stats">
          <span title="Consecutive days of Daily Practice"><Flame size={22} aria-hidden="true" /><CountUp value={streak} intro={intro} delay={200} /> day{streak === 1 ? '' : 's'}</span>
          <span title="Total XP"><Star size={22} aria-hidden="true" /><CountUp value={Number(profile?.totalXP) || 0} intro={intro} delay={200} /> XP</span>
          {medals}
        </div>
      </header>

      <div className="home-grid">
        <div className="home-left">
          <TodayChecklist uid={uid} planItems={plan} />
          <button type="button" className="home-card home-week" onClick={() => setActiveTab?.('Challenge')} aria-label="Daily Practice this week">
            <span className="home-label">This week</span>
            <span className="home-bars">
              {days.map((d, i) => {
                const done = d.completed && d.total > 0;
                return (
                  <span key={d.day} className={d.isToday ? 'is-today' : ''} title={done ? `${d.day}: ${d.score}/${d.total}` : `${d.day}: not done`}>
                    <span className="home-bar"><i className={done ? 'is-done' : ''} style={{ '--i': i, ...(done ? { height: `${Math.max(10, Math.round((d.score / d.total) * 100))}%` } : {}) }} /></span>
                    <small>{d.day[0]}</small>
                  </span>
                );
              })}
            </span>
          </button>
        </div>

        <div className="home-main">
          <DailyBingoCard uid={uid} profile={profile} planItems={plan} studyRoomOn={studyRoomOn} setActiveTab={setActiveTab} showToast={showToast} compact={compact} />
        </div>

        <div className="home-right">
          {/* The Join link sits beside the card's own button, never inside it: taps on a nested link were lost. */}
          <div className={`home-card home-lesson${lesson.joinLink ? ' has-join' : ''}`}>
            <button type="button" className="home-open" onClick={lesson.onClick} aria-label={lesson.caption ? `This lesson: ${lesson.caption}` : 'Open curriculum'}>
              <span className="home-label">Next lesson</span>
              <strong>{lesson.when || 'None booked'}</strong>
              {lesson.subject && <span>{lesson.subject}</span>}
            </button>
            {lesson.joinLink && <a className="home-join" href={lesson.joinLink} target="_blank" rel="noopener noreferrer"><Video size={20} aria-hidden="true" /> Join lesson</a>}
          </div>
          {studyRoom}
          {feedback > 0 && (
            <button type="button" className="home-card home-feedback" onClick={() => setActiveTab?.('Feedback')}>
              <span className="home-label">Teacher feedback</span>
              <strong>{feedback} new comment{feedback === 1 ? '' : 's'}</strong>
            </button>
          )}
          {firstExam && (
            <div className="home-card home-exams">
              <button type="button" className="home-open" onClick={firstExam.onClick}>
                <span className="home-label">{firstExam.title}</span>
                <strong>{firstExam.dday > 0 ? <><CountUp key={firstExam.key} value={firstExam.dday} intro={intro} delay={500} /> day{firstExam.dday === 1 ? '' : 's'}</> : 'Today'}</strong>
                {firstExam.date && <span>{firstExam.date}</span>}
              </button>
              {otherExams.map((e) => (
                <button key={e.key} type="button" className="home-exam-row" onClick={e.onClick}><span>{e.title}</span><b>{daysText(e.dday)}</b></button>
              ))}
            </div>
          )}
          <TestScoresChart scores={profile?.testScores} intro={intro} />
          {journeyMap}
        </div>
      </div>
    </div>
  );
}
