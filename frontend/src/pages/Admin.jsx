import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fmt } from '../utils/date';
import BarChart from '../components/BarChart';
import Spinner from '../components/Spinner';

export default function Admin() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState(null);

  const load = useCallback(() => {
    Promise.all([api('/admin/overview'), api('/admin/users')])
      .then(([o, u]) => {
        setOverview(o);
        setUsers(u.users);
      })
      .catch((e) => toast.error(e.message));
  }, [toast]);

  useEffect(load, [load]);

  const changeRole = async (u, role) => {
    try {
      await api(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role } });
      toast.success(`${u.name} is now ${role === 'admin' ? 'an admin' : 'a regular user'}`);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name} and all of their habits and check-ins?`)) return;
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' });
      toast.success('User deleted');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (!overview || !users) return <Spinner />;
  const { totals, activity, topUsers, byFrequency } = overview;

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Platform activity</h1>
        </div>
      </header>

      <section className="tiles">
        <div className="tile"><small>Users</small><strong>{totals.users}</strong><em>+{totals.newUsers7d} this week</em></div>
        <div className="tile"><small>Active (7 days)</small><strong>{totals.activeUsers7d}</strong><em>checked in at least once</em></div>
        <div className="tile"><small>Habits</small><strong>{totals.habits}</strong><em>{byFrequency.daily || 0} daily · {byFrequency.weekly || 0} weekly</em></div>
        <div className="tile"><small>Check-ins</small><strong>{totals.checkIns}</strong><em>all time</em></div>
      </section>

      <div className="two-col">
        <section className="card">
          <h3>Check-ins, last 14 days</h3>
          <BarChart
            data={activity.map((d) => ({
              label: fmt(d.date, { day: 'numeric' }),
              value: d.checkIns,
              title: `${fmt(d.date)}: ${d.checkIns} check-ins from ${d.activeUsers} users`,
            }))}
            height={140}
          />
        </section>

        <section className="card">
          <h3>Most active this week</h3>
          {topUsers.length === 0 ? (
            <p className="muted">No activity yet.</p>
          ) : (
            <ol className="leaderboard">
              {topUsers.map((u, i) => (
                <li key={u.id}>
                  <span className="rank">{i + 1}</span>
                  <span className="grow"><strong>{u.name}</strong><small>{u.email}</small></span>
                  <span className="pill">{u.checkIns}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="card">
        <h3>All users</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th><th>Role</th><th>Habits</th><th>Check-ins</th><th>Last active</th><th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong><small>{u.email}</small></td>
                  <td>
                    <select
                      className="select"
                      value={u.role}
                      disabled={u.id === me.id}
                      onChange={(e) => changeRole(u, e.target.value)}
                      aria-label={`Role for ${u.name}`}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>{u.habits}</td>
                  <td>{u.checkIns}</td>
                  <td>{u.lastCheckIn ? fmt(u.lastCheckIn, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                  <td className="right">
                    {u.id !== me.id && (
                      <button className="btn btn-ghost btn-sm danger" onClick={() => remove(u)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
