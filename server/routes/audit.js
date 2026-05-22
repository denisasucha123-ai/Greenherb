const express = require('express');
const AuditLog = require('../models/AuditLog');
const { requireAuth, permit } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, permit('Manager', 'Administrator'), async (req, res) => {
  res.json(await AuditLog.find().populate('user').sort('-createdAt').limit(200));
});

module.exports = router;
