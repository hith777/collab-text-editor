import Redis from 'ioredis';

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const REDIS_ENABLED = process.env.REDIS_ENABLED !== 'false'; // Default to true, but can be disabled

// Create Redis client for pub/sub (optional)
let redisClient: Redis | null = null;
let redisSubscriber: Redis | null = null;
let redisPublisher: Redis | null = null;

if (REDIS_ENABLED) {
  try {
    redisClient = new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: true, // Don't connect immediately
      maxRetriesPerRequest: null, // Don't fail on connection errors
      enableOfflineQueue: true, // Allow queuing commands when disconnected
    });

    redisSubscriber = new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    });

    redisPublisher = new Redis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    });

    // Try to connect asynchronously, but don't block server startup
    // Use setTimeout to defer connection attempts
    setTimeout(() => {
      Promise.all([
        redisClient!.connect().catch((err) => {
          console.warn('[Redis] Client connection failed:', err.message);
        }),
        redisSubscriber!.connect().catch((err) => {
          console.warn('[Redis] Subscriber connection failed:', err.message);
        }),
        redisPublisher!.connect().catch((err) => {
          console.warn('[Redis] Publisher connection failed:', err.message);
        }),
      ]).then(() => {
        console.log('[Redis] All Redis clients connected');
      }).catch(() => {
        console.warn('[Redis] Some Redis clients failed to connect, continuing without Redis');
      });
    }, 100);
  } catch (error) {
    console.warn('[Redis] Failed to initialize Redis clients:', error);
    console.warn('[Redis] Continuing without Redis (multi-server support disabled)');
    redisClient = null;
    redisSubscriber = null;
    redisPublisher = null;
  }
} else {
  console.log('[Redis] Redis disabled via REDIS_ENABLED=false');
}

// Redis channel names
export const REDIS_CHANNELS = {
  DOCUMENT_UPDATE: 'document:update',
  CURSOR_UPDATE: 'cursor:update',
} as const;

// Handle Redis connection events (only if Redis is enabled)
if (redisClient) {
  redisClient.on('connect', () => {
    console.log('[Redis] Client connected');
  });

  redisClient.on('error', (err) => {
    console.error('[Redis] Client error:', err.message);
  });
}

if (redisSubscriber) {
  redisSubscriber.on('connect', () => {
    console.log('[Redis] Subscriber connected');
  });

  redisSubscriber.on('error', (err) => {
    console.error('[Redis] Subscriber error:', err.message);
  });
}

if (redisPublisher) {
  redisPublisher.on('connect', () => {
    console.log('[Redis] Publisher connected');
  });

  redisPublisher.on('error', (err) => {
    console.error('[Redis] Publisher error:', err.message);
  });
}

// Export with null checks
export { redisClient, redisSubscriber, redisPublisher };

