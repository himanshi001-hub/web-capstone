import Logo from './Logo';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <section className="auth-art">
        <Logo light />
        <div>
          <h1>Small habits.<br />Big streaks.</h1>
          <p>Check off your day, watch your streaks grow and see exactly how consistent you've been.</p>
          <ul className="auth-points">
            <li>🔥 Daily &amp; weekly habits with streaks</li>
            <li>📅 Calendar heat-maps for every habit</li>
            <li>📊 Weekly &amp; monthly completion reports</li>
          </ul>
        </div>
        <small>© {new Date().getFullYear()} HabitHub</small>
      </section>

      <section className="auth-form">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </section>
    </div>
  );
}
