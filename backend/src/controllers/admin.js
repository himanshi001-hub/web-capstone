const User = require('../models/User');
const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { HttpError, asyncHandler } = require('../utils/http');
const { addDays } = require('../utils/dates');

// GET /admin/overview – platform-wide numbers, all computed with aggregations.
exports.overview = asyncHandler(async (req, res) => {
  const since14 = addDays(req.today, -13);
  const since7 = addDays(req.today, -6);

  const [totalUsers, totalHabits, totalCheckIns, activeIds, perDay, topUsers, newUsers, byFrequency] = await Promise.all([
    User.countDocuments(),
    Habit.countDocuments(),
    CheckIn.countDocuments(),
    CheckIn.distinct('user', { date: { $gte: since7 } }),
    CheckIn.aggregate([
      { $match: { date: { $gte: since14 } } },
      { $group: { _id: '$date', checkIns: { $sum: 1 }, users: { $addToSet: '$user' } } },
      { $project: { checkIns: 1, activeUsers: { $size: '$users' } } },
      { $sort: { _id: 1 } },
    ]),
    CheckIn.aggregate([
      { $match: { date: { $gte: since7 } } },
      { $group: { _id: '$user', checkIns: { $sum: 1 } } },
      { $sort: { checkIns: -1 } },
      { $limit: 5 },
      { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'u' } },
      { $unwind: '$u' },
      { $project: { _id: 0, id: '$_id', name: '$u.name', email: '$u.email', checkIns: 1 } },
    ]),
    User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }),
    Habit.aggregate([{ $group: { _id: '$frequency', count: { $sum: 1 } } }]),
  ]);

  // Fill days without any activity with zeros so the chart has no gaps.
  const lookup = new Map(perDay.map((d) => [d._id, d]));
  const activity = [];
  for (let d = since14; d <= req.today; d = addDays(d, 1)) {
    const row = lookup.get(d);
    activity.push({ date: d, checkIns: row?.checkIns || 0, activeUsers: row?.activeUsers || 0 });
  }

  res.json({
    totals: {
      users: totalUsers,
      habits: totalHabits,
      checkIns: totalCheckIns,
      activeUsers7d: activeIds.length,
      newUsers7d: newUsers,
    },
    byFrequency: Object.fromEntries(byFrequency.map((r) => [r._id, r.count])),
    activity,
    topUsers,
  });
});

// GET /admin/users – every user with their habit / check-in counts.
exports.users = asyncHandler(async (req, res) => {
  const users = await User.aggregate([
    {
      $lookup: {
        from: Habit.collection.name,
        let: { u: '$_id' },
        pipeline: [{ $match: { $expr: { $eq: ['$user', '$$u'] } } }, { $count: 'n' }],
        as: 'h',
      },
    },
    {
      $lookup: {
        from: CheckIn.collection.name,
        let: { u: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$user', '$$u'] } } },
          { $group: { _id: null, n: { $sum: 1 }, last: { $max: '$date' } } },
        ],
        as: 'c',
      },
    },
    {
      $project: {
        _id: 0,
        id: '$_id',
        name: 1,
        email: 1,
        role: 1,
        createdAt: 1,
        habits: { $ifNull: [{ $first: '$h.n' }, 0] },
        checkIns: { $ifNull: [{ $first: '$c.n' }, 0] },
        lastCheckIn: { $first: '$c.last' },
      },
    },
    { $sort: { createdAt: -1 } },
  ]);
  res.json({ users });
});

exports.setRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) throw new HttpError(400, 'Role must be user or admin');
  if (String(req.user._id) === req.params.id) throw new HttpError(400, "You can't change your own role");

  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw new HttpError(404, 'User not found');
  res.json({ user });
});

exports.removeUser = asyncHandler(async (req, res) => {
  if (String(req.user._id) === req.params.id) throw new HttpError(400, "You can't delete your own account");
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'User not found');

  await Promise.all([CheckIn.deleteMany({ user: user._id }), Habit.deleteMany({ user: user._id })]);
  await user.deleteOne();
  res.status(204).end();
});
