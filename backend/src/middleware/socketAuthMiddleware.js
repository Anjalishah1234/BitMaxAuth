const jwt = require('jsonwebtoken');

const socketAuthMiddleware = (socket, next) => {
  try {
    // Get access token from Socket.IO handshake
    const token = socket.handshake.auth?.token;

    // Check whether token exists
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    // Verify JWT access token
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );

    // Attach authenticated user's ID to socket
    socket.userId = decoded.userId;

    // Allow connection
    next();

  } catch (error) {
    next(new Error('Authentication error: Invalid or expired token'));
  }
};

module.exports = socketAuthMiddleware;