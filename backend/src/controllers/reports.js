const mongoose = require('mongoose');
const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { HttpError, asyncHandler } = require('../utils/http');
const { isValidDate, addDays, diffDays, startOfWeek, lastDayOfMonth, dateOf } = require('../utils/dates');

/**
 * Builds a completion report for [from, to] using a MongoDB aggregation:
 * one $facet pass groups the user's check-ins both by habit and by day.
 */
async function buildReport({ userId, from, to, today, type }) {
  const habits = await Habit.find({ user: userId, archived: false }).sort({ createdAt: 1 }).lean();

  const [facets] = await CheckIn.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        date: { $gte: from, $lte: to },
      },
    },
    {
      $facet: {
        byHabit: [{ $group: { _id: '$habit', count: { $sum: 1 } } }],
        byDay: [{ $group: { _id: '$date', count: { $sum: 1 } } }],
      },
    },
  ]);

  const habitCounts = new Map((facets?.byHabit || []).map((r) => [String(r._id), r.count]));
  const dayCounts = new Map((facets?.byDay || []).map((r) => [r._id, r.count]));

  const end = to < today ? to : today; // don't expect check-ins from the future

  const rows = habits.map((h) => {
    const start = [from, dateOf(h.createdAt)].sort().pop(); // habit can't be "missed" before it existed
    const days = Math.max(0, diffDays(start, end) + 1);
    const expected = days === 0 ? 0 : h.frequency === 'weekly' ? Math.max(1, Math.round((h.target * days) / 7)) : days;
    const completed = habitCounts.get(String(h._id)) || 0;
    const credited = Math.min(completed, expected);
    return {
      id: h._id,
      name: h.name,
      emoji: h.emoji,
      color: h.color,
      frequency: h.frequency,
      target: h.target,
      completed,
      expected,
      credited,
      rate: expected ? Math.round((credited / expected) * 100) : 0,
    };
  });

  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    days.push({ date: d, count: dayCounts.get(d) || 0, future: d > today });
  }

  const totalExpected = rows.reduce((s, r) => s + r.expected, 0);
  const totalCredited = rows.reduce((s, r) => s + r.credited, 0);
  const best = days.reduce((a, b) => (b.count > a.count ? b : a), { date: null, count: 0 });

  return {
    period: { type, from, to },
    summary: {
      completed: rows.reduce((s, r) => s + r.completed, 0),
      expected: totalExpected,
      rate: totalExpected ? Math.round((totalCredited / totalExpected) * 100) : 0,
      perfectHabits: rows.filter((r) => r.expected && r.credited >= r.expected).length,
      bestDay: best.count ? best : null,
    },
    habits: rows,
    days,
  };
}

// GET /reports/weekly?date=YYYY-MM-DD   → the Monday–Sunday week containing `date` (default: this week)
exports.weekly = asyncHandler(async (req, res) => {
  const anchor = req.query.date || req.today;
  if (!isValidDate(anchor)) throw new HttpError(400, 'date must look like YYYY-MM-DD');
  const from = startOfWeek(anchor);
  res.json(await buildReport({ userId: req.user._id, from, to: addDays(from, 6), today: req.today, type: 'weekly' }));
});

// GET /reports/monthly?month=YYYY-MM   → that calendar month (default: this month)
exports.monthly = asyncHandler(async (req, res) => {
  const month = req.query.month || req.today.slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new HttpError(400, 'month must look like YYYY-MM');
  res.json(
    await buildReport({
      userId: req.user._id,
      from: `${month}-01`,
      to: lastDayOfMonth(month),
      today: req.today,
      type: 'monthly',
    })
  );
});
