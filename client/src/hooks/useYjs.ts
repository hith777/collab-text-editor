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
    let isInitialized = false;
    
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

    // Handle Yjs sync responses from server (initial state)
    const handleYjsSync = (syncStep2: Uint8Array) => {
      if (!isInitialized) {
        // First sync: apply server's document state
        Y.applyUpdate(doc, syncStep2, serverOrigin);
        isInitialized = true;
      }
    };

    // Send local updates to server
    const handleYjsUpdateEvent = (update: Uint8Array, origin: any) => {
      // Don't send updates that came from the server
      if (origin === serverOrigin) return;
      
      // Only send updates after initialization
      if (!isInitialized) return;
      
      // Send update to server
      socket.emit('yjs-update', update);
    };

    // Listen for document updates from Yjs
    doc.on('update', handleYjsUpdateEvent);

    // Set up socket listeners first
    socket.on('yjs-update', handleYjsUpdate);
    socket.on('yjs-sync', handleYjsSync);

    // Join document room - server will send initial state
    socket.emit('join-document', documentId);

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

  // Handle input events directly for better Yjs integration
  const handleInput = useCallback((e: React.FormEvent<HTMLTextAreaElement>) => {
    if (!yTextRef.current || !docRef.current) return;
    
    const textarea = e.currentTarget;
    const newValue = textarea.value;
    const oldValue = yTextRef.current.toString();
    
    if (oldValue === newValue) return;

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

    // Apply changes to Yjs
    const doc = docRef.current;
    doc.transact(() => {
      if (deleteLength > 0) {
        yTextRef.current!.delete(deleteStart, deleteLength);
      }
      if (insertText.length > 0) {
        yTextRef.current!.insert(deleteStart, insertText);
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
    handleInput,
    insert,
    delete: deleteText,
    getUpdate,
    applyUpdate,
  };
}

