const env = require('./src/config/env');
const connectDB = require('./src/config/db');
const app = require('./src/app');

async function start() {
  env.validate();
  await connectDB(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`🌱 HabitHub API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
