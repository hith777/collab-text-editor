import * as Y from 'yjs';
import { redisPublisher, redisSubscriber, REDIS_CHANNELS } from '../redis.js';
import { getOrCreateDocument, addToHistory } from './documentStore.js';
import { DocumentUpdate, CursorPosition } from '../types.js';

export function handleYjsSync(socket: any, documentId: string): void {
  const doc = getOrCreateDocument(documentId);

  // Send initial document state to client when they join
  const initialState = Y.encodeStateAsUpdate(doc);
  socket.emit('yjs-sync', initialState);

  // Handle document updates from client
  socket.on('yjs-update', (update: Uint8Array) => {
    try {
      // Apply the update
      Y.applyUpdate(doc, update);

      // Add to history
      addToHistory(documentId, update);

      // Broadcast to other clients via Redis (not back to sender)
      const updateMessage: DocumentUpdate = {
        documentId,
        update: Array.from(update), // Convert to array for JSON
        timestamp: Date.now(),
        senderId: socket.id, // Track sender to prevent echo
      };

      redisPublisher.publish(
        REDIS_CHANNELS.DOCUMENT_UPDATE,
        JSON.stringify(updateMessage)
      );
    } catch (error) {
      console.error('Error handling Yjs update:', error);
      socket.emit('yjs-error', { message: 'Failed to apply update' });
    }
  });
}

// Subscribe to Redis updates and broadcast to connected clients
export function setupRedisSubscriber(io: any): void {
  redisSubscriber.subscribe(
    [REDIS_CHANNELS.DOCUMENT_UPDATE, REDIS_CHANNELS.CURSOR_UPDATE],
    (err) => {
      if (err) {
        console.error('Error subscribing to Redis channels:', err);
      } else {
        console.log(`Subscribed to ${REDIS_CHANNELS.DOCUMENT_UPDATE} and ${REDIS_CHANNELS.CURSOR_UPDATE}`);
      }
    }
  );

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
}

