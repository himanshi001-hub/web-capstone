import { Link } from 'react-router-dom';
import Icon from './Icon';

const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;

export default function HabitCard({ habit, onToggle, busy }) {
  const weekly = habit.frequency === 'weekly';
  const { current } = habit.streak;

  return (
    <div className={`habit-row ${habit.doneToday ? 'done' : ''}`} style={{ '--hc': habit.color }}>
      <div className="habit-emoji">{habit.emoji}</div>

      <div className="habit-main">
        <Link to={`/habits/${habit.id}`} className="habit-name">
          {habit.name}
        </Link>
        <div className="habit-meta">
          <span className={`streak ${current > 0 ? 'hot' : ''}`}>
            <Icon name="flame" size={14} />
            {current > 0 ? plural(current, habit.streak.unit) : 'No streak yet'}
          </span>
          {weekly && (
            <span className="muted">
              {habit.weekCount}/{habit.target} this week
            </span>
          )}
        </div>
      </div>

      <div className="dots" aria-label="Last 7 days">
        {habit.last7.map((d) => (
          <span key={d.date} className={d.done ? 'on' : ''} title={d.date} />
        ))}
      </div>

      <button
        className="check-btn"
        onClick={() => onToggle(habit)}
        disabled={busy}
        aria-pressed={habit.doneToday}
        aria-label={habit.doneToday ? `Undo ${habit.name}` : `Mark ${habit.name} as done`}
      >
        <Icon name="check" size={22} />
      </button>
    </div>
  );
}
