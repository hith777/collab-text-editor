// Persistent user ID management
// This ensures users keep the same ID and color across page refreshes

const USER_ID_KEY = 'collaborative-editor-user-id';

export function getOrCreateUserId(): string {
  let userId = localStorage.getItem(USER_ID_KEY);
  
  if (!userId) {
    // Generate a new unique user ID
    userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(USER_ID_KEY, userId);
  }
  
  return userId;
}

export function getUserId(): string | null {
  return localStorage.getItem(USER_ID_KEY);
}

