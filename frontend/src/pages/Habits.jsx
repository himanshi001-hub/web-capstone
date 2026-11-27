import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import HabitForm from '../components/HabitForm';
import Icon from '../components/Icon';
import Spinner from '../components/Spinner';

export default function Habits() {
  const toast = useToast();
  const [habits, setHabits] = useState(null);
  const [editing, setEditing] = useState(null); // habit | 'new' | null

  const load = useCallback(() => {
    api('/habits?includeArchived=1')
      .then((d) => setHabits(d.habits))
      .catch((e) => toast.error(e.message));
  }, [toast]);

  useEffect(load, [load]);

  const toggleArchive = async (h) => {
    try {
      await api(`/habits/${h.id}`, { method: 'PUT', body: { archived: !h.archived } });
      toast.success(h.archived ? 'Habit restored' : 'Habit archived');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async (h) => {
    if (!window.confirm(`Delete "${h.name}" and all of its check-ins? This can't be undone.`)) return;
    try {
      await api(`/habits/${h.id}`, { method: 'DELETE' });
      toast.success('Habit deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (!habits) return <Spinner />;

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Manage</p>
          <h1>Your habits</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" /> New habit
        </button>
      </header>

      {habits.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          text="Create your first habit to start building a streak."
          action={<button className="btn btn-primary" onClick={() => setEditing('new')}>Create a habit</button>}
        />
      ) : (
        <div className="grid">
          {habits.map((h) => (
            <article key={h.id} className={`card habit-card ${h.archived ? 'archived' : ''}`} style={{ '--hc': h.color }}>
              <div className="habit-card-top">
                <div className="habit-emoji lg">{h.emoji}</div>
                <div>
                  <Link to={`/habits/${h.id}`} className="habit-name">{h.name}</Link>
                  <div className="muted small">
                    {h.frequency === 'daily' ? 'Every day' : `${h.target}× per week`}
                    {h.archived && ' · Archived'}
                  </div>
                </div>
              </div>

              {h.description && <p className="muted small">{h.description}</p>}

              <div className="mini-stats">
                <div><strong>{h.streak.current}</strong><small>current {h.streak.unit}s</small></div>
                <div><strong>{h.streak.longest}</strong><small>longest</small></div>
                <div><strong>{h.rate30}%</strong><small>last 30 days</small></div>
              </div>

              <div className="card-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(h)}><Icon name="edit" size={16} /> Edit</button>
                <button className="btn btn-ghost btn-sm" onClick={() => toggleArchive(h)}>
                  <Icon name="archive" size={16} /> {h.archived ? 'Restore' : 'Archive'}
                </button>
                <button className="btn btn-ghost btn-sm danger" onClick={() => remove(h)} aria-label={`Delete ${h.name}`}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <HabitForm
          habit={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}
