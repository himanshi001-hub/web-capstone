// Fills the database with demo data:  npm run seed
// ⚠️  This WIPES the users, habits and checkins collections first.
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDB = require('./config/db');
const User = require('./models/User');
const Habit = require('./models/Habit');
const CheckIn = require('./models/CheckIn');
const { addDays, todayUTC } = require('./utils/dates');

const today = todayUTC();

const DEMO_HABITS = [
  { name: 'Morning run', emoji: '🏃', color: '#e4572e', description: '20 minutes before breakfast', p: 0.7, streak: 6 },
  { name: 'Read 20 pages', emoji: '📚', color: '#4361ee', description: 'Anything that is not a screen', p: 0.8, streak: 0 },
  { name: 'Drink 2L of water', emoji: '💧', color: '#17a2b8', description: '', p: 0.9, streak: 23 },
  { name: 'Meditate', emoji: '🧘', color: '#7b5ea7', description: '10 quiet minutes', p: 0.6, streak: 3 },
  { name: 'Strength training', emoji: '🏋️', color: '#2e7d62', description: 'Gym or home workout', frequency: 'weekly', target: 3, p: 0.4, streak: 0 },
  { name: 'Evening journal', emoji: '✍️', color: '#f08a24', description: 'Three lines about the day', p: 0.5, streak: 0 },
];

function makeCheckIns(user, habit, p, streak, days = 90) {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(today, -i);
    const forced = i < streak;
    // the day right after a forced streak is a "miss" so streaks look realistic
    const missed = i === streak && streak > 0;
    if (forced || (!missed && Math.random() < p)) rows.push({ user, habit, date });
  }
  return rows;
}

async function seed() {
  await connectDB(env.mongoUri);
  await Promise.all([User.deleteMany({}), Habit.deleteMany({}), CheckIn.deleteMany({})]);
  await Promise.all([User.init(), Habit.init(), CheckIn.init()]); // make sure indexes exist

  const hash = (pw) => bcrypt.hash(pw, 10);
  const admin = await User.create({ name: 'Ava Admin', email: 'admin@habithub.dev', password: await hash('Admin@1234'), role: 'admin' });
  const demo = await User.create({ name: 'Dana Demo', email: 'demo@habithub.dev', password: await hash('Demo@1234') });
  const extras = await User.create([
    { name: 'Ravi Kumar', email: 'ravi@example.com', password: await hash('Password1!') },
    { name: 'Mia Chen', email: 'mia@example.com', password: await hash('Password1!') },
    { name: 'Leo Martins', email: 'leo@example.com', password: await hash('Password1!') },
  ]);

  const checkIns = [];
  for (const spec of DEMO_HABITS) {
    const habit = await Habit.create({
      user: demo._id,
      name: spec.name,
      description: spec.description,
      emoji: spec.emoji,
      color: spec.color,
      frequency: spec.frequency || 'daily',
      target: spec.target || 1,
      createdAt: new Date(Date.now() - 90 * 864e5), // back-dated so reports have history to measure against
    });
    checkIns.push(...makeCheckIns(demo._id, habit._id, spec.p, spec.streak));
  }

  for (const u of [admin, ...extras]) {
    const picks = DEMO_HABITS.slice(0, 2 + Math.floor(Math.random() * 3));
    for (const spec of picks) {
      const habit = await Habit.create({
        user: u._id,
        name: spec.name,
        emoji: spec.emoji,
        color: spec.color,
        frequency: spec.frequency || 'daily',
        target: spec.target || 1,
        createdAt: new Date(Date.now() - 45 * 864e5),
      });
      checkIns.push(...makeCheckIns(u._id, habit._id, 0.3 + Math.random() * 0.5, 0, 45));
    }
  }

  await CheckIn.insertMany(checkIns);
  console.log(`🌱 Seeded ${await User.countDocuments()} users, ${await Habit.countDocuments()} habits, ${checkIns.length} check-ins`);
  console.log('   admin → admin@habithub.dev / Admin@1234');
  console.log('   demo  → demo@habithub.dev  / Demo@1234');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
