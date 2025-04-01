// Track user sessions per document
interface UserSession {
  socketId: string;
  documentId: string;
  joinedAt: number;
}

const userSessions = new Map<string, Set<string>>(); // documentId -> Set of socketIds

export function addUserSession(documentId: string, socketId: string): void {
  if (!userSessions.has(documentId)) {
    userSessions.set(documentId, new Set());
  }
  userSessions.get(documentId)!.add(socketId);
}

export function removeUserSession(documentId: string, socketId: string): void {
  const sessions = userSessions.get(documentId);
  if (sessions) {
    sessions.delete(socketId);
    if (sessions.size === 0) {
      userSessions.delete(documentId);
    }
  }
}

export function getUserSessions(documentId: string): string[] {
  const sessions = userSessions.get(documentId);
  return sessions ? Array.from(sessions) : [];
}

export function removeAllUserSessions(socketId: string): string[] {
  const affectedDocuments: string[] = [];
  userSessions.forEach((sessions, documentId) => {
    if (sessions.has(socketId)) {
      sessions.delete(socketId);
      affectedDocuments.push(documentId);
      if (sessions.size === 0) {
        userSessions.delete(documentId);
      }
    }
  });
  return affectedDocuments;
}

