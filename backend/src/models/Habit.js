const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: [true, 'Habit name is required'], trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    emoji: { type: String, default: '🎯', maxlength: 8 },
    color: { type: String, default: '#2e7d62', match: /^#[0-9a-fA-F]{6}$/ },
    // daily  → should be done every day
    // weekly → should be done `target` times per week
    frequency: { type: String, enum: ['daily', 'weekly'], default: 'daily' },
    target: { type: Number, min: 1, max: 7, default: 1 },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Habit', habitSchema);
