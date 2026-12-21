import { summarizeActivity } from '../../lib/activityStreaks';

const dateLabel = (value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const dayWord = (count) => (count === 1 ? 'day' : 'days');

export default function ProgressActivity({ activity }) {
  const peakActivity = Math.max(1, ...activity.map((day) => day.attempts));
  const { activeDays, currentStreak, longestStreak } = summarizeActivity(activity);
  return <section className="progress-panel" aria-labelledby="activity-title">
    <div className="progress-panel-heading">
      <div><p className="review-eyebrow">CONSISTENCY</p><h2 id="activity-title">Last six weeks</h2></div>
      <div className="activity-streak-pills" aria-label="Practice streaks">
        <span className={currentStreak > 0 ? 'streak-pill is-active' : 'streak-pill'}>Streak: <strong>{currentStreak} {dayWord(currentStreak)}</strong></span>
        <span className="streak-pill">Best: <strong>{longestStreak} {dayWord(longestStreak)}</strong></span>
        <span className="streak-pill">{activeDays} active {dayWord(activeDays)}</span>
      </div>
    </div>
    <div className="activity-grid" role="img" aria-label={`Practice activity across the last six weeks, with ${activeDays} active days and a ${currentStreak}-day current streak`}>
      {activity.map((day) => <span key={day.date} className="activity-cell" data-level={day.attempts ? Math.min(4, Math.ceil(day.attempts / peakActivity * 4)) : 0} title={`${dateLabel(day.date)}: ${day.attempts} ${day.attempts === 1 ? 'attempt' : 'attempts'}${day.accepted ? ` (${day.accepted} accepted)` : ''}`} />)}
    </div>
    <div className="activity-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)}<span>More</span></div>
  </section>;
}
