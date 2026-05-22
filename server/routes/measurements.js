const express = require('express');
const EnvironmentalMeasurement = require('../models/EnvironmentalMeasurement');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');
const { generateAlertsForMeasurement } = require('../utils/alerts');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const query = req.query.batch ? { batch: req.query.batch } : {};
  res.json(await EnvironmentalMeasurement.find(query).populate('batch registeredBy').sort('-measuredAt'));
});

router.post('/', permit('Technician', 'Manager', 'Administrator'), async (req, res) => {
  const measurement = await EnvironmentalMeasurement.create({ ...req.body, registeredBy: req.user._id });
  const alerts = await generateAlertsForMeasurement(measurement);
  await audit(req, 'create', 'EnvironmentalMeasurement', measurement._id.toString(), { generatedAlerts: alerts.length });
  res.status(201).json({ measurement: await measurement.populate('batch registeredBy'), alerts });
});

module.exports = router;
