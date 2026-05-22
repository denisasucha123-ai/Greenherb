const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'CultivationBatch', required: true },
    measurement: { type: mongoose.Schema.Types.ObjectId, ref: 'EnvironmentalMeasurement' },
    severity: { type: String, enum: ['Informational', 'Warning', 'Critical'], required: true },
    status: { type: String, enum: ['Open', 'Resolved', 'Ignored'], default: 'Open' },
    reason: { type: String, required: true },
    suggestedAction: String,
    automationMode: { type: String, enum: ['Manual', 'Automatic'], default: 'Manual' },
    executedAction: String,
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decisionJustification: String,
    decidedAt: Date
  },
  { timestamps: true }
);

alertSchema.pre('validate', function requireIgnoredJustification(next) {
  if (this.status === 'Ignored' && !this.decisionJustification) {
    return next(new Error('A justification is mandatory when ignoring an alert'));
  }
  next();
});

module.exports = mongoose.model('Alert', alertSchema);
