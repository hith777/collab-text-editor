import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';
import { getOrCreateUserId } from '../utils/userId';
import './UserList.css';

interface User {
  id: string;
  color: string;
}

interface UserListProps {
  documentId?: string;
}

// Generate a color for a user ID
function getUserColor(userId: string): string {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
  ];
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function UserList({ documentId = 'default' }: UserListProps) {
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const socket = getSocket();
    // Use persistent user ID instead of socket.id
    setCurrentUserId(getOrCreateUserId());

    const handleConnect = () => {
      // Use persistent user ID instead of socket.id
      setCurrentUserId(getOrCreateUserId());
    };

    const handleUserJoined = (data: { userId: string; documentId: string }) => {
      if (data.documentId === documentId) {
        setUsers((prev) => {
          const newMap = new Map(prev);
          if (!newMap.has(data.userId)) {
            newMap.set(data.userId, {
              id: data.userId,
              color: getUserColor(data.userId),
            });
          }
          return newMap;
        });
      }
    };

    const handleUserLeft = (data: { userId: string; documentId: string }) => {
      if (data.documentId === documentId) {
        setUsers((prev) => {
          const newMap = new Map(prev);
          newMap.delete(data.userId);
          return newMap;
        });
      }
    };

    const handleUsersUpdated = (data: { documentId: string; users: string[] }) => {
      if (data.documentId === documentId) {
        const newUsers = new Map<string, User>();
        data.users.forEach((userId) => {
          newUsers.set(userId, {
            id: userId,
            color: getUserColor(userId),
          });
        });
        setUsers(newUsers);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('user-joined', handleUserJoined);
    socket.on('user-left', handleUserLeft);
    socket.on('users-updated', handleUsersUpdated);

    // Set current user (use persistent user ID)
    setCurrentUserId(getOrCreateUserId());

    return () => {
      socket.off('connect', handleConnect);
      socket.off('user-joined', handleUserJoined);
      socket.off('user-left', handleUserLeft);
      socket.off('users-updated', handleUsersUpdated);
    };
  }, [documentId]);

  const userArray = Array.from(users.values());

  if (userArray.length === 0) {
    return null;
  }

  return (
    <div className="user-list">
      <div className="user-list-header">
        <span className="user-count">{userArray.length} user{userArray.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="user-list-items">
        {userArray.map((user) => (
          <div
            key={user.id}
            className={`user-item ${user.id === currentUserId ? 'current-user' : ''}`}
          >
            <div
              className="user-color-indicator"
              style={{ backgroundColor: user.color }}
            />
            <span className="user-id">
              {user.id === currentUserId ? 'You' : `User ${user.id.slice(0, 4)}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

