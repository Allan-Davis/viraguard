const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/patients — doctor/admin gets their patient list
router.get('/', auth(['DOCTOR', 'ADMIN']), async (req, res) => {
  try {
    const { risk, search, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      ...(risk && { riskLevel: risk }),
      ...(req.user.role === 'DOCTOR' && { assignedDoctorId: req.user.userId }),
      ...(search && {
        user: { name: { contains: search, mode: 'insensitive' } },
      }),
    };

    const [patients, total] = await Promise.all([
      prisma.patientProfile.findMany({
        where,
        skip,
        take: parseInt(limit),
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
          _count: { select: { dailyReports: true, alerts: { where: { resolved: false } } } },
        },
        orderBy: [
          { riskLevel: 'desc' },
          { updatedAt: 'desc' },
        ],
      }),
      prisma.patientProfile.count({ where }),
    ]);

    res.json({ patients, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// GET /api/patients/:id
router.get('/:id', auth(['DOCTOR', 'ADMIN', 'PATIENT']), async (req, res) => {
  try {
    const patient = await prisma.patientProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        assessments: { orderBy: { createdAt: 'desc' }, take: 5 },
        dailyReports: { orderBy: { createdAt: 'desc' }, take: 14 },
        alerts: { where: { resolved: false }, orderBy: { createdAt: 'desc' } },
        appointments: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { scheduledAt: 'desc' },
          take: 5,
          include: {
            doctor: { include: { user: { select: { name: true } } } },
          },
        },
      },
    });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });

    // Patients can only view their own profile
    if (req.user.role === 'PATIENT' && patient.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(patient);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

// GET /api/patients/me/profile — patient gets their own profile
router.get('/me/profile', auth(['PATIENT']), async (req, res) => {
  try {
    const patient = await prisma.patientProfile.findUnique({
      where: { userId: req.user.userId },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        assessments: { orderBy: { createdAt: 'desc' }, take: 3 },
        dailyReports: { orderBy: { createdAt: 'desc' }, take: 7 },
        alerts: { where: { resolved: false } },
      },
    });
    if (!patient) return res.status(404).json({ error: 'Profile not found' });
    res.json(patient);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/patients/:id/assign-doctor
router.put('/:id/assign-doctor', auth(['DOCTOR', 'ADMIN']), async (req, res) => {
  const { doctorId } = req.body;
  try {
    const patient = await prisma.patientProfile.update({
      where: { id: req.params.id },
      data: { assignedDoctorId: doctorId },
    });
    res.json(patient);
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign doctor' });
  }
});

// POST /api/patients/location — patient logs location
router.post('/location', auth(['PATIENT']), async (req, res) => {
  const { latitude, longitude, address } = req.body;
  try {
    const [log, profile] = await Promise.all([
      prisma.locationLog.create({
        data: { userId: req.user.userId, latitude, longitude, address, verified: true },
      }),
      prisma.patientProfile.update({
        where: { userId: req.user.userId },
        data: { latitude, longitude, location: address },
      }),
    ]);
    // Real-time: notify assigned doctor
    const io = req.app.get('io');
    if (profile.assignedDoctorId) {
      io.to(`user:${profile.assignedDoctorId}`).emit('patient_location_update', {
        patientId: profile.id,
        latitude,
        longitude,
        address,
        timestamp: new Date().toISOString(),
      });
    }
    res.json({ message: 'Location logged', log });
  } catch (err) {
    res.status(500).json({ error: 'Failed to log location' });
  }
});

// GET /api/patients/:id/compliance — quarantine compliance metrics
router.get('/:id/compliance', auth(['DOCTOR', 'ADMIN', 'PATIENT']), async (req, res) => {
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { id: req.params.id } });
    if (!patient) return res.status(404).json({ error: 'Not found' });

    const start = patient.quarantineStart || new Date(Date.now() - 21 * 86400000);
    const daysSinceStart = Math.floor((Date.now() - start.getTime()) / 86400000);
    const expectedReports = Math.min(daysSinceStart + 1, patient.quarantineDays);

    const [actualReports, locationCheckins, appointments] = await Promise.all([
      prisma.dailyReport.count({ where: { patientId: req.params.id } }),
      prisma.locationLog.count({ where: { userId: patient.userId } }),
      prisma.appointment.count({
        where: { patientId: req.params.id, status: 'COMPLETED' },
      }),
    ]);

    const compliance = expectedReports > 0 ? Math.round((actualReports / expectedReports) * 100) : 0;
    res.json({
      daysSinceStart,
      quarantineDays: patient.quarantineDays,
      expectedReports,
      actualReports,
      locationCheckins,
      appointments,
      compliance: Math.min(compliance, 100),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute compliance' });
  }
});

// POST /api/patients/support-request — patient requests support
router.post('/support-request', auth(['PATIENT']), async (req, res) => {
  const { type, details } = req.body;
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (!patient) return res.status(404).json({ error: 'Profile not found' });

    const alert = await prisma.alert.create({
      data: {
        patientId: patient.id,
        type: 'EMERGENCY',
        message: `Support request: ${type}${details ? ' — ' + details : ''}`,
        severity: 'MEDIUM',
      },
    });

    const io = req.app.get('io');
    io.emit('support_request', { patientId: patient.id, type, details, timestamp: new Date().toISOString() });

    res.json({ message: 'Support request submitted', alert });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit support request' });
  }
});

module.exports = router;
