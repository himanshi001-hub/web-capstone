const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { HttpError, asyncHandler } = require('../utils/http');
const { signAccess, signRefresh, hashToken } = require('../utils/tokens');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SESSIONS = 5;

// Creates a fresh access/refresh pair. `replaceHash` removes the refresh token being rotated out.
async function issueTokens(user, replaceHash) {
  const accessToken = signAccess(user);
  const refreshToken = signRefresh(user);
  const kept = (user.refreshTokens || []).filter((h) => h !== replaceHash);
  kept.push(hashToken(refreshToken));
  user.refreshTokens = kept.slice(-MAX_SESSIONS);
  await user.save();
  return { accessToken, refreshToken, user };
}

exports.register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name) throw new HttpError(400, 'Please tell us your name');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters');
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists');

  const user = new User({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: email === env.adminEmail ? 'admin' : 'user',
  });
  res.status(201).json(await issueTokens(user));
});

exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = await User.findOne({ email }).select('+password +refreshTokens');
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  res.json(await issueTokens(user));
});

// Refresh-token rotation: every refresh invalidates the old token and returns a new pair.
// If a token that is validly signed but no longer on record shows up, it was probably stolen
// and replayed, so every session of that user is revoked.
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new HttpError(401, 'Refresh token required');

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.refreshSecret);
  } catch {
    throw new HttpError(401, 'Session expired, please sign in again');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user) throw new HttpError(401, 'Account no longer exists');

  const hash = hashToken(refreshToken);
  if (!user.refreshTokens.includes(hash)) {
    user.refreshTokens = [];
    await user.save();
    throw new HttpError(401, 'Session no longer valid, please sign in again');
  }

  res.json(await issueTokens(user, hash));
});

exports.logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    try {
      const payload = jwt.verify(refreshToken, env.refreshSecret, { ignoreExpiration: true });
      await User.updateOne({ _id: payload.sub }, { $pull: { refreshTokens: hashToken(refreshToken) } });
    } catch {
      /* an invalid token is already logged out */
    }
  }
  res.status(204).end();
});

exports.me = (req, res) => res.json({ user: req.user });
