const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/messages/conversations
router.get('/conversations', auth(), async (req, res) => {
  try {
    const userId = req.user.userId;
    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { id: true, name: true, role: true } },
        receiver: { select: { id: true, name: true, role: true } },
      },
    });

    // Group by conversation partner
    const convMap = new Map();
    for (const msg of messages) {
      const partnerId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const partner = msg.senderId === userId ? msg.receiver : msg.sender;
      if (!convMap.has(partnerId)) {
        convMap.set(partnerId, { partner, lastMessage: msg, unreadCount: 0 });
      }
      if (!msg.read && msg.receiverId === userId) {
        convMap.get(partnerId).unreadCount++;
      }
    }

    res.json(Array.from(convMap.values()));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// GET /api/messages/:withUserId
router.get('/:withUserId', auth(), async (req, res) => {
  try {
    const userId = req.user.userId;
    const { withUserId } = req.params;

    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: withUserId },
          { senderId: withUserId, receiverId: userId },
        ],
      },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, name: true } },
      },
    });

    // Mark as read
    await prisma.message.updateMany({
      where: { senderId: withUserId, receiverId: userId, read: false },
      data: { read: true },
    });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST /api/messages
router.post('/', auth(), async (req, res) => {
  const { receiverId, content } = req.body;
  if (!receiverId || !content?.trim()) {
    return res.status(400).json({ error: 'receiverId and content are required' });
  }
  try {
    const message = await prisma.message.create({
      data: { senderId: req.user.userId, receiverId, content: content.trim() },
      include: { sender: { select: { id: true, name: true } } },
    });

    // Real-time delivery
    const io = req.app.get('io');
    io.to(`user:${receiverId}`).emit('new_message', message);

    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

module.exports = router;
