const mongoose = require('mongoose');

const aromaticHerbSchema = new mongoose.Schema(
  {
    commonName: { type: String, required: true, trim: true },
    scientificName: { type: String, trim: true },
    variety: { type: String, trim: true },
    description: { type: String, trim: true },
    idealTemperature: { min: Number, max: Number },
    idealHumidity: { min: Number, max: Number },
    idealLight: { min: Number, max: Number },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('AromaticHerb', aromaticHerbSchema);
