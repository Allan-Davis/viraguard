const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// Risk scoring engine
function computeRisk(symptoms, temperature, exposureHistory) {
  let score = 0;
  if (symptoms.fever) score += 2;
  if (symptoms.vomiting) score += 2;
  if (symptoms.bleeding) score += 5;
  if (symptoms.headache) score += 1;
  if (symptoms.fatigue) score += 1;
  if (symptoms.rash) score += 2;
  if (symptoms.diarrhea) score += 2;
  if (temperature >= 38.0) score += 2;
  if (temperature >= 38.5) score += 1;
  if (temperature >= 39.0) score += 2;
  if (temperature >= 40.0) score += 3;
  if (exposureHistory.confirmedContact) score += 4;
  if (exposureHistory.funeral) score += 3;
  if (exposureHistory.travelOutbreakZone) score += 3;
  if (exposureHistory.healthcareWorker) score += 2;
  if (exposureHistory.handledAnimalCorpse) score += 2;

  let level = 'LOW';
  if (score >= 10) level = 'HIGH';
  else if (score >= 5) level = 'MEDIUM';
  return { score, level };
}

// POST /api/assessments
router.post('/', auth(['PATIENT']), async (req, res) => {
  const { symptoms, temperature, hydration, weakness, exposureHistory, notes } = req.body;
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (!patient) return res.status(404).json({ error: 'Patient profile not found' });

    const { score, level } = computeRisk(symptoms, temperature, exposureHistory);

    const assessment = await prisma.assessment.create({
      data: {
        patientId: patient.id,
        symptoms,
        temperature,
        hydration,
        weakness,
        exposureHistory,
        riskScore: score,
        riskLevel: level,
        notes,
      },
    });

    // Update patient's risk level
    await prisma.patientProfile.update({
      where: { id: patient.id },
      data: { riskLevel: level },
    });

    // Create alert for high risk
    let alert = null;
    if (level === 'HIGH') {
      alert = await prisma.alert.create({
        data: {
          patientId: patient.id,
          type: 'SYMPTOM_SPIKE',
          message: `High risk assessment — score ${score}/20. Fever: ${temperature}°C. Bleeding: ${symptoms.bleeding ? 'Yes' : 'No'}.`,
          severity: 'HIGH',
        },
      });
      // Real-time alert to assigned doctor
      const io = req.app.get('io');
      if (patient.assignedDoctorId) {
        io.to(`user:${patient.assignedDoctorId}`).emit('patient_high_risk', {
          patientId: patient.id,
          patientName: req.user.name,
          riskScore: score,
          temperature,
          symptoms,
          timestamp: new Date().toISOString(),
        });
      }
      // Broadcast to all admins/doctors
      io.emit('outbreak_alert', {
        type: 'HIGH_RISK_ASSESSMENT',
        patientId: patient.id,
        riskScore: score,
        location: patient.location,
        timestamp: new Date().toISOString(),
      });
    }

    res.status(201).json({ assessment, riskLevel: level, riskScore: score, alert });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save assessment' });
  }
});

// GET /api/assessments — patient gets own, doctor gets patients'
router.get('/', auth(), async (req, res) => {
  try {
    let assessments;
    if (req.user.role === 'PATIENT') {
      const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
      if (!patient) return res.status(404).json({ error: 'Profile not found' });
      assessments = await prisma.assessment.findMany({
        where: { patientId: patient.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
    } else {
      const { patientId } = req.query;
      assessments = await prisma.assessment.findMany({
        where: patientId ? { patientId } : {},
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { patient: { include: { user: { select: { name: true } } } } },
      });
    }
    res.json(assessments);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

// GET /api/assessments/latest
router.get('/latest', auth(['PATIENT']), async (req, res) => {
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (!patient) return res.status(404).json({ error: 'Not found' });
    const assessment = await prisma.assessment.findFirst({
      where: { patientId: patient.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json(assessment);
  } catch (err) {
    res.status(500).json({ error: 'Failed' });
  }
});

module.exports = router;
