import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { getSocket } from '../services/socket';

interface UseYjsOptions {
  documentId?: string;
  onUpdate?: (text: string) => void;
}

export function useYjs({ documentId = 'default', onUpdate }: UseYjsOptions = {}) {
  const [text, setText] = useState('');
  const docRef = useRef<Y.Doc | null>(null);
  const yTextRef = useRef<Y.Text | null>(null);
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);
  const serverOriginRef = useRef<object>({});
  const undoManagerRef = useRef<Y.UndoManager | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // Initialize Yjs document and Socket.io connection
  useEffect(() => {
    const doc = new Y.Doc();
    const yText = doc.getText('content');
    const socket = getSocket();
    const serverOrigin = {};
    let isInitialized = false;
    
    docRef.current = doc;
    yTextRef.current = yText;
    socketRef.current = socket;
    serverOriginRef.current = serverOrigin;

    // Set up undo manager for the Y.Text
    // Only track changes from local origin (not server updates)
    const undoManager = new Y.UndoManager(yText, {
      trackedOrigins: new Set([null, undefined]), // Only track local changes (null/undefined origin)
    });
    undoManagerRef.current = undoManager;
    
    // Track undo/redo state
    const updateUndoRedoState = () => {
      setCanUndo(undoManager.undoStack.length > 0);
      setCanRedo(undoManager.redoStack.length > 0);
    };
    
    // Listen for undo/redo stack changes
    undoManager.on('stack-item-added', updateUndoRedoState);
    undoManager.on('stack-item-popped', updateUndoRedoState);
    undoManager.on('stack-cleared', updateUndoRedoState);
    
    // Initial state
    updateUndoRedoState();

    // Set initial text value
    setText(yText.toString());

    // Listen for text changes from Yjs
    const updateHandler = () => {
      const newText = yText.toString();
      console.log('[Yjs] 📥 Yjs text changed:', {
        length: newText.length,
        preview: newText.slice(0, 50) + (newText.length > 50 ? '...' : ''),
      });
      // Only update if text actually changed to avoid infinite loops
      setText((prevText) => {
        if (prevText !== newText) {
          console.log('[Yjs] ✅ Updating React state with new text');
          return newText;
        }
        console.log('[Yjs] ⏭️ Skipping state update (no change)');
        return prevText;
      });
      onUpdate?.(newText);
    };

    yText.observe(updateHandler);

    // Handle Yjs updates from server
    const handleYjsUpdate = (update: Uint8Array | ArrayBuffer | number[] | undefined) => {
      if (!update) {
        console.error('[Yjs] ❌ Received undefined update from server');
        return;
      }
      
      // Convert to Uint8Array if needed (Socket.io sends ArrayBuffer in browser)
      let updateArray: Uint8Array;
      if (update instanceof Uint8Array) {
        updateArray = update;
      } else if (update instanceof ArrayBuffer) {
        updateArray = new Uint8Array(update);
      } else if (Array.isArray(update)) {
        updateArray = new Uint8Array(update);
      } else {
        console.error('[Yjs] ❌ Invalid update data type:', typeof update, update);
        return;
      }
      
      console.log('[Yjs] 📥 Received update from server, length:', updateArray.length);
      try {
        // Apply update with server origin to prevent echo
        Y.applyUpdate(doc, updateArray, serverOrigin);
        console.log('[Yjs] ✅ Applied update, new text length:', yText.toString().length);
      } catch (error) {
        console.error('[Yjs] ❌ Error applying update:', error);
      }
    };

    // Handle Yjs sync responses from server (initial state)
    const handleYjsSync = (syncStep2: any) => {
      console.log('[Yjs] 🔄 Received yjs-sync event');
      console.log('[Yjs] Data type:', typeof syncStep2, syncStep2?.constructor?.name);
      console.log('[Yjs] Data value:', syncStep2);
      
      if (!syncStep2) {
        console.error('[Yjs] ❌ Received undefined sync data from server');
        return;
      }
      
      // Convert to Uint8Array if needed (Socket.io sends ArrayBuffer in browser)
      let update: Uint8Array;
      try {
        if (syncStep2 instanceof Uint8Array) {
          update = syncStep2;
        } else if (syncStep2 instanceof ArrayBuffer) {
          update = new Uint8Array(syncStep2);
        } else if (Array.isArray(syncStep2)) {
          update = new Uint8Array(syncStep2);
        } else if (syncStep2?.data) {
          // Handle if Socket.io wrapped it
          const data = syncStep2.data;
          if (data instanceof ArrayBuffer) {
            update = new Uint8Array(data);
          } else if (Array.isArray(data)) {
            update = new Uint8Array(data);
          } else {
            throw new Error(`Invalid wrapped data type: ${typeof data}`);
          }
        } else {
          // Try to convert any array-like object
          update = new Uint8Array(syncStep2);
        }
        console.log('[Yjs] ✅ Converted to Uint8Array, length:', update.length);
      } catch (error) {
        console.error('[Yjs] ❌ Error converting sync data:', error);
        console.error('[Yjs] Data details:', {
          type: typeof syncStep2,
          constructor: syncStep2?.constructor?.name,
          isArray: Array.isArray(syncStep2),
          value: syncStep2,
        });
        return;
      }
      
      if (!isInitialized) {
        console.log('[Yjs] ✅ Applying initial sync from server');
        try {
          // First sync: apply server's document state
          Y.applyUpdate(doc, update, serverOrigin);
          isInitialized = true;
          const currentText = yText.toString();
          console.log('[Yjs] ✅ Initialized successfully!');
          console.log('[Yjs] Current text length:', currentText.length);
          console.log('[Yjs] Current text preview:', currentText.slice(0, 100));
        } catch (error) {
          console.error('[Yjs] ❌ Error applying initial sync:', error);
        }
      } else {
        console.log('[Yjs] ⚠️ Received sync but already initialized, ignoring');
      }
    };

    // Send local updates to server
    const handleYjsUpdateEvent = (update: Uint8Array, origin: any) => {
      // Don't send updates that came from the server
      if (origin === serverOrigin) {
        console.log('[Yjs] Ignoring update from server (echo prevention)');
        return;
      }
      
      // Only send updates after initialization
      if (!isInitialized) {
        console.log('[Yjs] Ignoring update - not initialized yet');
        return;
      }
      
      console.log('[Yjs] Sending update to server, length:', update.length);
      // Send update to server
      socket.emit('yjs-update', update);
    };

    // Listen for document updates from Yjs
    doc.on('update', handleYjsUpdateEvent);

    // Set up socket listeners first
    socket.on('yjs-update', handleYjsUpdate);
    socket.on('yjs-sync', handleYjsSync);

    // Wait for socket to be connected before joining document
    const joinDocument = () => {
      if (socket.connected) {
        console.log('[Yjs] Joining document:', documentId);
        socket.emit('join-document', documentId);
      } else {
        console.log('[Yjs] Waiting for socket connection before joining document...');
        socket.once('connect', () => {
          console.log('[Yjs] Socket connected, now joining document:', documentId);
          socket.emit('join-document', documentId);
        });
      }
    };

    // Try to join immediately or wait for connection
    joinDocument();

    return () => {
      yText.unobserve(updateHandler);
      socket.off('yjs-update', handleYjsUpdate);
      socket.off('yjs-sync', handleYjsSync);
      doc.off('update', handleYjsUpdateEvent);
      undoManager.off('stack-item-added', updateUndoRedoState);
      undoManager.off('stack-item-popped', updateUndoRedoState);
      undoManager.off('stack-cleared', updateUndoRedoState);
      doc.destroy();
    };
  }, [documentId, onUpdate]);

  // Update Yjs document when text changes externally
  // This is called when the user types in the editor
  const updateText = useCallback((newText: string) => {
    if (!yTextRef.current || !docRef.current) return;

    const currentText = yTextRef.current.toString();
    if (currentText === newText) return;

    // Calculate the difference between current and new text
    // Find the first differing character
    let startIndex = 0;
    while (
      startIndex < currentText.length &&
      startIndex < newText.length &&
      currentText[startIndex] === newText[startIndex]
    ) {
      startIndex++;
    }

    // Find the end of the difference
    let currentEnd = currentText.length;
    let newEnd = newText.length;
    while (
      currentEnd > startIndex &&
      newEnd > startIndex &&
      currentText[currentEnd - 1] === newText[newEnd - 1]
    ) {
      currentEnd--;
      newEnd--;
    }

    // Apply the changes
    const doc = docRef.current;
    doc.transact(() => {
      if (currentEnd > startIndex) {
        yTextRef.current!.delete(startIndex, currentEnd - startIndex);
      }
      if (newEnd > startIndex) {
        yTextRef.current!.insert(startIndex, newText.slice(startIndex, newEnd));
      }
    });
  }, []);

  // Handle input events directly for better Yjs integration
  const handleInput = useCallback((e: React.FormEvent<HTMLTextAreaElement>) => {
    if (!yTextRef.current || !docRef.current) {
      console.warn('[Yjs] handleInput called but Yjs not initialized');
      return;
    }
    
    const textarea = e.currentTarget;
    const newValue = textarea.value;
    const oldValue = yTextRef.current.toString();
    
    console.log('[Yjs] 🔤 handleInput called:', {
      oldLength: oldValue.length,
      newLength: newValue.length,
      oldText: oldValue.slice(0, 50) + (oldValue.length > 50 ? '...' : ''),
      newText: newValue.slice(0, 50) + (newValue.length > 50 ? '...' : ''),
    });
    
    if (oldValue === newValue) {
      console.log('[Yjs] No change detected, skipping');
      return;
    }

    // Get selection info
    const selectionStart = textarea.selectionStart;
    const selectionEnd = textarea.selectionEnd;
    
    // Calculate what changed
    let prefixLength = 0;
    while (
      prefixLength < oldValue.length &&
      prefixLength < newValue.length &&
      oldValue[prefixLength] === newValue[prefixLength]
    ) {
      prefixLength++;
    }

    let suffixLength = 0;
    while (
      prefixLength + suffixLength < oldValue.length &&
      prefixLength + suffixLength < newValue.length &&
      oldValue[oldValue.length - 1 - suffixLength] === newValue[newValue.length - 1 - suffixLength]
    ) {
      suffixLength++;
    }

    const deleteStart = prefixLength;
    const deleteLength = oldValue.length - prefixLength - suffixLength;
    const insertText = newValue.slice(prefixLength, newValue.length - suffixLength);

    console.log('[Yjs] Applying Yjs transaction:', {
      deleteStart,
      deleteLength,
      insertText: insertText.slice(0, 20) + (insertText.length > 20 ? '...' : ''),
      insertLength: insertText.length,
    });

    // Apply changes to Yjs
    const doc = docRef.current;
    doc.transact(() => {
      if (deleteLength > 0) {
        console.log('[Yjs] Deleting', deleteLength, 'chars at position', deleteStart);
        yTextRef.current!.delete(deleteStart, deleteLength);
      }
      if (insertText.length > 0) {
        console.log('[Yjs] Inserting', insertText.length, 'chars at position', deleteStart);
        yTextRef.current!.insert(deleteStart, insertText);
      }
    });
    
    console.log('[Yjs] ✅ Transaction complete, new Yjs text:', yTextRef.current.toString().slice(0, 50));
  }, []);

  // Insert text at position
  const insert = useCallback((index: number, text: string) => {
    if (yTextRef.current) {
      yTextRef.current.insert(index, text);
    }
  }, []);

  // Delete text at position
  const deleteText = useCallback((index: number, length: number) => {
    if (yTextRef.current) {
      yTextRef.current.delete(index, length);
    }
  }, []);

  // Get document update
  const getUpdate = useCallback((): Uint8Array | null => {
    if (!docRef.current) return null;
    return Y.encodeStateAsUpdate(docRef.current);
  }, []);

  // Apply update to document
  const applyUpdate = useCallback((update: Uint8Array) => {
    if (docRef.current) {
      Y.applyUpdate(docRef.current, update);
    }
  }, []);

    // Undo function
    const undo = useCallback(() => {
      if (undoManagerRef.current && canUndo) {
        undoManagerRef.current.undo();
        console.log('[Yjs] Undo performed');
      }
    }, [canUndo]);

    // Redo function
    const redo = useCallback(() => {
      if (undoManagerRef.current && canRedo) {
        undoManagerRef.current.redo();
        console.log('[Yjs] Redo performed');
      }
    }, [canRedo]);

    return {
      text,
      doc: docRef.current,
      yText: yTextRef.current,
      updateText,
      handleInput,
      insert,
      delete: deleteText,
      getUpdate,
      applyUpdate,
      undo,
      redo,
      canUndo,
      canRedo,
    };
  }

