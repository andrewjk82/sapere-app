import { useMemo } from 'react';
import './performance-card.css';

/**
 * ChallengePerformanceHero — performance card on the teacher's student page:
 * headline accuracy and counters on the left, the topics that need practice on
 * the right. Purely presentational; all data is passed in.
 */
const ChallengePerformanceHero = ({
  studentAnalytics,
  dailyStats = [],
  dailyPracticeStats = [],
  calculationStats = [],
  dailyPracticeConfig = {},
  onOpenSettings,
}) => {
  const stats = useMemo(() => {
    // Scores can be fractional (half marks on a retry), so these are marks lost, not a count of questions.
    const marksLost = (list) =>
      Math.round(list.reduce((sum, s) => sum + Math.max(0, (Number(s.total) || 0) - (Number(s.score) || 0)), 0) * 10) / 10;
    return {
      dailyLost: marksLost(dailyPracticeStats),
      calcLost: marksLost(calculationStats),
    };
  }, [dailyPracticeStats, calculationStats]);

  const sessions = dailyStats.length;
  const weak = studentAnalytics?.weakTopics || [];
  const trend = { improving: 'improving', declining: 'declining', stable: 'stable' }[studentAnalytics?.trend];

  const counters = [
    [Number(studentAnalytics?.totalQuestionsAttempted ?? 0).toLocaleString(), 'Questions done'],
    [stats.dailyLost, 'Daily marks lost'],
    [stats.calcLost, 'Calc marks lost'],
    [Number(dailyPracticeConfig?.questionsPerDay) || 10, 'Questions a day'],
  ];

  return (
    <section className="perf">
      <div className="perf-main">
        <h3>Performance</h3>
        <div className="perf-big">{Number(studentAnalytics?.overallAccuracy ?? 0)}%</div>
        <div className="perf-sub">
          accuracy · {sessions} session{sessions === 1 ? '' : 's'}{trend ? ` · ${trend}` : ''}
        </div>
        <div className="perf-counters">
          {counters.map(([value, label]) => (
            <div key={label}>
              <b>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="perf-weak">
        <h3>Needs practice</h3>
        {weak.length === 0 ? (
          <p>{sessions === 0 ? 'No practice sessions yet.' : 'No weak topics right now.'}</p>
        ) : (
          <ul>
            {weak.map((t) => (
              <li key={t.topicId}>
                <span>{t.label}</span>
                <b>{100 - t.errorRate}%</b>
                <i><i style={{ width: `${100 - t.errorRate}%` }} /></i>
              </li>
            ))}
          </ul>
        )}
        {onOpenSettings && (
          <button type="button" onClick={onOpenSettings}>Practice settings</button>
        )}
      </div>
    </section>
  );
};

export default ChallengePerformanceHero;
