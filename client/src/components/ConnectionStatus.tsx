import { useEffect, useState } from 'react';
import { getSocket } from '../services/socket';
import './ConnectionStatus.css';

export default function ConnectionStatus() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setIsConnected(true);
      setIsConnecting(false);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setIsConnecting(false);
    };

    const handleConnectError = () => {
      setIsConnected(false);
      setIsConnecting(false);
    };

    // Check initial connection state
    setIsConnected(socket.connected);
    setIsConnecting(!socket.connected);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
    };
  }, []);

  if (isConnected) {
    return (
      <div className="connection-status connected">
        <span className="status-dot" />
        <span className="status-text">Connected</span>
      </div>
    );
  }

  if (isConnecting) {
    return (
      <div className="connection-status connecting">
        <span className="status-dot" />
        <span className="status-text">Connecting...</span>
      </div>
    );
  }

  return (
    <div className="connection-status disconnected">
      <span className="status-dot" />
      <span className="status-text">Disconnected</span>
    </div>
  );
}

