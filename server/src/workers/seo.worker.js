/**
 * SEO Generation Worker
 * Processes SEO page generation jobs in the background
 * Generates draft SEO pages for songs
 */

const { Worker } = require('bullmq');
const { redisConnection } = require('./queues');
const Song = require('../models/Song');
const SeoPage = require('../models/SeoPage');

/**
 * Process SEO generation job
 * @param {Object} job - BullMQ job object
 * @returns {Promise<Object>} SEO generation result
 */
async function processSeoJob(job) {
  const { songId } = job.data;

  console.log(`🔄 Processing SEO generation job ${job.id} for song ${songId}`);

  try {
    await job.updateProgress(10);

    // Get song from database
    const song = await Song.findById(songId);
    if (!song) {
      throw new Error(`Song ${songId} not found`);
    }

    await job.updateProgress(30);

    // Check if SEO page already exists
    const existingPage = await SeoPage.findOne({ songId: song._id });
    if (existingPage && existingPage.status === 'published') {
      console.log(`ℹ️  SEO page already exists for song ${songId}`);
      return {
        success: true,
        seoPageId: existingPage._id.toString(),
        status: 'already_exists',
      };
    }

    await job.updateProgress(50);

    // Generate SEO page data
    const seoData = {
      songId: song._id,
      title: `${song.title} - ${song.artist} | Punjabi Lyrics Translation`,
      description: `English translation of "${song.title}" by ${song.artist}. Read the translated lyrics with meaning and interpretation.`,
      slug: `${song.title.toLowerCase().replace(/\s+/g, '-')}-${song.artist.toLowerCase().replace(/\s+/g, '-')}`,
      keywords: [
        song.title,
        song.artist,
        'punjabi lyrics',
        'english translation',
        'punjabi song translation',
      ],
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'MusicRecording',
        name: song.title,
        byArtist: {
          '@type': 'MusicGroup',
          name: song.artist,
        },
        inAlbum: song.album || undefined,
      },
      status: 'draft', // Will be reviewed and published by admin
    };

    await job.updateProgress(70);

    // Create or update SEO page
    let seoPage;
    if (existingPage) {
      Object.assign(existingPage, seoData);
      await existingPage.save();
      seoPage = existingPage;
    } else {
      seoPage = await SeoPage.create(seoData);
    }

    await job.updateProgress(100);

    console.log(`✅ SEO page generated for song ${songId}: ${seoPage._id}`);

    return {
      success: true,
      seoPageId: seoPage._id.toString(),
      status: 'draft',
    };
  } catch (error) {
    console.error(`❌ SEO generation job ${job.id} failed:`, error);
    throw error; // BullMQ will handle retries
  }
}

// Create SEO generation worker
const seoWorker = new Worker(
  'seo-generation',
  processSeoJob,
  {
    connection: redisConnection,
    concurrency: 3, // Process 3 jobs concurrently
    limiter: {
      max: 20, // Max 20 jobs
      duration: 60000, // Per minute
    },
  }
);

// Event handlers
seoWorker.on('completed', (job) => {
  console.log(`✅ SEO generation job ${job.id} completed`);
});

seoWorker.on('failed', (job, err) => {
  console.error(`❌ SEO generation job ${job.id} failed:`, err.message);
});

seoWorker.on('error', (err) => {
  console.error('❌ SEO worker error:', err);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down SEO worker...');
  await seoWorker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 Shutting down SEO worker...');
  await seoWorker.close();
  process.exit(0);
});

console.log('✅ SEO generation worker started');

module.exports = seoWorker;

