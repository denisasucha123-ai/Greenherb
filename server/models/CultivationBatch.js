const mongoose = require('mongoose');

const lossSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true },
    registeredAt: { type: Date, default: Date.now },
    registeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { _id: true }
);

const cultivationBatchSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    herb: { type: mongoose.Schema.Types.ObjectId, ref: 'AromaticHerb', required: true },
    plans: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CultivationPlan' }],
    status: { type: String, enum: ['active', 'completed', 'compromised'], default: 'active' },
    actualStartDate: { type: Date, required: true },
    actualEndDate: Date,
    plannedQuantity: { type: Number, required: true, min: 0 },
    harvestedQuantity: { type: Number, default: 0, min: 0 },
    parentBatch: { type: mongoose.Schema.Types.ObjectId, ref: 'CultivationBatch' },
    losses: [lossSchema],
    notes: String
  },
  { timestamps: true }
);

cultivationBatchSchema.virtual('lostQuantity').get(function lostQuantity() {
  return this.losses.reduce((sum, loss) => sum + loss.quantity, 0);
});

cultivationBatchSchema.virtual('productivity').get(function productivity() {
  if (!this.plannedQuantity) return 0;
  return Number(((this.harvestedQuantity / this.plannedQuantity) * 100).toFixed(2));
});

cultivationBatchSchema.set('toJSON', { virtuals: true });
cultivationBatchSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('CultivationBatch', cultivationBatchSchema);
