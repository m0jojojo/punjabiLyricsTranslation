/**
 * Workers Entry Point
 * Starts all background workers for processing jobs
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const mongoose = require('mongoose');

// Connect to MongoDB before starting workers
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn('⚠️  MONGODB_URI not found. Workers will start but database operations will fail.');
      return;
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    console.warn('⚠️  Workers will start but database operations will fail.');
  }
};

// Connect to MongoDB first
connectDB().then(() => {
  // Import workers after MongoDB connection
  const translationWorker = require('./translation.worker');
  const seoWorker = require('./seo.worker');

  console.log('🚀 Starting all workers...');
  console.log('   - Translation worker');
  console.log('   - SEO generation worker');

  // Workers are automatically started when imported
}).catch((error) => {
  console.error('❌ Failed to start workers:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down workers...');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 Shutting down workers...');
  await mongoose.connection.close();
  process.exit(0);
});

