import * as Y from 'yjs';
import { redisPublisher, redisSubscriber, REDIS_CHANNELS } from '../redis.js';
import { getOrCreateDocument, addToHistory, getHistory } from './documentStore.js';
import { DocumentUpdate, CursorPosition } from '../types.js';

// Store io instance for broadcasting
let ioInstance: any = null;

export function setIoInstance(io: any): void {
  ioInstance = io;
}

export function handleYjsSync(socket: any, documentId: string): void {
  const doc = getOrCreateDocument(documentId);

  // Send initial document state to client when they join
  const initialState = Y.encodeStateAsUpdate(doc);
  console.log(`[Server] Sending initial sync to ${socket.id} for document ${documentId}, length: ${initialState.length}`);
  
  // Convert Uint8Array to Buffer for Socket.io (handles binary data better)
  // Socket.io will automatically convert Buffer to ArrayBuffer in the browser
  const syncData = Buffer.from(initialState);
  console.log(`[Server] Sync data type: ${syncData.constructor.name}, length: ${syncData.length}`);
  console.log(`[Server] First few bytes:`, Array.from(syncData.slice(0, 10)));
  
  // Send as binary data - Socket.io will handle conversion
  socket.emit('yjs-sync', syncData);

  // Handle document updates from client
  socket.on('yjs-update', (update: Uint8Array | Buffer | number[]) => {
    try {
      // Convert to Uint8Array if needed
      let updateArray: Uint8Array;
      if (update instanceof Uint8Array) {
        updateArray = update;
      } else if (Buffer.isBuffer(update)) {
        updateArray = new Uint8Array(update);
      } else if (Array.isArray(update)) {
        updateArray = new Uint8Array(update);
      } else {
        console.error(`[Server] ❌ Invalid update type from ${socket.id}:`, typeof update);
        return;
      }
      
      console.log(`[Server] 📥 Received yjs-update from ${socket.id}, length: ${updateArray.length}`);
      
      // Get current document state before update
      const beforeText = doc.getText('content').toString();
      
      // Apply the update
      Y.applyUpdate(doc, updateArray);
      
      // Get document state after update
      const afterText = doc.getText('content').toString();
      console.log(`[Server] ✅ Applied update:`, {
        beforeLength: beforeText.length,
        afterLength: afterText.length,
        beforePreview: beforeText.slice(0, 50),
        afterPreview: afterText.slice(0, 50),
      });

      // Add to history
      addToHistory(documentId, updateArray);
      const historyCount = getHistory(documentId).length;
      console.log(`[Server] 💾 Saved to history. Total history entries: ${historyCount}`);

      const room = `document:${documentId}`;
      const roomSize = ioInstance?.sockets.adapter.rooms.get(room)?.size || socket.adapter.rooms.get(room)?.size || 0;
      console.log(`[Server] 📤 Broadcasting to room ${room}, ${roomSize} clients`);

      // Convert to Buffer for better Socket.io binary handling
      const updateBuffer = Buffer.from(updateArray);
      
      // Broadcast directly to other clients in the same room (not back to sender)
      if (ioInstance) {
        const clientsInRoom = Array.from(ioInstance.sockets.adapter.rooms.get(room) || []);
        const otherClients = clientsInRoom.filter(id => id !== socket.id);
        console.log(`[Server] Broadcasting to ${otherClients.length} other clients:`, otherClients);
        ioInstance.to(room).except(socket.id).emit('yjs-update', updateBuffer);
        console.log(`[Server] ✅ Broadcasted update to other clients in ${room}`);
      } else {
        socket.to(room).emit('yjs-update', updateBuffer);
        console.log(`[Server] ✅ Broadcasted update via socket.to to ${room}`);
      }

      // Also publish to Redis for multi-server support (if available)
      if (redisPublisher) {
        const updateMessage: DocumentUpdate = {
          documentId,
          update: Array.from(updateArray), // Convert to array for JSON
          timestamp: Date.now(),
          senderId: socket.id, // Track sender to prevent echo
        };

        redisPublisher.publish(
          REDIS_CHANNELS.DOCUMENT_UPDATE,
          JSON.stringify(updateMessage)
        ).catch((err) => {
          console.warn('[Redis] Failed to publish update:', err.message);
        });
      }
    } catch (error) {
      console.error('[Server] Error handling Yjs update:', error);
      socket.emit('yjs-error', { message: 'Failed to apply update' });
    }
  });
}

// Subscribe to Redis updates and broadcast to connected clients
export function setupRedisSubscriber(io: any): void {
  if (!redisSubscriber) {
    console.log('[Redis] Redis not available, skipping subscriber setup (using direct Socket.io broadcasting)');
    return;
  }

  // Set up message handler first (can be set up before connection)
  redisSubscriber.on('message', (channel, message) => {
    if (channel === REDIS_CHANNELS.DOCUMENT_UPDATE) {
      try {
        const updateMessage: DocumentUpdate = JSON.parse(message);
        const { documentId, update, senderId } = updateMessage;

        // Convert array back to Uint8Array
        const updateBuffer = new Uint8Array(update as number[]);

        // Broadcast to all clients in the document room except the sender
        const room = `document:${documentId}`;
        if (senderId) {
          // Get all sockets in the room and exclude sender
          const socketsInRoom = io.sockets.adapter.rooms.get(room);
          if (socketsInRoom) {
            socketsInRoom.forEach((socketId) => {
              if (socketId !== senderId) {
                io.to(socketId).emit('yjs-update', updateBuffer);
              }
            });
          }
        } else {
          // Fallback: broadcast to all in room
          io.to(room).emit('yjs-update', updateBuffer);
        }
      } catch (error) {
        console.error('Error processing Redis message:', error);
      }
    } else if (channel === REDIS_CHANNELS.CURSOR_UPDATE) {
      try {
        const cursorPosition: CursorPosition = JSON.parse(message);
        const { documentId, userId, position, timestamp } = cursorPosition;

        // Broadcast to all clients in the document room (except the sender)
        io.to(`document:${documentId}`).emit('cursor-update', {
          userId,
          position,
          timestamp,
        });
      } catch (error) {
        console.error('Error processing cursor update:', error);
      }
    }
  });

  // Wait for Redis to connect before subscribing
  const setupSubscription = () => {
    if (!redisSubscriber) return;
    
    try {
      redisSubscriber.subscribe(
        [REDIS_CHANNELS.DOCUMENT_UPDATE, REDIS_CHANNELS.CURSOR_UPDATE],
        (err) => {
          if (err) {
            console.error('[Redis] Error subscribing to Redis channels:', err);
            console.log('[Redis] Continuing without Redis pub/sub (using direct Socket.io broadcasting)');
          } else {
            console.log(`[Redis] Subscribed to ${REDIS_CHANNELS.DOCUMENT_UPDATE} and ${REDIS_CHANNELS.CURSOR_UPDATE}`);
          }
        }
      );
    } catch (error) {
      console.error('[Redis] Error setting up subscription:', error);
      console.log('[Redis] Continuing without Redis pub/sub (using direct Socket.io broadcasting)');
    }
  };

  // If already connected, subscribe immediately
  if (redisSubscriber.status === 'ready') {
    setupSubscription();
  } else {
    // Wait for connection
    redisSubscriber.once('ready', () => {
      setupSubscription();
    });
    
    // Also try to connect if not already connecting
    if (redisSubscriber.status === 'wait' || redisSubscriber.status === 'end') {
      redisSubscriber.connect().catch(() => {
        console.warn('[Redis] Failed to connect subscriber, continuing without Redis');
      });
    }
  }
}

