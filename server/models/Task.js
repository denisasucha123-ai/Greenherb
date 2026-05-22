const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'CultivationBatch', required: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'CultivationPlan' },
    type: { type: String, enum: ['watering', 'fertilization', 'harvesting', 'monitoring'], required: true },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    dueAt: Date,
    completedAt: Date,
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
