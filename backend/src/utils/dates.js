// Tiny date helpers working on "YYYY-MM-DD" strings (always interpreted as UTC midnight,
// so there are no daylight-saving or timezone surprises).

const RE = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');

const toStr = (d) => d.toISOString().slice(0, 10);
const parse = (s) => new Date(`${s}T00:00:00Z`);

function isValidDate(s) {
  if (typeof s !== 'string' || !RE.test(s)) return false;
  const d = parse(s);
  return !Number.isNaN(d.getTime()) && toStr(d) === s;
}

function addDays(s, n) {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
}

const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

// Weeks start on Monday.
const startOfWeek = (s) => addDays(s, -((parse(s).getUTCDay() + 6) % 7));

const todayUTC = () => toStr(new Date());

function lastDayOfMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;
}

const dateOf = (jsDate) => toStr(jsDate);

module.exports = {
  isValidDate,
  addDays,
  diffDays,
  startOfWeek,
  todayUTC,
  lastDayOfMonth,
  dateOf,
};
