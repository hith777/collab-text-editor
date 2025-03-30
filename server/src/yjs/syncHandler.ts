import * as Y from 'yjs';
import { redisPublisher, redisSubscriber, REDIS_CHANNELS } from '../redis.js';
import { getOrCreateDocument, addToHistory } from './documentStore.js';
import { DocumentUpdate, CursorPosition } from '../types.js';

export function handleYjsSync(socket: any, documentId: string): void {
  const doc = getOrCreateDocument(documentId);

  // Handle sync step 1: Client sends sync step 1, server responds with sync step 2
  socket.on('yjs-sync', (syncStep1: Uint8Array) => {
    try {
      // Apply the update from client
      Y.applyUpdate(doc, syncStep1);

      // Add to history for time travel
      addToHistory(documentId, syncStep1);

      // Create sync step 2 response
      const syncStep2 = Y.encodeStateAsUpdate(doc);

      // Send sync step 2 back to the client
      socket.emit('yjs-sync', syncStep2);

      // Broadcast update to other clients via Redis
      const updateMessage: DocumentUpdate = {
        documentId,
        update: syncStep1,
        timestamp: Date.now(),
      };

      redisPublisher.publish(
        REDIS_CHANNELS.DOCUMENT_UPDATE,
        JSON.stringify(updateMessage)
      );
    } catch (error) {
      console.error('Error handling Yjs sync:', error);
      socket.emit('yjs-error', { message: 'Failed to sync document' });
    }
  });

  // Handle document updates from client
  socket.on('yjs-update', (update: Uint8Array) => {
    try {
      // Apply the update
      Y.applyUpdate(doc, update);

      // Add to history
      addToHistory(documentId, update);

      // Broadcast to other clients via Redis
      const updateMessage: DocumentUpdate = {
        documentId,
        update,
        timestamp: Date.now(),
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

  // Send initial document state to client
  const initialState = Y.encodeStateAsUpdate(doc);
  socket.emit('yjs-sync', initialState);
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
        const { documentId, update } = updateMessage;

        // Broadcast to all clients in the document room
        io.to(`document:${documentId}`).emit('yjs-update', update);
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

