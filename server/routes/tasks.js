const express = require('express');
const Task = require('../models/Task');
const { requireAuth, permit } = require('../middleware/auth');
const audit = require('../middleware/audit');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const query = req.query.status ? { status: req.query.status } : {};
  res.json(await Task.find(query).populate('batch plan completedBy').sort('dueAt'));
});

router.post('/', permit('Technician', 'Manager', 'Administrator'), async (req, res) => {
  const task = await Task.create(req.body);
  await audit(req, 'create', 'Task', task._id.toString(), { type: task.type });
  res.status(201).json(await task.populate('batch plan'));
});

router.patch('/:id/complete', permit('Technician', 'Manager', 'Administrator'), async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { status: 'completed', completedAt: new Date(), completedBy: req.user._id, notes: req.body.notes },
    { new: true, runValidators: true }
  ).populate('batch plan completedBy');
  if (!task) return res.status(404).json({ message: 'Task not found' });
  await audit(req, 'complete', 'Task', task._id.toString());
  res.json(task);
});

module.exports = router;
