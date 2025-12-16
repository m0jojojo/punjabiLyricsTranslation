const mongoose = require('mongoose');
const app = require('./app');
const cache = require('./services/cache.service');
const socketService = require('./services/socket.service');

const PORT = process.env.PORT || 3001;

// Connect to MongoDB
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn('⚠️  MONGODB_URI not found. Server will start but database features will not work.');
      return;
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    if (error.message.includes('whitelist') || error.message.includes('IP')) {
      console.error('💡 Tip: Add your IP to MongoDB Atlas whitelist:');
      console.error('   https://www.mongodb.com/docs/atlas/security-whitelist/');
      console.error('   Or use 0.0.0.0/0 to allow all IPs (less secure, for development only)');
    }
    console.warn('⚠️  Server will continue without database connection.');
    console.warn('   Some features (auth, sessions) will not work until MongoDB is connected.');
    // Don't exit - allow server to start even if DB is unavailable
    // This is useful for development when DB might not be set up yet
  }
};

// Start server
let server;

const startServer = async () => {
  await connectDB();
  // Redis is auto-initialized in cache service constructor

  server = app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  });

  // Initialize Socket.IO
  socketService.initialize(server);

  return server;
};

startServer();

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`${signal} signal received: closing HTTP server`);

  if (server) {
    server.close(async () => {
      console.log('HTTP server closed');
      
      // Close MongoDB connection
      mongoose.connection.close(false, () => {
        console.log('MongoDB connection closed');
      });

      // Close Redis connection
      const cacheService = require('./services/cache.service');
      await cacheService.disconnect();
      console.log('Redis connection closed');

      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

