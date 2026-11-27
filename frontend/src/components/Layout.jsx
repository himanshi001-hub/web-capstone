import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Logo from './Logo';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/', label: 'Today', icon: 'home', end: true },
    { to: '/habits', label: 'Habits', icon: 'list' },
    { to: '/reports', label: 'Reports', icon: 'chart' },
    ...(user.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: 'shield' }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <Logo />
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={l.icon} size={20} />
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="user-card">
          <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div className="user-info">
            <strong>{user.name}</strong>
            <small>{user.role === 'admin' ? 'Administrator' : user.email}</small>
          </div>
          <button className="icon-btn" onClick={handleLogout} title="Sign out" aria-label="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
