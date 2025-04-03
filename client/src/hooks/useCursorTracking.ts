import { useEffect, useState, useCallback, useRef } from 'react';
import { getSocket } from '../services/socket';
import { getOrCreateUserId } from '../utils/userId';

interface RemoteCursor {
  userId: string;
  position: number;
  color: string;
}

export function useCursorTracking(
  documentId: string,
  localCursorPosition: number | null
) {
  const [remoteCursors, setRemoteCursors] = useState<Map<string, RemoteCursor>>(
    new Map()
  );
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const lastSentPositionRef = useRef<number | null>(null);
  const cursorUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Generate color for user
  const getUserColor = useCallback((userId: string): string => {
    const colors = [
      '#FF6B6B', // Red
      '#4ECDC4', // Teal
      '#45B7D1', // Blue
      '#FFA07A', // Light Salmon
      '#98D8C8', // Mint
      '#F7DC6F', // Yellow
      '#BB8FCE', // Purple
      '#85C1E2', // Sky Blue
    ];
    
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    return colors[Math.abs(hash) % colors.length];
  }, []);

  // Send cursor position to server
  const sendCursorPosition = useCallback(
    (position: number) => {
      if (!socketRef.current || position === lastSentPositionRef.current) {
        return;
      }

      socketRef.current.emit('cursor-update', {
        documentId,
        position,
      });

      lastSentPositionRef.current = position;
    },
    [documentId]
  );

  // Set up socket listeners
  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    // Handle cursor updates from other users
    const handleCursorUpdate = (data: {
      userId: string;
      position: number;
      timestamp: number;
    }) => {
      // Don't show our own cursor (check against persistent user ID)
      const currentUserId = getOrCreateUserId();
      if (data.userId === currentUserId) return;

      setRemoteCursors((prev) => {
        const newMap = new Map(prev);
        newMap.set(data.userId, {
          userId: data.userId,
          position: data.position,
          color: getUserColor(data.userId),
        });
        return newMap;
      });

      // Remove cursor after 3 seconds of inactivity
      setTimeout(() => {
        setRemoteCursors((prev) => {
          const newMap = new Map(prev);
          newMap.delete(data.userId);
          return newMap;
        });
      }, 3000);
    };

    socket.on('cursor-update', handleCursorUpdate);

    return () => {
      socket.off('cursor-update', handleCursorUpdate);
    };
  }, [getUserColor]);

  // Send local cursor position updates (throttled)
  useEffect(() => {
    if (localCursorPosition === null) return;

    // Clear existing timeout
    if (cursorUpdateTimeoutRef.current) {
      clearTimeout(cursorUpdateTimeoutRef.current);
    }

    // Throttle cursor updates (send every 100ms max)
    cursorUpdateTimeoutRef.current = setTimeout(() => {
      sendCursorPosition(localCursorPosition);
    }, 100);

    return () => {
      if (cursorUpdateTimeoutRef.current) {
        clearTimeout(cursorUpdateTimeoutRef.current);
      }
    };
  }, [localCursorPosition, sendCursorPosition]);

  return Array.from(remoteCursors.values());
}

