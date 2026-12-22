import { io } from 'socket.io-client';

// Determine the backend URL for Socket.IO
const getSocketUrl = () => {
  // First preference: explicitly configured Socket.IO URL
  const socketUrl = import.meta.env.VITE_SOCKET_URL?.trim();

  if (socketUrl) {
    try {
      return new URL(socketUrl, window.location.origin).origin;
    } catch {
      // Fall through to API URL handling
    }
  }

  // Second preference: derive the backend origin from API URL
  const apiUrl = import.meta.env.VITE_API_URL?.trim();

  if (apiUrl) {
    try {
      return new URL(apiUrl, window.location.origin).origin;
    } catch {
      // Fall through to same-origin behavior
    }
  }

  // Final fallback
  return window.location.origin;
};

const socket = io(getSocketUrl(), {
  autoConnect: false,
  withCredentials: true,

  auth: (callback) => {
    const token = localStorage.getItem('accessToken');
    callback({ token });
  },

  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
});

export default socket;