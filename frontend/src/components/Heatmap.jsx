import { addDays, fmt, startOfWeek } from '../utils/date';

// GitHub-style calendar: one column per week (Mon–Sun), newest on the right.
export default function Heatmap({ dates, color, today, weeks = 26 }) {
  const done = new Set(dates);
  const start = addDays(startOfWeek(today), -(weeks - 1) * 7);

  const columns = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return { date, done: done.has(date), future: date > today };
    })
  );

  // Label the first column of each new month.
  let lastMonth = '';
  const labels = columns.map((col) => {
    const m = col[0].date.slice(0, 7);
    if (m === lastMonth) return '';
    lastMonth = m;
    return fmt(col[0].date, { month: 'short' });
  });

  return (
    <div className="heatmap" style={{ '--hc': color }}>
      <div className="heatmap-months">
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
      <div className="heatmap-grid">
        {columns.map((col, i) => (
          <div key={i} className="heatmap-col">
            {col.map((c) => (
              <span
                key={c.date}
                className={`cell ${c.done ? 'on' : ''} ${c.future ? 'future' : ''}`}
                title={`${fmt(c.date, { weekday: 'short', month: 'short', day: 'numeric' })}${c.done ? ' ✓' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
