const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const env = require('../config/env');

const signAccess = (user) =>
  jwt.sign({ role: user.role }, env.accessSecret, {
    subject: String(user._id),
    expiresIn: env.accessTtl,
  });

// `jti` makes every refresh token unique even when issued within the same second.
const signRefresh = (user) =>
  jwt.sign({ jti: crypto.randomUUID() }, env.refreshSecret, {
    subject: String(user._id),
    expiresIn: env.refreshTtl,
  });

// Only hashes of refresh tokens are stored, so a database leak can't be replayed.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { signAccess, signRefresh, hashToken };
