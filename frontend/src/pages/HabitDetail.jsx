import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { fmt, localDate } from '../utils/date';
import Heatmap from '../components/Heatmap';
import Icon from '../components/Icon';
import Spinner from '../components/Spinner';

export default function HabitDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const today = localDate();

  const load = useCallback(() => {
    api(`/habits/${id}`)
      .then(setData)
      .catch((e) => (e.status === 404 ? setNotFound(true) : toast.error(e.message)));
  }, [id, toast]);

  useEffect(load, [load]);

  const toggleToday = async () => {
    setBusy(true);
    try {
      if (data.habit.doneToday) await api(`/habits/${id}/checkins/${today}`, { method: 'DELETE' });
      else await api(`/habits/${id}/checkins`, { method: 'POST', body: { date: today } });
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const removeDay = async (date) => {
    try {
      await api(`/habits/${id}/checkins/${date}`, { method: 'DELETE' });
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (notFound) {
    return (
      <div className="empty">
        <div className="empty-emoji">🔍</div>
        <h3>Habit not found</h3>
        <Link to="/habits" className="btn btn-primary">Back to habits</Link>
      </div>
    );
  }
  if (!data) return <Spinner />;

  const { habit, checkIns } = data;
  const dates = checkIns.map((c) => c.date);

  return (
    <>
      <Link to="/habits" className="back"><Icon name="left" size={16} /> All habits</Link>

      <header className="page-head" style={{ '--hc': habit.color }}>
        <div className="title-row">
          <div className="habit-emoji lg">{habit.emoji}</div>
          <div>
            <h1>{habit.name}</h1>
            <p className="muted">
              {habit.frequency === 'daily' ? 'Every day' : `${habit.target}× per week`}
              {habit.description && ` · ${habit.description}`}
            </p>
          </div>
        </div>
        <button className={`btn ${habit.doneToday ? 'btn-ghost' : 'btn-primary'}`} onClick={toggleToday} disabled={busy}>
          <Icon name="check" /> {habit.doneToday ? 'Done today – undo' : 'Check in today'}
        </button>
      </header>

      <section className="tiles">
        <div className="tile">
          <small>Current streak</small>
          <strong className="flame"><Icon name="flame" size={22} /> {habit.streak.current}</strong>
          <em>{habit.streak.unit}s</em>
        </div>
        <div className="tile">
          <small>Longest streak</small>
          <strong><Icon name="trophy" size={22} /> {habit.streak.longest}</strong>
          <em>{habit.streak.unit}s</em>
        </div>
        <div className="tile">
          <small>Total check-ins</small>
          <strong>{habit.total}</strong>
          <em>all time</em>
        </div>
        <div className="tile">
          <small>Last 30 days</small>
          <strong>{habit.rate30}%</strong>
          <em>completion</em>
        </div>
      </section>

      <section className="card">
        <h3>Last 6 months</h3>
        <Heatmap dates={dates} color={habit.color} today={today} />
      </section>

      <section className="card">
        <h3>Recent check-ins</h3>
        {checkIns.length === 0 ? (
          <p className="muted">No check-ins yet – today is a great day to start.</p>
        ) : (
          <ul className="activity">
            {checkIns.slice(0, 12).map((c) => (
              <li key={c.date}>
                <span><Icon name="check" size={16} /> {fmt(c.date, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                <button className="icon-btn" onClick={() => removeDay(c.date)} aria-label={`Remove check-in for ${c.date}`}>
                  <Icon name="x" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
