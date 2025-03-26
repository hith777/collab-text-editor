import * as Y from 'yjs';
import { DocumentUpdate } from '../types.js';

// In-memory document storage
// Key: documentId, Value: Y.Doc instance
const documents = new Map<string, Y.Doc>();

// Document update history for time travel
// Key: documentId, Value: Array of updates with timestamps
const documentHistory = new Map<string, DocumentUpdate[]>();

export function getOrCreateDocument(documentId: string): Y.Doc {
  if (!documents.has(documentId)) {
    const doc = new Y.Doc();
    documents.set(documentId, doc);
    documentHistory.set(documentId, []);
  }
  return documents.get(documentId)!;
}

export function getDocument(documentId: string): Y.Doc | undefined {
  return documents.get(documentId);
}

export function hasDocument(documentId: string): boolean {
  return documents.has(documentId);
}

export function addToHistory(documentId: string, update: Uint8Array): void {
  const history = documentHistory.get(documentId) || [];
  history.push({
    documentId,
    update,
    timestamp: Date.now(),
  });
  documentHistory.set(documentId, history);
}

export function getHistory(documentId: string): DocumentUpdate[] {
  return documentHistory.get(documentId) || [];
}

export function getHistoryAtTime(
  documentId: string,
  targetTime: number
): DocumentUpdate[] {
  const history = getHistory(documentId);
  return history.filter((update) => update.timestamp <= targetTime);
}

