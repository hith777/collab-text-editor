import { useEffect, useState, useCallback, useRef } from 'react';
import { getSocket } from '../services/socket';
import { getOrCreateUserId } from '../utils/userId';

interface RemoteSelection {
  userId: string;
  start: number;
  end: number;
  color: string;
}

export function useSelectionTracking(
  documentId: string,
  localSelection: { start: number; end: number } | null
) {
  const [remoteSelections, setRemoteSelections] = useState<Map<string, RemoteSelection>>(
    new Map()
  );
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const lastSentSelectionRef = useRef<{ start: number; end: number } | null>(null);
  const selectionUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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

  // Send selection to server
  const sendSelection = useCallback(
    (selection: { start: number; end: number }) => {
      if (!socketRef.current) return;
      
      // Only send if selection actually changed
      const lastSelection = lastSentSelectionRef.current;
      if (
        lastSelection &&
        lastSelection.start === selection.start &&
        lastSelection.end === selection.end
      ) {
        return;
      }

      socketRef.current.emit('selection-update', {
        documentId,
        start: selection.start,
        end: selection.end,
      });

      lastSentSelectionRef.current = { ...selection };
    },
    [documentId]
  );

  // Set up socket listeners
  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    // Handle selection updates from other users
    const handleSelectionUpdate = (data: {
      userId: string;
      start: number;
      end: number;
      timestamp: number;
    }) => {
      // Don't show our own selection
      const currentUserId = getOrCreateUserId();
      if (data.userId === currentUserId) return;

      // Only show selections (not just cursor positions)
      if (data.start === data.end) return;

      setRemoteSelections((prev) => {
        const newMap = new Map(prev);
        newMap.set(data.userId, {
          userId: data.userId,
          start: data.start,
          end: data.end,
          color: getUserColor(data.userId),
        });
        return newMap;
      });

      // Remove selection after 5 seconds of inactivity
      setTimeout(() => {
        setRemoteSelections((prev) => {
          const newMap = new Map(prev);
          newMap.delete(data.userId);
          return newMap;
        });
      }, 5000);
    };

    socket.on('selection-update', handleSelectionUpdate);

    return () => {
      socket.off('selection-update', handleSelectionUpdate);
    };
  }, [getUserColor]);

  // Send local selection updates (throttled)
  useEffect(() => {
    if (!localSelection) {
      // Clear selection if user deselects
      if (lastSentSelectionRef.current) {
        const socket = getSocket();
        socket.emit('selection-update', {
          documentId,
          start: -1,
          end: -1,
        });
        lastSentSelectionRef.current = null;
      }
      return;
    }

    // Clear existing timeout
    if (selectionUpdateTimeoutRef.current) {
      clearTimeout(selectionUpdateTimeoutRef.current);
    }

    // Throttle selection updates (send every 150ms max)
    selectionUpdateTimeoutRef.current = setTimeout(() => {
      sendSelection(localSelection);
    }, 150);

    return () => {
      if (selectionUpdateTimeoutRef.current) {
        clearTimeout(selectionUpdateTimeoutRef.current);
      }
    };
  }, [localSelection, sendSelection, documentId]);

  return Array.from(remoteSelections.values());
}

