const express = require('express');
const CultivationBatch = require('../models/CultivationBatch');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const batches = await CultivationBatch.find().populate('herb plans').sort('-createdAt');
  res.json(batches);
});

router.post('/', permit('Manager', 'Administrator'), async (req, res) => {
  const batch = await CultivationBatch.create(req.body);
  await audit(req, 'create', 'CultivationBatch', batch._id.toString(), { code: batch.code });
  res.status(201).json(await batch.populate('herb plans'));
});

router.put('/:id', permit('Manager', 'Administrator'), async (req, res) => {
  const batch = await CultivationBatch.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate(
    'herb plans'
  );
  if (!batch) return res.status(404).json({ message: 'Batch not found' });
  await audit(req, 'update', 'CultivationBatch', batch._id.toString());
  res.json(batch);
});

router.post('/:id/losses', permit('Technician', 'Manager', 'Administrator'), async (req, res) => {
  const batch = await CultivationBatch.findById(req.params.id);
  if (!batch) return res.status(404).json({ message: 'Batch not found' });
  batch.losses.push({ quantity: req.body.quantity, reason: req.body.reason, registeredBy: req.user._id });
  await batch.save();
  await audit(req, 'register_loss', 'CultivationBatch', batch._id.toString(), req.body);
  res.status(201).json(await batch.populate('herb plans'));
});

router.post('/:id/split', permit('Manager', 'Administrator'), async (req, res) => {
  const source = await CultivationBatch.findById(req.params.id);
  if (!source) return res.status(404).json({ message: 'Batch not found' });
  const child = await CultivationBatch.create({
    code: req.body.code,
    herb: source.herb,
    plans: source.plans,
    status: 'active',
    actualStartDate: req.body.actualStartDate || new Date(),
    plannedQuantity: req.body.plannedQuantity,
    parentBatch: source._id,
    notes: req.body.notes
  });
  await audit(req, 'split', 'CultivationBatch', source._id.toString(), { child: child._id, quantity: child.plannedQuantity });
  res.status(201).json(await child.populate('herb plans'));
});

module.exports = router;
