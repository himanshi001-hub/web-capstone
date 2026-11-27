require('dotenv').config();

const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/habithub',
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTtl: process.env.REFRESH_TOKEN_TTL || '7d',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  isProd: process.env.NODE_ENV === 'production',
  validate() {
    const missing = [];
    if (!this.accessSecret) missing.push('JWT_ACCESS_SECRET');
    if (!this.refreshSecret) missing.push('JWT_REFRESH_SECRET');
    if (missing.length) {
      throw new Error(`Missing environment variables: ${missing.join(', ')} (see backend/.env.example)`);
    }
  },
};

module.exports = env;
