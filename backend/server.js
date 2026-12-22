require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');

const app = require('./src/app');
const connectDB = require('./src/config/db');
const socketAuthMiddleware = require('./src/middleware/socketAuthMiddleware');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173',
      process.env.CLIENT_URL
    ].filter(Boolean),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Authenticate every incoming Socket.IO connection
io.use(socketAuthMiddleware);

// Handle authenticated connections
io.on('connection', (socket) => {
  console.log('Authenticated user connected:', socket.userId);
  console.log('Socket ID:', socket.id);

  socket.emit('welcome', 'Hello Frontend! Backend is connected.');

  socket.on('hello', (message) => {
    console.log('Received:', message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', socket.id, reason);
  });
});

// Connect database and start server
connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log('Socket.IO server is ready');
    });
  })
  .catch((error) => {
    console.error('Database connection failed:', error);
    process.exit(1);
  });