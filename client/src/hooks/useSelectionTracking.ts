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
      if (!socketRef.current) {
        console.log('[Selection] Cannot send - socket not available');
        return;
      }
      
      // Don't send cursor positions (start === end), only actual selections
      if (selection.start === selection.end) {
        console.log('[Selection] Skipping cursor position (start === end)');
        return;
      }
      
      // Only send if selection actually changed
      const lastSelection = lastSentSelectionRef.current;
      if (
        lastSelection &&
        lastSelection.start === selection.start &&
        lastSelection.end === selection.end
      ) {
        console.log('[Selection] Skipping - selection unchanged');
        return;
      }

      console.log('[Selection] 📤 Sending selection:', {
        start: selection.start,
        end: selection.end,
        length: selection.end - selection.start,
      });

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
    console.log('[Selection] 🔄 useEffect running for documentId:', documentId);
    const socket = getSocket();
    socketRef.current = socket;
    
    console.log('[Selection] Setting up listener, socket connected:', socket.connected);
    console.log('[Selection] Socket ID:', socket.id);
    console.log('[Selection] Document ID:', documentId);
    
    // Handle selection updates from other users
    const handleSelectionUpdate = (data: {
      userId: string;
      start: number;
      end: number;
      timestamp: number;
    }) => {
      console.log('[Selection] 📥 Received selection update in hook:', data);
      console.log('[Selection] Full event data:', JSON.stringify(data));
      
      // Don't show our own selection
      const currentUserId = getOrCreateUserId();
      console.log('[Selection] Comparing user IDs:', {
        received: data.userId,
        current: currentUserId,
        match: data.userId === currentUserId,
      });
      if (data.userId === currentUserId) {
        console.log('[Selection] Ignoring own selection');
        return;
      }

      // Only show selections (not just cursor positions)
      if (data.start === data.end) {
        console.log('[Selection] Ignoring cursor position (start === end)');
        return;
      }

      // Handle deselection (start === -1 means clear)
      if (data.start === -1 || data.end === -1) {
        console.log('[Selection] Clearing selection for user:', data.userId);
        setRemoteSelections((prev) => {
          const newMap = new Map(prev);
          newMap.delete(data.userId);
          return newMap;
        });
        return;
      }

      console.log('[Selection] ✅ Adding remote selection:', {
        userId: data.userId,
        start: data.start,
        end: data.end,
        length: data.end - data.start,
      });

      setRemoteSelections((prev) => {
        const newMap = new Map(prev);
        newMap.set(data.userId, {
          userId: data.userId,
          start: data.start,
          end: data.end,
          color: getUserColor(data.userId),
        });
        console.log('[Selection] Current remote selections:', Array.from(newMap.keys()));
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
    
    // Wait for socket to be connected before setting up listener
    const setupListener = () => {
      if (!socket.connected) {
        console.log('[Selection] Socket not connected, waiting...');
        socket.once('connect', setupListener);
        return;
      }
      
      console.log('[Selection] Socket is connected, setting up listener');
      
      // Check if listener is already registered
      const hasListener = socket.hasListeners('selection-update');
      console.log('[Selection] Has existing listeners:', hasListener);
      
      socket.on('selection-update', handleSelectionUpdate);
      
      // Verify listener was added
      const hasListenerAfter = socket.hasListeners('selection-update');
      console.log('[Selection] ✅ Listener set up for selection-update events. Has listeners:', hasListenerAfter);
      console.log('[Selection] Listener count:', socket.listeners('selection-update').length);
    };
    
    setupListener();

    return () => {
      console.log('[Selection] Cleaning up listener');
      socket.off('selection-update', handleSelectionUpdate);
      socket.off('connect', setupListener);
    };
  }, [documentId]);

  // Send local selection updates (throttled)
  useEffect(() => {
    if (!localSelection) {
      // Clear selection if user deselects
      if (lastSentSelectionRef.current) {
        const socket = getSocket();
        console.log('[Selection] Clearing selection (user deselected)');
        socket.emit('selection-update', {
          documentId,
          start: -1,
          end: -1,
        });
        lastSentSelectionRef.current = null;
      }
      return;
    }

    // Don't send cursor positions (start === end)
    if (localSelection.start === localSelection.end) {
      console.log('[Selection] Not sending cursor position (start === end)');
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

