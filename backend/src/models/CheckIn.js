const mongoose = require('mongoose');

const checkInSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
    // Calendar day in the user's local time, stored as "YYYY-MM-DD".
    // Strings keep streak maths free of timezone surprises.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

// One check-in per habit per day – this is what prevents duplicates.
checkInSchema.index({ habit: 1, date: 1 }, { unique: true });
// Fast per-user range queries for reports and admin stats.
checkInSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model('CheckIn', checkInSchema);
