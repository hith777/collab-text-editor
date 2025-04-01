import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { handleYjsSync, setupRedisSubscriber } from './yjs/syncHandler.js';
import { redisPublisher, REDIS_CHANNELS } from './redis.js';
import { CursorPosition } from './types.js';
import { getHistory } from './yjs/documentStore.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Set up Redis subscriber for broadcasting updates
setupRedisSubscriber(io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Handle document room joining
  socket.on('join-document', (documentId: string) => {
    socket.join(`document:${documentId}`);
    console.log(`Client ${socket.id} joined document: ${documentId}`);
    
    // Notify other users in the document
    socket.to(`document:${documentId}`).emit('user-joined', socket.id);
    
    // Set up Yjs sync for this document
    handleYjsSync(socket, documentId);
  });

  // Handle cursor position updates
  socket.on('cursor-update', (data: { documentId: string; position: number }) => {
    const cursorPosition: CursorPosition = {
      userId: socket.id,
      documentId: data.documentId,
      position: data.position,
      timestamp: Date.now(),
    };

    // Broadcast cursor update to other clients in the same document room
    socket.to(`document:${data.documentId}`).emit('cursor-update', {
      userId: socket.id,
      position: data.position,
      timestamp: cursorPosition.timestamp,
    });

    // Also publish to Redis for multi-server support
    redisPublisher.publish(
      REDIS_CHANNELS.CURSOR_UPDATE,
      JSON.stringify(cursorPosition)
    );
  });

  // Handle time travel history requests
  socket.on('get-history', (documentId: string) => {
    const history = getHistory(documentId);
    // Convert Uint8Array to base64 for JSON serialization
    const serializedHistory = history.map((update) => ({
      documentId: update.documentId,
      update: Array.from(update.update),
      timestamp: update.timestamp,
    }));
    socket.emit('history-data', { documentId, history: serializedHistory });
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    // Notify all rooms this user was in
    const rooms = Array.from(socket.rooms);
    rooms.forEach((room) => {
      if (room.startsWith('document:')) {
        socket.to(room).emit('user-left', socket.id);
      }
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

