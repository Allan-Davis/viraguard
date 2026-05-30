require('dotenv').config();
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const patientRoutes = require('./routes/patients');
const assessmentRoutes = require('./routes/assessments');
const appointmentRoutes = require('./routes/appointments');
const reportRoutes = require('./routes/reports');
const messageRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');

const app = express();
const httpServer = createServer(app);

const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3001',
];

const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, credentials: true },
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api/', limiter);

app.set('io', io);

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', service: 'ViraGuard API', timestamp: new Date().toISOString() })
);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ─── Socket.io real-time layer ───────────────────────────────────────────────
const connectedUsers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.userId;
    socket.role = decoded.role;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  connectedUsers.set(socket.userId, socket.id);
  console.log(`[WS] ${socket.role} ${socket.userId} connected`);

  // Join personal room
  socket.join(`user:${socket.userId}`);

  // ── Messaging ──
  socket.on('send_message', ({ receiverId, content }) => {
    const msg = {
      senderId: socket.userId,
      receiverId,
      content,
      timestamp: new Date().toISOString(),
    };
    io.to(`user:${receiverId}`).emit('new_message', msg);
  });

  // ── Location ──
  socket.on('location_update', ({ doctorId, latitude, longitude, address }) => {
    io.to(`user:${doctorId}`).emit('patient_location_update', {
      patientId: socket.userId,
      latitude,
      longitude,
      address,
      timestamp: new Date().toISOString(),
    });
  });

  // ── Emergency ──
  socket.on('emergency_alert', (data) => {
    // broadcast to all doctors and admins
    socket.broadcast.emit('emergency_alert', {
      patientId: socket.userId,
      ...data,
      timestamp: new Date().toISOString(),
    });
  });

  // ── Vital submitted (doctor gets notified) ──
  socket.on('vitals_submitted', ({ doctorId, patientName, riskLevel }) => {
    io.to(`user:${doctorId}`).emit('patient_vitals_update', {
      patientId: socket.userId,
      patientName,
      riskLevel,
      timestamp: new Date().toISOString(),
    });
  });

  socket.on('disconnect', () => {
    connectedUsers.delete(socket.userId);
    console.log(`[WS] ${socket.userId} disconnected`);
  });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () =>
  console.log(`\n🧬 ViraGuard API running → http://localhost:${PORT}\n`)
);
