const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();


router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'username and password required' });

    const existing = await User.findOne({ username });
    if (existing) return res.status(409).json({ message: 'username already taken' });

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = new User({ username, passwordHash });
    await user.save();

    return res.status(201).json({ message: 'user created', user: { id: user._id, username: user.username } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'server error' });
  }
});


router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'username and password required' });

    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ message: 'invalid username' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'invalid password' });

    const payload = { id: user._id, username: user.username };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });

    return res.json({ token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'server error' });
  }
});


router.get('/profile', authMiddleware, async (req, res) => {
  try {
    let localExpiresAt = null;

    if (req.user.exp) {
     
      const utcDate = new Date(req.user.exp * 1000);

 
      localExpiresAt = utcDate.toLocaleString(); 
     
    }

    const userData = {
      id: req.user.id,
      username: req.user.username,
      tokenExpiresAt: localExpiresAt
    };

    return res.json({ user: userData });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'server error' });
  }
});

module.exports = router;
