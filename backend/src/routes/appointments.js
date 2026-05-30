const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// POST /api/appointments
router.post('/', auth(['PATIENT']), async (req, res) => {
  const { doctorId, type, scheduledAt, notes } = req.body;
  try {
    const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
    if (!patient) return res.status(404).json({ error: 'Patient profile not found' });

    const doctor = await prisma.doctorProfile.findUnique({ where: { id: doctorId } });
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

    const appointment = await prisma.appointment.create({
      data: {
        patientId: patient.id,
        doctorId,
        type,
        scheduledAt: new Date(scheduledAt),
        notes,
        meetingUrl: type === 'VIDEO' ? `https://meet.viraguard.app/room-${Math.random().toString(36).slice(2, 10)}` : null,
      },
      include: {
        doctor: { include: { user: { select: { name: true, phone: true } } } },
        patient: { include: { user: { select: { name: true } } } },
      },
    });

    // Notify doctor via socket
    const io = req.app.get('io');
    io.to(`user:${doctor.userId}`).emit('new_appointment', {
      appointment,
      patientName: req.user.name,
      timestamp: new Date().toISOString(),
    });

    res.status(201).json(appointment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create appointment' });
  }
});

// GET /api/appointments
router.get('/', auth(), async (req, res) => {
  try {
    let where = {};
    if (req.user.role === 'PATIENT') {
      const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user.userId } });
      if (!patient) return res.status(404).json({ error: 'Not found' });
      where = { patientId: patient.id };
    } else if (req.user.role === 'DOCTOR') {
      const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user.userId } });
      if (!doctor) return res.status(404).json({ error: 'Not found' });
      where = { doctorId: doctor.id };
    }

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      include: {
        patient: { include: { user: { select: { name: true, phone: true } } } },
        doctor: { include: { user: { select: { name: true } } } },
      },
    });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// PUT /api/appointments/:id/status
router.put('/:id/status', auth(['DOCTOR', 'ADMIN']), async (req, res) => {
  const { status } = req.body;
  try {
    const appt = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status },
    });
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

// GET /api/appointments/doctors — list available doctors
router.get('/doctors', auth(), async (req, res) => {
  try {
    const doctors = await prisma.doctorProfile.findMany({
      where: { isAvailable: true },
      include: { user: { select: { id: true, name: true, phone: true } } },
    });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch doctors' });
  }
});

// GET /api/appointments/vaccines — vaccine slots
router.get('/vaccines', auth(), async (req, res) => {
  const vaccines = [
    { id: 'v1', name: 'rVSV-ZEBOV (Ervebo)', date: '2025-06-03', time: '09:00', facility: 'Kenyatta National Hospital', slots: 8 },
    { id: 'v2', name: 'Ad26.ZEBOV / MVA-BN-Filo', date: '2025-06-05', time: '14:00', facility: 'Nairobi West Hospital', slots: 3 },
    { id: 'v3', name: 'rVSV-ZEBOV (Ervebo)', date: '2025-06-07', time: '10:30', facility: 'Pumwani Maternity Hospital', slots: 12 },
  ];
  res.json(vaccines);
});

// POST /api/appointments/vaccines/book
router.post('/vaccines/book', auth(['PATIENT']), async (req, res) => {
  const { vaccineName, facility, scheduledAt } = req.body;
  try {
    const booking = await prisma.vaccineAppointment.create({
      data: { userId: req.user.userId, vaccineName, facility, scheduledAt: new Date(scheduledAt) },
    });
    res.status(201).json({ message: 'Vaccine appointment booked', booking });
  } catch (err) {
    res.status(500).json({ error: 'Failed to book vaccine appointment' });
  }
});

module.exports = router;
