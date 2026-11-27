import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fmt, greeting, localDate } from '../utils/date';
import EmptyState from '../components/EmptyState';
import HabitCard from '../components/HabitCard';
import HabitForm from '../components/HabitForm';
import Icon from '../components/Icon';
import ProgressRing from '../components/ProgressRing';
import Spinner from '../components/Spinner';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [habits, setHabits] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [creating, setCreating] = useState(false);
  const today = localDate();

  const load = useCallback(() => {
    api('/habits')
      .then((d) => setHabits(d.habits))
      .catch((e) => toast.error(e.message));
  }, [toast]);

  useEffect(load, [load]);

  const toggle = async (habit) => {
    setBusyId(habit.id);
    try {
      const data = habit.doneToday
        ? await api(`/habits/${habit.id}/checkins/${today}`, { method: 'DELETE' })
        : await api(`/habits/${habit.id}/checkins`, { method: 'POST', body: { date: today } });
      setHabits((list) => list.map((h) => (h.id === habit.id ? data.habit : h)));
      if (!habit.doneToday && data.habit.streak.current > 1) {
        toast.success(`🔥 ${data.habit.streak.current}-${data.habit.streak.unit} streak on ${habit.name}!`);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!habits) return <Spinner />;

  const done = habits.filter((h) => h.doneToday).length;
  const pct = habits.length ? Math.round((done / habits.length) * 100) : 0;
  const bestStreak = Math.max(0, ...habits.map((h) => h.streak.current));
  const week = habits.reduce((s, h) => s + h.last7.filter((d) => d.done).length, 0);

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">{fmt(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          <Icon name="plus" /> New habit
        </button>
      </header>

      {habits.length === 0 ? (
        <EmptyState
          title="Plant your first habit"
          text="Start with something tiny – a glass of water, five minutes of reading. Consistency beats intensity."
          action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" /> Create a habit</button>}
        />
      ) : (
        <>
          <section className="hero card">
            <ProgressRing value={pct}>
              <strong>{done}/{habits.length}</strong>
              <small>done today</small>
            </ProgressRing>
            <div className="hero-text">
              <h2>{pct === 100 ? 'All done – amazing work! 🎉' : done === 0 ? "Let's get today started" : 'You’re on a roll'}</h2>
              <p className="muted">
                {pct === 100
                  ? 'Every habit is checked off. Enjoy the rest of your day.'
                  : `${habits.length - done} more to go. Small steps add up.`}
              </p>
            </div>
            <div className="hero-stats">
              <div><strong><Icon name="flame" size={20} /> {bestStreak}</strong><small>best current streak</small></div>
              <div><strong>{week}</strong><small>check-ins this week</small></div>
            </div>
          </section>

          <section className="stack">
            {habits.map((h) => (
              <HabitCard key={h.id} habit={h} onToggle={toggle} busy={busyId === h.id} />
            ))}
          </section>

          <p className="muted center">
            Want the bigger picture? <Link to="/reports">See your reports →</Link>
          </p>
        </>
      )}

      {creating && (
        <HabitForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            load();
          }}
        />
      )}
    </>
  );
}
