export interface DocumentUpdate {
  documentId: string;
  update: Uint8Array;
  timestamp: number;
}

export interface CursorPosition {
  userId: string;
  documentId: string;
  position: number;
  timestamp: number;
}

