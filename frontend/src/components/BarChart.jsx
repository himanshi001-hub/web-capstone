// A small, dependency-free bar chart.
// data: [{ label, value, title?, muted? }]   (muted bars are rendered faded, e.g. future days)
export default function BarChart({ data, color = 'var(--brand)', height = 160, labelEvery = 1 }) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="bars" style={{ height: height + 28, '--bar': color }}>
      {data.map((d, i) => (
        <div key={i} className="bar-col" title={d.title || `${d.label}: ${d.value}`}>
          <div className="bar-track" style={{ height }}>
            <div className={`bar ${d.muted ? 'muted' : ''}`} style={{ height: `${(d.value / max) * 100}%` }}>
              {data.length <= 14 && d.value > 0 && <span className="bar-value">{d.value}</span>}
            </div>
          </div>
          <span className="bar-label">{i % labelEvery === 0 ? d.label : ''}</span>
        </div>
      ))}
    </div>
  );
}
