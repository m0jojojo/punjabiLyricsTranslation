/**
 * Translation Worker
 * Processes translation jobs in the background
 * Handles heavy translation tasks that shouldn't block the main server
 */

const { Worker } = require('bullmq');
const { redisConnection } = require('./queues');
const translationService = require('../services/translation.service');
const cacheService = require('../services/cache.service');
const Song = require('../models/Song');

/**
 * Process translation job
 * @param {Object} job - BullMQ job object
 * @returns {Promise<Object>} Translation result
 */
async function processTranslationJob(job) {
  const { songId, lyrics, spotifyId, mode } = job.data;

  console.log(`🔄 Processing translation job ${job.id} for song ${songId || spotifyId}`);

  try {
    // Update job progress
    await job.updateProgress(10);

    // Translate lyrics
    const translationResults = await translationService.translateLyrics(lyrics, {
      preserveFormatting: true,
      includeMeaning: true,
    });

    await job.updateProgress(50);

    // Transform segments to match Song schema
    // Calculate estimated timestamps (evenly distributed across song duration)
    const song = songId ? await Song.findById(songId) : null;
    const durationMs = song?.duration_ms || 180000; // Default 3 minutes
    const segmentDuration = durationMs / translationResults.length;

    const segments = translationResults.map((result, index) => ({
      index: index,
      start_ms: Math.floor(index * segmentDuration),
      end_ms: Math.floor((index + 1) * segmentDuration),
      meaning: result.meaning,
      emotion: result.emotion || 'other',
      context: result.context || null,
      source: 'spotify_lyrics',
      confidence: 0.9, // High confidence for Spotify lyrics
    }));

    await job.updateProgress(75);

    // Save segments to database
    if (song) {
      song.segments = segments;
      await song.save();
      console.log(`✅ Saved ${segments.length} segments to database for song ${songId}`);
    }

    // Cache segments for fast retrieval
    const cacheKey = spotifyId || songId;
    if (cacheKey && cacheService.isReady()) {
      await cacheService.setSongSegments(cacheKey, segments);
      console.log(`✅ Cached segments for ${cacheKey}`);
    }

    await job.updateProgress(100);

    return {
      success: true,
      segmentsCount: segments.length,
      songId,
      spotifyId,
    };
  } catch (error) {
    console.error(`❌ Translation job ${job.id} failed:`, error);
    throw error; // BullMQ will handle retries
  }
}

// Create translation worker
const translationWorker = new Worker(
  'translation',
  processTranslationJob,
  {
    connection: redisConnection,
    concurrency: 2, // Process 2 jobs concurrently
    limiter: {
      max: 10, // Max 10 jobs
      duration: 60000, // Per minute
    },
  }
);

// Event handlers
translationWorker.on('completed', (job) => {
  console.log(`✅ Translation job ${job.id} completed`);
});

translationWorker.on('failed', (job, err) => {
  console.error(`❌ Translation job ${job.id} failed:`, err.message);
});

translationWorker.on('error', (err) => {
  console.error('❌ Translation worker error:', err);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down translation worker...');
  await translationWorker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 Shutting down translation worker...');
  await translationWorker.close();
  process.exit(0);
});

console.log('✅ Translation worker started');

module.exports = translationWorker;

