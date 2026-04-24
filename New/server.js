const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, replace with your frontend URL
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(helmet());
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Matchmaking State
const queue = [];
const activeMatches = new Map(); // socketId -> matchedSocketId
const socketData = new Map(); // socketId -> {interests, region, language}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-queue', ({ interests = [], region = 'Global', language = 'Any' }) => {
    console.log(`${socket.id} joined queue with filters:`, { interests, region, language });
    
    // Advanced Matchmaking Logic
    let partnerSocketId = null;
    let partnerIndex = -1;

    // 1. Try to match by interests + language + region (Ideal Match)
    partnerIndex = queue.findIndex(q => {
      const qData = socketData.get(q) || {};
      return (
        qData.language === language &&
        qData.region === region &&
        qData.interests.some(i => interests.includes(i))
      );
    });

    // 2. Fallback: Match by language + region
    if (partnerIndex === -1) {
      partnerIndex = queue.findIndex(q => {
        const qData = socketData.get(q) || {};
        return qData.language === language && qData.region === region;
      });
    }

    // 3. Fallback: Match by language
    if (partnerIndex === -1) {
      partnerIndex = queue.findIndex(q => {
        const qData = socketData.get(q) || {};
        return qData.language === language;
      });
    }

    // 4. Ultimate Fallback: Just take anyone
    if (partnerIndex === -1 && queue.length > 0) {
      partnerIndex = 0;
    }

    if (partnerIndex !== -1) {
      partnerSocketId = queue.splice(partnerIndex, 1)[0];
      
      // Prevent matching with self
      if (partnerSocketId === socket.id) {
        queue.push(socket.id);
        socketData.set(socket.id, { interests, region, language });
        return;
      }

      // Create Match
      activeMatches.set(socket.id, partnerSocketId);
      activeMatches.set(partnerSocketId, socket.id);

      // Notify both users
      io.to(partnerSocketId).emit('match-found', { partnerId: socket.id, initiator: false });
      io.to(socket.id).emit('match-found', { partnerId: partnerSocketId, initiator: true });
      
      console.log(`Matched ${socket.id} with ${partnerSocketId}`);
    } else {
      queue.push(socket.id);
      socketData.set(socket.id, { interests, region, language });
    }
  });

  socket.on('next-user', () => {
    handleDisconnect(socket);
    // Re-add to queue
    socket.emit('re-joining-queue');
    // The client will typically trigger join-queue again after a brief delay
  });

  // WebRTC Signaling
  socket.on('offer', ({ to, offer }) => {
    io.to(to).emit('offer', { from: socket.id, offer });
  });

  socket.on('answer', ({ to, answer }) => {
    io.to(to).emit('answer', { from: socket.id, answer });
  });

  socket.on('ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('ice-candidate', { from: socket.id, candidate });
  });

  // Chat Messages
  socket.on('send-message', ({ to, message }) => {
    io.to(to).emit('receive-message', { from: socket.id, message });
  });

  socket.on('typing', ({ to, isTyping }) => {
    io.to(to).emit('user-typing', { isTyping });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    handleDisconnect(socket);
  });

  function handleDisconnect(s) {
    // Remove from queue if present
    const index = queue.indexOf(s.id);
    if (index > -1) {
      queue.splice(index, 1);
    }

    // Remove from socketData
    socketData.delete(s.id);

    // Notify partner if matched
    const partnerId = activeMatches.get(s.id);
    if (partnerId) {
      io.to(partnerId).emit('partner-disconnected');
      activeMatches.delete(s.id);
      activeMatches.delete(partnerId);
    }
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
