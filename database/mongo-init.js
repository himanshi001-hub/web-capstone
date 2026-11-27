// Runs once when the MongoDB container is first created (docker-entrypoint-initdb.d).
// You can also run it by hand:  mongosh mongodb://127.0.0.1:27017 database/mongo-init.js
//
// Mongoose creates the same indexes automatically when the API starts; this script just
// lets you set the database up (with schema validation) before the first request.

const habithub = db.getSiblingDB('habithub');

function ensure(name, options) {
  if (!habithub.getCollectionNames().includes(name)) habithub.createCollection(name, options);
}

ensure('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email', 'password', 'role'],
      properties: {
        name: { bsonType: 'string', maxLength: 60 },
        email: { bsonType: 'string' },
        password: { bsonType: 'string', description: 'bcrypt hash' },
        role: { enum: ['user', 'admin'] },
        refreshTokens: { bsonType: 'array', items: { bsonType: 'string' } },
      },
    },
  },
});

ensure('habits', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['user', 'name', 'frequency', 'target'],
      properties: {
        name: { bsonType: 'string', maxLength: 60 },
        frequency: { enum: ['daily', 'weekly'] },
        target: { bsonType: ['int', 'double'], minimum: 1, maximum: 7 },
      },
    },
  },
});

ensure('checkins', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['user', 'habit', 'date'],
      properties: {
        date: { bsonType: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
      },
    },
  },
});

habithub.users.createIndex({ email: 1 }, { unique: true });
habithub.habits.createIndex({ user: 1, createdAt: -1 });
// The important one: a habit can only be checked off once per day.
habithub.checkins.createIndex({ habit: 1, date: 1 }, { unique: true });
habithub.checkins.createIndex({ user: 1, date: 1 });

print('✅ HabitHub database ready');
