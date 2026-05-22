const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const audit = require('../middleware/audit');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function sign(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'development-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user || !(await user.checkPassword(password || ''))) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  if (!user.active) return res.status(403).json({ message: 'User is inactive' });
  req.user = user;
  await audit(req, 'login', 'User', user._id.toString());
  res.json({ token: sign(user), user });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
