// Date helpers on "YYYY-MM-DD" strings. Everything is UTC-based so no timezone surprises.
const pad = (n) => String(n).padStart(2, '0');
const parse = (s) => new Date(`${s}T00:00:00Z`);
const toStr = (d) => d.toISOString().slice(0, 10);

/** The user's *local* calendar day – this is what "today" means for a habit. */
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const addDays = (s, n) => {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
};

export const startOfWeek = (s) => addDays(s, -((parse(s).getUTCDay() + 6) % 7));

export const addMonths = (ym, n) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

export const fmt = (s, opts = { month: 'short', day: 'numeric' }) =>
  parse(s).toLocaleDateString(undefined, { timeZone: 'UTC', ...opts });

export const fmtMonth = (ym) => fmt(`${ym}-01`, { month: 'long', year: 'numeric' });

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
