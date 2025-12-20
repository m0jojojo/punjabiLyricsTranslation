/**
 * BullMQ Queue Configuration
 * Sets up queues for translation and SEO generation jobs
 */

const { Queue } = require('bullmq');
const Redis = require('ioredis');

// Redis connection for BullMQ
const redisConnection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  maxRetriesPerRequest: null, // Required for BullMQ
});

// Translation queue for heavy translation jobs
const translationQueue = new Queue('translation', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
      count: 1000, // Keep max 1000 completed jobs
    },
    removeOnFail: {
      age: 24 * 3600, // Keep failed jobs for 24 hours
    },
  },
});

// SEO generation queue for generating SEO pages
const seoQueue = new Queue('seo-generation', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: {
      age: 3600,
      count: 500,
    },
    removeOnFail: {
      age: 24 * 3600,
    },
  },
});

module.exports = {
  translationQueue,
  seoQueue,
  redisConnection,
};

