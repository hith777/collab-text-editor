export interface DocumentUpdate {
  documentId: string;
  update: number[] | Uint8Array;
  timestamp: number;
  senderId?: string;
}

export interface CursorPosition {
  userId: string;
  documentId: string;
  position: number;
  timestamp: number;
}

export interface TextSelection {
  userId: string;
  documentId: string;
  start: number;
  end: number;
  timestamp: number;
}

