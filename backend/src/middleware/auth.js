const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { HttpError, asyncHandler } = require('../utils/http');
const { isValidDate, diffDays, todayUTC } = require('../utils/dates');

// Verifies the Bearer access token and loads the user onto req.user.
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, env.accessSecret);
  } catch (err) {
    throw new HttpError(401, err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid token', 'TOKEN_INVALID');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
});

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You do not have access to this resource'));

// The browser sends its local calendar day in `X-Client-Date`, so "today" matches what the user sees.
// We only trust it if it is within a day of the server's UTC date.
const clientDate = (req, res, next) => {
  const sent = req.headers['x-client-date'];
  const utc = todayUTC();
  req.today = isValidDate(sent) && Math.abs(diffDays(utc, sent)) <= 1 ? sent : utc;
  next();
};

module.exports = { authenticate, requireRole, clientDate };
