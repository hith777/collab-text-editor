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

  // Initialize Yjs document and Socket.io connection
  useEffect(() => {
    const doc = new Y.Doc();
    const yText = doc.getText('content');
    const socket = getSocket();
    const serverOrigin = {};
    
    docRef.current = doc;
    yTextRef.current = yText;
    socketRef.current = socket;
    serverOriginRef.current = serverOrigin;

    // Set initial text value
    setText(yText.toString());

    // Listen for text changes from Yjs
    const updateHandler = () => {
      const newText = yText.toString();
      setText(newText);
      onUpdate?.(newText);
    };

    yText.observe(updateHandler);

    // Handle Yjs updates from server
    const handleYjsUpdate = (update: Uint8Array) => {
      // Apply update with server origin to prevent echo
      Y.applyUpdate(doc, update, serverOrigin);
    };

    // Handle Yjs sync responses from server
    const handleYjsSync = (syncStep2: Uint8Array) => {
      // Apply sync step 2 with server origin
      Y.applyUpdate(doc, syncStep2, serverOrigin);
    };

    // Send local updates to server
    const handleYjsUpdateEvent = (update: Uint8Array, origin: any) => {
      // Don't send updates that came from the server
      if (origin === serverOrigin) return;
      
      // Send update to server
      socket.emit('yjs-update', update);
    };

    // Listen for document updates from Yjs
    doc.on('update', handleYjsUpdateEvent);

    // Join document room and set up socket listeners
    socket.emit('join-document', documentId);
    socket.on('yjs-update', handleYjsUpdate);
    socket.on('yjs-sync', handleYjsSync);

    // Perform initial sync
    const syncStep1 = Y.encodeStateAsUpdate(doc);
    socket.emit('yjs-sync', syncStep1);

    return () => {
      yText.unobserve(updateHandler);
      socket.off('yjs-update', handleYjsUpdate);
      socket.off('yjs-sync', handleYjsSync);
      doc.off('update', handleYjsUpdateEvent);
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

  return {
    text,
    doc: docRef.current,
    yText: yTextRef.current,
    updateText,
    insert,
    delete: deleteText,
    getUpdate,
    applyUpdate,
  };
}

