import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { handleYjsSync, setupRedisSubscriber, setIoInstance } from './yjs/syncHandler.js';
import { redisPublisher, REDIS_CHANNELS } from './redis.js';
import { CursorPosition } from './types.js';
import { getHistory } from './yjs/documentStore.js';
import {
  addUserSession,
  removeUserSession,
  getUserSessions,
  removeAllUserSessions,
} from './yjs/userSessions.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Allow binary data (Uint8Array) to be sent
  allowEIO3: true,
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Set up Redis subscriber for broadcasting updates (for multi-server support)
// For single server, direct Socket.io broadcasting is used
setIoInstance(io);
setupRedisSubscriber(io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`[Server] ✅ Client connected: ${socket.id}`);
  console.log(`[Server] Total connected clients: ${io.sockets.sockets.size}`);

  // Handle document room joining
  socket.on('join-document', (documentId: string) => {
    socket.join(`document:${documentId}`);
    console.log(`[Server] Client ${socket.id} joined document: ${documentId}`);
    
    // Add user session
    addUserSession(documentId, socket.id);
    
    // Send current user list to the new user
    const currentUsers = getUserSessions(documentId);
    socket.emit('users-updated', { documentId, users: currentUsers });
    
    // Notify other users in the document
    socket.to(`document:${documentId}`).emit('user-joined', {
      userId: socket.id,
      documentId,
    });
    
    // Broadcast updated user list to all users in the document
    socket.to(`document:${documentId}`).emit('users-updated', {
      documentId,
      users: currentUsers,
    });
    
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

    // Also publish to Redis for multi-server support (if available)
    if (redisPublisher) {
      redisPublisher.publish(
        REDIS_CHANNELS.CURSOR_UPDATE,
        JSON.stringify(cursorPosition)
      ).catch((err) => {
        console.warn('[Redis] Failed to publish cursor update:', err.message);
      });
    }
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
    console.log(`[Server] Client disconnected: ${socket.id}`);
    
    // Remove user from all sessions
    const affectedDocuments = removeAllUserSessions(socket.id);
    
    // Notify all rooms this user was in
    affectedDocuments.forEach((documentId) => {
      const room = `document:${documentId}`;
      socket.to(room).emit('user-left', {
        userId: socket.id,
        documentId,
      });
      
      // Broadcast updated user list
      const remainingUsers = getUserSessions(documentId);
      socket.to(room).emit('users-updated', {
        documentId,
        users: remainingUsers,
      });
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`[Server] Server running on http://localhost:${PORT}`);
  console.log(`[Server] Socket.io ready for connections`);
  console.log(`[Server] Health check available at http://localhost:${PORT}/health`);
});

