const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// We use try-catch so it won't crash if models/User isn't present
let User = null;
try {
  User = require('../models/User');
} catch (error) {
  console.log("Warning: User model not found. Auth routes might fail if triggered.");
}

// @route   GET /api/auth/test
// @desc    Test auth route
// @access  Public
router.get('/test', (req, res) => {
  res.json({ msg: "Auth route is working correctly!" });
});

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', async (req, res) => {
  if (!User) return res.status(500).json({ error: "User model not initialized." });
  
  try {
    const { name, email, password } = req.body;
    
    // Placeholder validation
    if (!name || !email || !password) {
       return res.status(400).json({ msg: 'Please provide all fields' });
    }

    let user = await User.findOne({ email });

    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    user = new User({ name, email, password });
    
    // In production, we should handle bcrypt securely
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    const payload = { user: { id: user.id } };
    
    const secret = process.env.JWT_SECRET || 'supersecretjwtkey123';
    jwt.sign(payload, secret, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    });
  } catch (err) {
    console.error("Auth Register Error:", err.message);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  if (!User) return res.status(500).json({ error: "User model not initialized." });

  try {
    const { email, password } = req.body;
    let user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const payload = { user: { id: user.id } };
    const secret = process.env.JWT_SECRET || 'supersecretjwtkey123';
    
    jwt.sign(payload, secret, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
    });
  } catch (err) {
    console.error("Auth Login Error:", err.message);
    res.status(500).json({ error: 'Server error during login' });
  }
});

module.exports = router;
