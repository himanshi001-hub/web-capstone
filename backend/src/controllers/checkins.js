const CheckIn = require('../models/CheckIn');
const { HttpError, asyncHandler } = require('../utils/http');
const { isValidDate, diffDays } = require('../utils/dates');
const { attachStats } = require('../services/habitStats');
const { findOwned } = require('./habits');

const MAX_BACKFILL_DAYS = 30;

// POST /habits/:id/checkins   { date?: "YYYY-MM-DD", note?: string }
exports.create = asyncHandler(async (req, res) => {
  const habit = await findOwned(req);
  const date = req.body.date || req.today;

  if (!isValidDate(date)) throw new HttpError(400, 'Date must look like YYYY-MM-DD');
  if (date > req.today) throw new HttpError(400, "You can't check in for a future day");
  if (diffDays(date, req.today) > MAX_BACKFILL_DAYS) {
    throw new HttpError(400, `You can only backfill up to ${MAX_BACKFILL_DAYS} days`);
  }

  try {
    await CheckIn.create({
      user: req.user._id,
      habit: habit._id,
      date,
      note: String(req.body.note || '').slice(0, 200),
    });
  } catch (err) {
    // The unique compound index {habit, date} is the real guard against double check-ins,
    // even when two requests race each other.
    if (err.code === 11000) throw new HttpError(409, 'Already checked in for that day');
    throw err;
  }

  const [withStats] = await attachStats([habit], req.today);
  res.status(201).json({ habit: withStats });
});

// DELETE /habits/:id/checkins/:date   (undo)
exports.remove = asyncHandler(async (req, res) => {
  const habit = await findOwned(req);
  if (!isValidDate(req.params.date)) throw new HttpError(400, 'Date must look like YYYY-MM-DD');

  const { deletedCount } = await CheckIn.deleteOne({ habit: habit._id, date: req.params.date });
  if (!deletedCount) throw new HttpError(404, 'No check-in found for that day');

  const [withStats] = await attachStats([habit], req.today);
  res.json({ habit: withStats });
});
