const Habit = require('../models/Habit');
const CheckIn = require('../models/CheckIn');
const { HttpError, asyncHandler } = require('../utils/http');
const { addDays } = require('../utils/dates');
const { attachStats } = require('../services/habitStats');

// Validates & normalises the habit fields coming from the client.
function parseHabit(body, { partial = false } = {}) {
  const out = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('name')) {
    const name = String(body.name || '').trim();
    if (!name) throw new HttpError(400, 'Habit name is required');
    if (name.length > 60) throw new HttpError(400, 'Habit name must be 60 characters or fewer');
    out.name = name;
  }
  if (has('description')) {
    const d = String(body.description || '').trim();
    if (d.length > 200) throw new HttpError(400, 'Description must be 200 characters or fewer');
    out.description = d;
  }
  if (has('emoji')) out.emoji = String(body.emoji || '🎯').slice(0, 8);
  if (has('color')) {
    if (!/^#[0-9a-fA-F]{6}$/.test(body.color)) throw new HttpError(400, 'Color must be a hex value like #2e7d62');
    out.color = body.color;
  }
  if (has('frequency')) {
    if (!['daily', 'weekly'].includes(body.frequency)) throw new HttpError(400, 'Frequency must be daily or weekly');
    out.frequency = body.frequency;
  }
  if (has('target')) {
    const t = Number(body.target);
    if (!Number.isInteger(t) || t < 1 || t > 7) throw new HttpError(400, 'Target must be a whole number from 1 to 7');
    out.target = t;
  }
  if (has('archived')) out.archived = Boolean(body.archived);

  if (out.frequency === 'daily') out.target = 1;
  return out;
}

const findOwned = async (req) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new HttpError(404, 'Habit not found');
  return habit;
};

exports.list = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.includeArchived !== '1') filter.archived = false;
  const habits = await Habit.find(filter).sort({ archived: 1, createdAt: 1 });
  res.json({ habits: await attachStats(habits, req.today) });
});

exports.create = asyncHandler(async (req, res) => {
  const habit = await Habit.create({ ...parseHabit(req.body), user: req.user._id });
  const [withStats] = await attachStats([habit], req.today);
  res.status(201).json({ habit: withStats });
});

exports.getOne = asyncHandler(async (req, res) => {
  const habit = await findOwned(req);
  const [withStats] = await attachStats([habit], req.today);
  // ~6 months of history for the heat-map and activity list.
  const checkIns = await CheckIn.find({ habit: habit._id, date: { $gte: addDays(req.today, -181) } })
    .sort({ date: -1 })
    .select('date note -_id')
    .lean();
  res.json({ habit: withStats, checkIns });
});

exports.update = asyncHandler(async (req, res) => {
  const habit = await findOwned(req);
  habit.set(parseHabit(req.body, { partial: true }));
  if (habit.frequency === 'daily') habit.target = 1;
  await habit.save();
  const [withStats] = await attachStats([habit], req.today);
  res.json({ habit: withStats });
});

exports.remove = asyncHandler(async (req, res) => {
  const habit = await findOwned(req);
  await CheckIn.deleteMany({ habit: habit._id });
  await habit.deleteOne();
  res.status(204).end();
});

exports.findOwned = findOwned;
