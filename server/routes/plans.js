const express = require('express');
const CultivationPlan = require('../models/CultivationPlan');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  res.json(await CultivationPlan.find().populate('herb oneTime.authorizedBy').sort('-createdAt'));
});

router.post('/', permit('Manager', 'Administrator'), async (req, res) => {
  const payload = { ...req.body };
  if (payload.type === 'one-time') {
    payload.oneTime = {
      ...(payload.oneTime || {}),
      authorizedBy: req.user._id,
      authorizedAt: new Date()
    };
  }
  const plan = await CultivationPlan.create(payload);
  await audit(req, 'create', 'CultivationPlan', plan._id.toString(), { type: plan.type });
  res.status(201).json(await plan.populate('herb oneTime.authorizedBy'));
});

router.put('/:id', permit('Manager', 'Administrator'), async (req, res) => {
  const plan = await CultivationPlan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate(
    'herb oneTime.authorizedBy'
  );
  if (!plan) return res.status(404).json({ message: 'Plan not found' });
  await audit(req, 'update', 'CultivationPlan', plan._id.toString());
  res.json(plan);
});

module.exports = router;
