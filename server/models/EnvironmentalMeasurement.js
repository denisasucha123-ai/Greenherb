const mongoose = require('mongoose');

const environmentalMeasurementSchema = new mongoose.Schema(
  {
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'CultivationBatch', required: true },
    temperature: Number,
    humidity: Number,
    lightIntensity: Number,
    sensorId: { type: String, required: true, trim: true },
    measuredAt: { type: Date, default: Date.now },
    registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String
  },
  { timestamps: true }
);

module.exports = mongoose.model('EnvironmentalMeasurement', environmentalMeasurementSchema);
