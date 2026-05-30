const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// POST /api/reports
router.post('/', auth(['PATIENT']), async (req, res) => {
  const { temperature, oxygenSat, heartRate, bloodPressure, symptoms, medications, hydration, weakness, notes } = req.body;
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (!patient) return res.status(404).json({ error: 'Patient profile not found' });

    const report = await prisma.dailyReport.create({
      data: {
        patientId: patient.id,
        temperature,
        oxygenSat,
        heartRate,
        bloodPressure,
        symptoms: symptoms || {},
        medications: medications || [],
        hydration: hydration || 'normal',
        weakness: weakness || 'none',
        notes,
      },
    });

    // Auto-create alert if temperature is high
    const alerts = [];
    if (temperature >= 38.5) {
      const alert = await prisma.alert.create({
        data: {
          patientId: patient.id,
          type: 'HIGH_TEMPERATURE',
          message: `High temperature reported: ${temperature}°C`,
          severity: temperature >= 39.5 ? 'HIGH' : 'MEDIUM',
        },
      });
      alerts.push(alert);

      const io = req.app.get('io');
      if (patient.assignedDoctorId) {
        io.to(`user:${patient.assignedDoctorId}`).emit('patient_vitals_update', {
          patientId: patient.id,
          patientName: req.user.name,
          temperature,
          alert: alert.message,
          timestamp: new Date().toISOString(),
        });
      }
    }

    res.status(201).json({ report, alerts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

// GET /api/reports — get reports (own for patient, by patientId for doctor)
router.get('/', auth(), async (req, res) => {
  try {
    const { patientId, days = 14 } = req.query;
    const since = new Date(Date.now() - parseInt(days) * 86400000);
    let where = { createdAt: { gte: since } };

    if (req.user.role === 'PATIENT') {
      const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
      if (!patient) return res.status(404).json({ error: 'Not found' });
      where.patientId = patient.id;
    } else if (patientId) {
      where.patientId = patientId;
    }

    const reports = await prisma.dailyReport.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      take: parseInt(days),
    });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// GET /api/reports/temperature-trend
router.get('/temperature-trend', auth(), async (req, res) => {
  try {
    const { patientId } = req.query;
    let pid = patientId;
    if (req.user.role === 'PATIENT') {
      const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
      pid = patient?.id;
    }
    if (!pid) return res.status(400).json({ error: 'Patient ID required' });

    const reports = await prisma.dailyReport.findMany({
      where: { patientId: pid },
      orderBy: { createdAt: 'asc' },
      select: { temperature: true, createdAt: true },
      take: 21,
    });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

module.exports = router;
