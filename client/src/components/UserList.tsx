import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';
import './UserList.css';

interface User {
  id: string;
  color: string;
}

export default function UserList() {
  const [users, setUsers] = useState<Map<string, User>>(new Map());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setCurrentUserId(socket.id || null);
    };

    const handleUserJoined = (userId: string) => {
      setUsers((prev) => {
        const newMap = new Map(prev);
        if (!newMap.has(userId)) {
          newMap.set(userId, {
            id: userId,
            color: getUserColor(userId),
          });
        }
        return newMap;
      });
    };

    const handleUserLeft = (userId: string) => {
      setUsers((prev) => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
      });
    };

    socket.on('connect', handleConnect);
    socket.on('user-joined', handleUserJoined);
    socket.on('user-left', handleUserLeft);

    // Add current user
    if (socket.id) {
      setCurrentUserId(socket.id);
      setUsers((prev) => {
        const newMap = new Map(prev);
        newMap.set(socket.id!, {
          id: socket.id!,
          color: getUserColor(socket.id!),
        });
        return newMap;
      });
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('user-joined', handleUserJoined);
      socket.off('user-left', handleUserLeft);
    };
  }, []);

  const getUserColor = (userId: string): string => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
      '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    ];
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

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

