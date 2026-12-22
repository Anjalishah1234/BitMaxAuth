import { useEffect } from 'react';

import socket from '../services/socket';
import { useAuth } from '../context/AuthContext';

const SocketManager = () => {
  const { user, loading } = useAuth();

  // Get the authenticated user's ID
  const userId = user?._id || user?.id;

  useEffect(() => {
    // Wait until authentication status is determined
    if (loading || !userId) {
      return;
    }

    // Connect to Socket.IO
    socket.connect();

    // Disconnect when the user logs out
    // or the component is unmounted
    return () => {
      socket.disconnect();
    };

  }, [loading, userId]);

  return null;
};

export default SocketManager;