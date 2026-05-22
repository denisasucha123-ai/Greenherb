const express = require('express');
const Alert = require('../models/Alert');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const query = req.query.status ? { status: req.query.status } : {};
  res.json(await Alert.find(query).populate('batch measurement decidedBy').sort('-createdAt'));
});

router.patch('/:id/resolve', permit('Technician', 'Manager', 'Administrator'), async (req, res) => {
  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { status: 'Resolved', decidedBy: req.user._id, decidedAt: new Date(), decisionJustification: req.body.justification },
    { new: true, runValidators: true }
  ).populate('batch measurement decidedBy');
  if (!alert) return res.status(404).json({ message: 'Alert not found' });
  await audit(req, 'resolve', 'Alert', alert._id.toString());
  res.json(alert);
});

router.patch('/:id/ignore', permit('Manager', 'Administrator'), async (req, res) => {
  if (!req.body.justification) return res.status(400).json({ message: 'Justification is required' });
  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { status: 'Ignored', decidedBy: req.user._id, decidedAt: new Date(), decisionJustification: req.body.justification },
    { new: true, runValidators: true }
  ).populate('batch measurement decidedBy');
  if (!alert) return res.status(404).json({ message: 'Alert not found' });
  await audit(req, 'ignore', 'Alert', alert._id.toString(), { justification: req.body.justification });
  res.json(alert);
});

module.exports = router;
