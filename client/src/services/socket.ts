import { io, Socket } from 'socket.io-client';
import { getOrCreateUserId } from '../utils/userId';

// Use the proxy URL when in development (Vite proxies /socket.io to the server)
// In production, use the full server URL
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || (import.meta.env.DEV ? '' : 'http://localhost:3000');

// Create a unique socket instance per browser tab/window
// This ensures each tab has its own connection
let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const url = SOCKET_URL || window.location.origin;
    const persistentUserId = getOrCreateUserId();
    console.log('[Socket] Creating new connection to', url);
    console.log('[Socket] Persistent user ID:', persistentUserId);
    
    socket = io(url, {
      transports: ['websocket', 'polling'], // Allow fallback to polling
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity, // Keep trying to reconnect
      timeout: 20000, // 20 second timeout
      autoConnect: true, // Automatically connect
      path: '/socket.io', // Socket.io path
      // Send persistent user ID as auth data (use both keys for compatibility)
      auth: {
        userId: persistentUserId, // Server expects 'userId'
        persistentUserId, // Also send as persistentUserId
      },
    });

    socket.on('connect', () => {
      console.log('[Socket] ✅ Connected to server:', socket?.id);
      console.log('[Socket] Connection URL:', url);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] ❌ Disconnected from server:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket] ❌ Connection error:', error.message || error);
      console.error('[Socket] Attempted URL:', url);
      console.error('[Socket] Make sure the server is running');
      console.error('[Socket] In development, server should be at http://localhost:3000');
    });

    socket.on('yjs-update', () => {
      console.log('[Socket] 📥 Received yjs-update');
    });

    socket.on('yjs-sync', () => {
      console.log('[Socket] 🔄 Received yjs-sync');
    });

    socket.on('selection-update', (data) => {
      console.log('[Socket] 📥 Received selection-update event at socket level:', data);
      console.log('[Socket] Event details:', {
        userId: data.userId,
        start: data.start,
        end: data.end,
        timestamp: data.timestamp,
      });
    });
  }

  // Don't manually trigger connection - let autoConnect handle it
  // This prevents multiple connection attempts
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

