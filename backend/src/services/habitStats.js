const CheckIn = require('../models/CheckIn');
const { addDays, diffDays, startOfWeek, dateOf } = require('../utils/dates');
const { calcStreaks } = require('../utils/streaks');

function serialize(habit, dates, today) {
  const h = habit.toObject ? habit.toObject() : habit;
  const set = new Set(dates);
  const streak = calcStreaks(h, dates, today);

  const weekStart = startOfWeek(today);
  const weekCount = dates.filter((d) => d >= weekStart && d <= today).length;

  const last7 = [6, 5, 4, 3, 2, 1, 0].map((i) => {
    const date = addDays(today, -i);
    return { date, done: set.has(date) };
  });

  // Completion rate over the last 30 days (or since the habit was created, if newer).
  const windowDays = Math.min(30, Math.max(1, diffDays(dateOf(h.createdAt), today) + 1));
  const windowStart = addDays(today, -(windowDays - 1));
  const inWindow = dates.filter((d) => d >= windowStart && d <= today).length;
  const expected = h.frequency === 'weekly' ? Math.max(1, (h.target * windowDays) / 7) : windowDays;
  const rate30 = Math.min(100, Math.round((inWindow / expected) * 100));

  return {
    id: h._id,
    name: h.name,
    description: h.description,
    emoji: h.emoji,
    color: h.color,
    frequency: h.frequency,
    target: h.target,
    archived: h.archived,
    createdAt: h.createdAt,
    streak,
    doneToday: set.has(today),
    weekCount,
    last7,
    total: dates.length,
    rate30,
  };
}

// Adds streaks & progress to a list of habits using a single check-in query.
async function attachStats(habits, today) {
  if (!habits.length) return [];
  const rows = await CheckIn.find({ habit: { $in: habits.map((h) => h._id) } })
    .select('habit date -_id')
    .lean();

  const byHabit = new Map();
  for (const r of rows) {
    const key = String(r.habit);
    if (!byHabit.has(key)) byHabit.set(key, []);
    byHabit.get(key).push(r.date);
  }
  return habits.map((h) => serialize(h, byHabit.get(String(h._id)) || [], today));
}

module.exports = { attachStats, serialize };
