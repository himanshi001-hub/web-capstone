import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { addDays, addMonths, fmt, fmtMonth, localDate, startOfWeek } from '../utils/date';
import BarChart from '../components/BarChart';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import ProgressRing from '../components/ProgressRing';
import Spinner from '../components/Spinner';

export default function Reports() {
  const toast = useToast();
  const today = localDate();
  const [type, setType] = useState('weekly');
  const [anchor, setAnchor] = useState(today); // weekly: any date in the week · monthly: first day of month
  const [report, setReport] = useState(null);

  useEffect(() => {
    setReport(null);
    const query = type === 'weekly' ? `/reports/weekly?date=${anchor}` : `/reports/monthly?month=${anchor.slice(0, 7)}`;
    api(query)
      .then(setReport)
      .catch((e) => toast.error(e.message));
  }, [type, anchor, toast]);

  const shift = (dir) =>
    setAnchor((a) => (type === 'weekly' ? addDays(a, 7 * dir) : `${addMonths(a.slice(0, 7), dir)}-01`));

  const atPresent =
    type === 'weekly' ? startOfWeek(anchor) >= startOfWeek(today) : anchor.slice(0, 7) >= today.slice(0, 7);

  const label =
    type === 'weekly'
      ? `${fmt(startOfWeek(anchor))} – ${fmt(addDays(startOfWeek(anchor), 6))}`
      : fmtMonth(anchor.slice(0, 7));

  const chartData = report?.days.map((d) => ({
    label: type === 'weekly' ? fmt(d.date, { weekday: 'short' }) : String(Number(d.date.slice(8))),
    value: d.count,
    muted: d.future,
    title: `${fmt(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}: ${d.count} check-in${d.count === 1 ? '' : 's'}`,
  }));

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Insights</p>
          <h1>Reports</h1>
        </div>
        <div className="segmented">
          {['weekly', 'monthly'].map((t) => (
            <button
              key={t}
              className={type === t ? 'active' : ''}
              onClick={() => {
                setType(t);
                setAnchor(today);
              }}
            >
              {t === 'weekly' ? 'Weekly' : 'Monthly'}
            </button>
          ))}
        </div>
      </header>

      <div className="period-nav">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous period"><Icon name="left" /></button>
        <strong>{label}</strong>
        <button className="icon-btn" onClick={() => shift(1)} disabled={atPresent} aria-label="Next period"><Icon name="right" /></button>
      </div>

      {!report ? (
        <Spinner />
      ) : report.habits.length === 0 ? (
        <EmptyState emoji="📊" title="No habits to report on" text="Create a habit and check it off – your report will appear here." />
      ) : (
        <>
          <section className="card hero">
            <ProgressRing value={report.summary.rate}>
              <strong>{report.summary.rate}%</strong>
              <small>completion</small>
            </ProgressRing>
            <div className="hero-text">
              <h2>{report.summary.completed} check-ins</h2>
              <p className="muted">
                out of {report.summary.expected} expected this {type === 'weekly' ? 'week' : 'month'}.
                {report.summary.perfectHabits > 0 && ` ${report.summary.perfectHabits} habit${report.summary.perfectHabits === 1 ? '' : 's'} hit the target 🎯`}
              </p>
            </div>
            <div className="hero-stats">
              <div>
                <strong>{report.summary.bestDay ? fmt(report.summary.bestDay.date, { weekday: 'short', day: 'numeric' }) : '–'}</strong>
                <small>best day{report.summary.bestDay ? ` (${report.summary.bestDay.count})` : ''}</small>
              </div>
            </div>
          </section>

          <section className="card">
            <h3>Check-ins per day</h3>
            <BarChart data={chartData} labelEvery={type === 'weekly' ? 1 : 2} />
          </section>

          <section className="card">
            <h3>By habit</h3>
            <div className="progress-list">
              {report.habits.map((h) => (
                <div key={h.id} className="progress-row" style={{ '--hc': h.color }}>
                  <div className="progress-head">
                    <span>{h.emoji} {h.name}</span>
                    <span className="muted">{h.credited}/{h.expected} · <strong>{h.rate}%</strong></span>
                  </div>
                  <div className="progress"><div style={{ width: `${h.rate}%` }} /></div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
