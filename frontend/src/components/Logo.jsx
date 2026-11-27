export default function Logo({ light = false }) {
  return (
    <div className={`logo ${light ? 'light' : ''}`}>
      <span className="logo-mark">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21v-8" />
          <path d="M12 13c0-4 2.5-7 7-7 0 4.5-2.8 7-7 7z" />
          <path d="M12 16c0-3-2-5-6-5 0 3.5 2.3 5 6 5z" />
        </svg>
      </span>
      <span className="logo-text">HabitHub</span>
    </div>
  );
}
