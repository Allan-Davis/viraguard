const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/admin/overview
router.get('/overview', auth(['ADMIN']), async (req, res) => {
  try {
    const [totalPatients, highRisk, mediumRisk, lowRisk, totalDoctors, unresolvedAlerts, recentReports] =
      await Promise.all([
        prisma.patientProfile.count(),
        prisma.patientProfile.count({ where: { riskLevel: 'HIGH' } }),
        prisma.patientProfile.count({ where: { riskLevel: 'MEDIUM' } }),
        prisma.patientProfile.count({ where: { riskLevel: 'LOW' } }),
        prisma.doctorProfile.count(),
        prisma.alert.count({ where: { resolved: false } }),
        prisma.dailyReport.findMany({
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: { temperature: true, createdAt: true },
        }),
      ]);

    // Compliance
    const patients = await prisma.patientProfile.findMany({
      include: { _count: { select: { dailyReports: true } } },
    });
    const avgCompliance =
      patients.length > 0
        ? Math.round(
            patients.reduce((sum, p) => {
              const days = Math.max(1, Math.floor((Date.now() - (p.quarantineStart || new Date()).getTime()) / 86400000));
              return sum + Math.min(100, Math.round((p._count.dailyReports / days) * 100));
            }, 0) / patients.length
          )
        : 0;

    res.json({
      totalPatients,
      highRisk,
      mediumRisk,
      lowRisk,
      totalDoctors,
      unresolvedAlerts,
      avgCompliance,
      recentReports,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch overview' });
  }
});

// GET /api/admin/heatmap
router.get('/heatmap', auth(['ADMIN', 'DOCTOR']), async (req, res) => {
  try {
    const patients = await prisma.patientProfile.findMany({
      where: { latitude: { not: null }, longitude: { not: null } },
      select: {
        id: true,
        latitude: true,
        longitude: true,
        location: true,
        riskLevel: true,
        user: { select: { name: true } },
      },
    });
    res.json(patients);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch heatmap data' });
  }
});

// GET /api/admin/alerts
router.get('/alerts', auth(['ADMIN', 'DOCTOR']), async (req, res) => {
  try {
    const alerts = await prisma.alert.findMany({
      where: { resolved: false },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        patient: { include: { user: { select: { name: true, phone: true } } } },
      },
    });
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// PUT /api/admin/alerts/:id/resolve
router.put('/alerts/:id/resolve', auth(['ADMIN', 'DOCTOR']), async (req, res) => {
  try {
    const alert = await prisma.alert.update({
      where: { id: req.params.id },
      data: { resolved: true, resolvedAt: new Date() },
    });
    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve alert' });
  }
});

// GET /api/admin/config
router.get('/config', auth(['ADMIN']), async (req, res) => {
  try {
    let config = await prisma.outbreakConfig.findFirst();
    if (!config) {
      config = await prisma.outbreakConfig.create({
        data: { disease: 'Ebola Virus Disease' },
      });
    }
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

// PUT /api/admin/config
router.put('/config', auth(['ADMIN']), async (req, res) => {
  const { disease, quarantineDays, highRiskTempC, movementRestriction, activeZones } = req.body;
  try {
    let config = await prisma.outbreakConfig.findFirst();
    if (config) {
      config = await prisma.outbreakConfig.update({
        where: { id: config.id },
        data: { disease, quarantineDays, highRiskTempC, movementRestriction, activeZones },
      });
    } else {
      config = await prisma.outbreakConfig.create({
        data: { disease, quarantineDays, highRiskTempC, movementRestriction, activeZones },
      });
    }
    // Broadcast config change
    req.app.get('io').emit('config_updated', config);
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update config' });
  }
});

// GET /api/admin/users
router.get('/users', auth(['ADMIN']), async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const users = await prisma.user.findMany({
      where: role ? { role } : {},
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
      select: { id: true, name: true, phone: true, email: true, role: true, isActive: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// PUT /api/admin/users/:id/toggle
router.put('/users/:id/toggle', auth(['ADMIN']), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive },
    });
    res.json({ isActive: updated.isActive });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

module.exports = router;
