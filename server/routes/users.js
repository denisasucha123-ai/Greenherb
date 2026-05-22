const express = require('express');
const User = require('../models/User');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

router.get('/', permit('Administrator'), async (req, res) => {
  res.json(await User.find().sort('name'));
});

router.post('/', permit('Administrator'), async (req, res) => {
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash: await User.hashPassword(req.body.password),
    role: req.body.role,
    active: req.body.active !== false
  });
  await audit(req, 'create', 'User', user._id.toString(), { email: user.email, role: user.role });
  res.status(201).json(user);
});

router.put('/:id', permit('Administrator'), async (req, res) => {
  const update = {
    name: req.body.name,
    email: req.body.email,
    role: req.body.role,
    active: req.body.active
  };
  Object.keys(update).forEach((key) => update[key] === undefined && delete update[key]);
  if (req.body.password) update.passwordHash = await User.hashPassword(req.body.password);
  const user = await User.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ message: 'User not found' });
  await audit(req, 'update', 'User', user._id.toString(), update);
  res.json(user);
});

module.exports = router;
