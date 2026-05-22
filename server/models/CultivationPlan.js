const mongoose = require('mongoose');

const rangeSchema = new mongoose.Schema({ min: Number, max: Number }, { _id: false });

const cultivationPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    herb: { type: mongoose.Schema.Types.ObjectId, ref: 'AromaticHerb', required: true },
    type: { type: String, enum: ['regular', 'emergency', 'one-time'], required: true },
    automationMode: { type: String, enum: ['Manual', 'Automatic'], default: 'Manual' },
    ranges: {
      temperature: rangeSchema,
      humidity: rangeSchema,
      lightIntensity: rangeSchema
    },
    wateringPlan: String,
    fertilizationSchedule: String,
    estimatedCycleDays: Number,
    emergency: {
      minimumIntervalHours: Number,
      interventionType: String,
      dosageOrIntensity: String
    },
    oneTime: {
      authorizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      authorizationNote: String,
      authorizedAt: Date
    },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

cultivationPlanSchema.pre('validate', function validatePlan(next) {
  if (this.type === 'regular') {
    const hasRanges = this.ranges?.temperature && this.ranges?.humidity && this.ranges?.lightIntensity;
    if (!hasRanges || !this.wateringPlan || !this.fertilizationSchedule || !this.estimatedCycleDays) {
      return next(new Error('Regular plans require ranges, watering, fertilization, and estimated cycle duration'));
    }
  }
  if (this.type === 'emergency') {
    const data = this.emergency || {};
    if (!data.minimumIntervalHours || !data.interventionType || !data.dosageOrIntensity) {
      return next(new Error('Emergency plans require interval, intervention type, and dosage/intensity'));
    }
  }
  if (this.type === 'one-time' && !this.oneTime?.authorizedBy) {
    return next(new Error('One-time plans require manager authorization'));
  }
  next();
});

module.exports = mongoose.model('CultivationPlan', cultivationPlanSchema);
