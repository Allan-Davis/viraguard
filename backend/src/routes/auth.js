const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

const signToken = (user) =>
  jwt.sign({ userId: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['PATIENT', 'DOCTOR', 'ADMIN']).withMessage('Invalid role'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, phone, email, password, role, age, location, specialty, facility } = req.body;

    try {
      const existing = await prisma.user.findUnique({ where: { phone } });
      if (existing) return res.status(409).json({ error: 'Phone number already registered' });

      const hashed = await bcrypt.hash(password, 12);
      const user = await prisma.user.create({
        data: {
          name,
          phone,
          email,
          password: hashed,
          role,
          ...(role === 'PATIENT' && {
            patientProfile: {
              create: {
                age: age ? parseInt(age) : null,
                location: location || null,
                quarantineStart: new Date(),
                quarantineEnd: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
              },
            },
          }),
          ...(role === 'DOCTOR' && {
            doctorProfile: {
              create: { specialty: specialty || 'Infectious Disease', facility: facility || null },
            },
          }),
        },
        include: { patientProfile: true, doctorProfile: true },
      });

      const token = signToken(user);
      res.status(201).json({ token, user: sanitize(user) });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Registration failed' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('phone').trim().notEmpty(),
    body('password').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { phone, password } = req.body;
    try {
      const user = await prisma.user.findUnique({
        where: { phone },
        include: { patientProfile: true, doctorProfile: true },
      });
      if (!user || !user.isActive) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const token = signToken(user);
      res.json({ token, user: sanitize(user) });
    } catch (err) {
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

// GET /api/auth/me
router.get('/me', auth(), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { patientProfile: true, doctorProfile: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(sanitize(user));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/auth/profile
router.put('/profile', auth(), async (req, res) => {
  const { name, email, location, latitude, longitude, age, specialty, facility } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { name, email },
      include: { patientProfile: true, doctorProfile: true },
    });
    if (req.user.role === 'PATIENT' && user.patientProfile) {
      await prisma.patientProfile.update({
        where: { userId: req.user.userId },
        data: { location, latitude, longitude, age: age ? parseInt(age) : undefined },
      });
    }
    if (req.user.role === 'DOCTOR' && user.doctorProfile) {
      await prisma.doctorProfile.update({
        where: { userId: req.user.userId },
        data: { specialty, facility },
      });
    }
    res.json({ message: 'Profile updated' });
  } catch (err) {
    res.status(500).json({ error: 'Update failed' });
  }
});

function sanitize(user) {
  const { password, ...safe } = user;
  return safe;
}

module.exports = router;
