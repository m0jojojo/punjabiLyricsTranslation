/**
 * Test Worker Queue System
 * Tests BullMQ workers by adding jobs and verifying processing
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { translationQueue, seoQueue, redisConnection } = require('../src/workers/queues');
const Song = require('../src/models/Song');
const mongoose = require('mongoose');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60) + '\n');
}

/**
 * Test Redis connection
 */
async function testRedisConnection() {
  logSection('Testing Redis Connection');
  
  try {
    const result = await redisConnection.ping();
    if (result === 'PONG') {
      log('✅ Redis connection successful', 'green');
      return true;
    } else {
      log('❌ Redis ping failed', 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Redis connection error: ${error.message}`, 'red');
    log('   Make sure Redis is running: redis-server', 'yellow');
    return false;
  }
}

/**
 * Test translation queue
 */
async function testTranslationQueue() {
  logSection('Testing Translation Queue');

  // Sample Punjabi lyrics for testing
  const testLyrics = `ਮੈਂ ਤੇਰੇ ਨਾਲ ਹਾਂ
ਤੂੰ ਮੇਰੇ ਨਾਲ ਹੈ
ਅਸੀਂ ਇਕੱਠੇ ਹਾਂ
ਹਮੇਸ਼ਾ ਇਕੱਠੇ ਰਹਾਂਗੇ`;

  try {
    log('📝 Adding translation job to queue...', 'blue');
    
    // Create a test song in database first (if needed)
    let testSong = await Song.findOne({ title: 'Test Song for Worker' });
    if (!testSong) {
      testSong = await Song.create({
        title: 'Test Song for Worker',
        artist: 'Test Artist',
        spotifyId: 'test-spotify-id-' + Date.now(),
        duration_ms: 180000, // 3 minutes
      });
      log(`✅ Created test song: ${testSong._id}`, 'green');
    } else {
      log(`ℹ️  Using existing test song: ${testSong._id}`, 'yellow');
    }

    // Add job to translation queue
    const job = await translationQueue.add('translate-lyrics', {
      songId: testSong._id.toString(),
      lyrics: testLyrics,
      spotifyId: testSong.spotifyId,
      mode: 'spotify',
    }, {
      jobId: `test-translation-${Date.now()}`,
    });

    log(`✅ Translation job added: ${job.id}`, 'green');
    log(`   Job data:`, 'blue');
    log(`   - Song ID: ${job.data.songId}`, 'blue');
    log(`   - Lyrics lines: ${testLyrics.split('\n').length}`, 'blue');
    log(`   - Spotify ID: ${job.data.spotifyId}`, 'blue');

    // Wait and check job status
    log('\n⏳ Waiting for job to be processed...', 'yellow');
    log('   (This may take 10-30 seconds depending on OpenAI API)', 'yellow');

    let attempts = 0;
    const maxAttempts = 60; // Wait up to 60 seconds
    let lastProgress = 0;

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait 1 second
      attempts++;

      const jobState = await job.getState();
      const jobProgress = await job.progress;

      if (jobProgress !== lastProgress) {
        log(`   Progress: ${jobProgress}%`, 'blue');
        lastProgress = jobProgress;
      }

      if (jobState === 'completed') {
        const result = await job.returnvalue;
        log('\n✅ Translation job completed!', 'green');
        if (result) {
          log(`   Result:`, 'blue');
          log(`   - Success: ${result.success}`, 'blue');
          log(`   - Segments count: ${result.segmentsCount || 'N/A'}`, 'blue');
          log(`   - Song ID: ${result.songId || 'N/A'}`, 'blue');
        } else {
          log(`   Job completed but no return value`, 'yellow');
        }

        // Verify song was updated
        const updatedSong = await Song.findById(testSong._id);
        if (updatedSong && updatedSong.segments && updatedSong.segments.length > 0) {
          log(`✅ Song segments saved: ${updatedSong.segments.length} segments`, 'green');
          log(`   First segment:`, 'blue');
          log(`   - Original: ${updatedSong.segments[0].original}`, 'blue');
          log(`   - Meaning: ${updatedSong.segments[0].meaning}`, 'blue');
          log(`   - Emotion: ${updatedSong.segments[0].emotion}`, 'blue');
        } else {
          log('⚠️  Song segments not found in database', 'yellow');
        }

        return true;
      } else if (jobState === 'failed') {
        const failedReason = await job.failedReason;
        log(`\n❌ Translation job failed`, 'red');
        if (failedReason) {
          log(`   Reason: ${failedReason}`, 'red');
        } else {
          // Try to get more details
          try {
            const failedJob = await translationQueue.getJob(job.id);
            const failedReason2 = await failedJob?.failedReason;
            log(`   Error: ${failedReason2 || 'Unknown error - check worker logs'}`, 'red');
          } catch (e) {
            log(`   Error: Unknown - check worker window for details`, 'red');
          }
        }
        return false;
      }
    }

    log(`\n⚠️  Job did not complete within ${maxAttempts} seconds`, 'yellow');
    log(`   Current state: ${await job.getState()}`, 'yellow');
    return false;
  } catch (error) {
    log(`❌ Translation queue test error: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

/**
 * Test SEO generation queue
 */
async function testSeoQueue() {
  logSection('Testing SEO Generation Queue');

  try {
    // Get or create a test song
    let testSong = await Song.findOne({ title: 'Test Song for Worker' });
    if (!testSong) {
      testSong = await Song.create({
        title: 'Test Song for Worker',
        artist: 'Test Artist',
        spotifyId: 'test-spotify-id-' + Date.now(),
        duration_ms: 180000, // 3 minutes
      });
    }

    log('📝 Adding SEO generation job to queue...', 'blue');
    
    // Add job to SEO queue
    const job = await seoQueue.add('generate-seo-page', {
      songId: testSong._id.toString(),
    }, {
      jobId: `test-seo-${Date.now()}`,
    });

    log(`✅ SEO generation job added: ${job.id}`, 'green');
    log(`   Job data:`, 'blue');
    log(`   - Song ID: ${job.data.songId}`, 'blue');

    // Wait and check job status
    log('\n⏳ Waiting for job to be processed...', 'yellow');

    let attempts = 0;
    const maxAttempts = 30; // Wait up to 30 seconds

    while (attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      attempts++;

      const jobState = await job.getState();

      if (jobState === 'completed') {
        const result = await job.returnvalue;
        log('\n✅ SEO generation job completed!', 'green');
        if (result) {
          log(`   Result:`, 'blue');
          log(`   - Success: ${result.success}`, 'blue');
          log(`   - SEO Page ID: ${result.seoPageId || 'N/A'}`, 'blue');
          log(`   - Status: ${result.status || 'N/A'}`, 'blue');
        } else {
          log(`   Job completed but no return value`, 'yellow');
        }
        return true;
      } else if (jobState === 'failed') {
        const failedReason = await job.failedReason;
        log(`\n❌ SEO generation job failed`, 'red');
        if (failedReason) {
          log(`   Reason: ${failedReason}`, 'red');
        } else {
          try {
            const failedJob = await seoQueue.getJob(job.id);
            const failedReason2 = await failedJob?.failedReason;
            log(`   Error: ${failedReason2 || 'Unknown error - check worker logs'}`, 'red');
          } catch (e) {
            log(`   Error: Unknown - check worker window for details`, 'red');
          }
        }
        return false;
      }
    }

    log(`\n⚠️  Job did not complete within ${maxAttempts} seconds`, 'yellow');
    return false;
  } catch (error) {
    log(`❌ SEO queue test error: ${error.message}`, 'red');
    console.error(error);
    return false;
  }
}

/**
 * Check queue statistics
 */
async function checkQueueStats() {
  logSection('Queue Statistics');

  try {
    const translationWaiting = await translationQueue.getWaitingCount();
    const translationActive = await translationQueue.getActiveCount();
    const translationCompleted = await translationQueue.getCompletedCount();
    const translationFailed = await translationQueue.getFailedCount();

    log('Translation Queue:', 'blue');
    log(`   Waiting: ${translationWaiting}`, 'blue');
    log(`   Active: ${translationActive}`, 'blue');
    log(`   Completed: ${translationCompleted}`, 'blue');
    log(`   Failed: ${translationFailed}`, 'blue');

    const seoWaiting = await seoQueue.getWaitingCount();
    const seoActive = await seoQueue.getActiveCount();
    const seoCompleted = await seoQueue.getCompletedCount();
    const seoFailed = await seoQueue.getFailedCount();

    log('\nSEO Generation Queue:', 'blue');
    log(`   Waiting: ${seoWaiting}`, 'blue');
    log(`   Active: ${seoActive}`, 'blue');
    log(`   Completed: ${seoCompleted}`, 'blue');
    log(`   Failed: ${seoFailed}`, 'blue');
  } catch (error) {
    log(`❌ Error checking queue stats: ${error.message}`, 'red');
  }
}

/**
 * Main test function
 */
async function runTests() {
  log('\n🧪 Worker Queue Test Suite', 'magenta');
  log('='.repeat(60), 'magenta');

  // Connect to MongoDB
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/punjabi-lyrics';
    await mongoose.connect(mongoUri);
    log('\n✅ MongoDB connected', 'green');
  } catch (error) {
    log(`\n❌ MongoDB connection failed: ${error.message}`, 'red');
    log('   Make sure MongoDB is running', 'yellow');
    process.exit(1);
  }

  const results = {
    redis: false,
    translation: false,
    seo: false,
  };

  // Test Redis
  results.redis = await testRedisConnection();
  if (!results.redis) {
    log('\n❌ Redis connection failed. Workers require Redis to be running.', 'red');
    log('   Please start Redis: redis-server', 'yellow');
    await mongoose.connection.close();
    await redisConnection.quit();
    process.exit(1);
  }

  // Check queue stats before
  await checkQueueStats();

  // Test translation queue
  results.translation = await testTranslationQueue();

  // Test SEO queue
  results.seo = await testSeoQueue();

  // Check queue stats after
  await checkQueueStats();

  // Summary
  logSection('Test Summary');
  log(`Redis Connection: ${results.redis ? '✅ PASS' : '❌ FAIL'}`, results.redis ? 'green' : 'red');
  log(`Translation Queue: ${results.translation ? '✅ PASS' : '❌ FAIL'}`, results.translation ? 'green' : 'red');
  log(`SEO Generation Queue: ${results.seo ? '✅ PASS' : '❌ FAIL'}`, results.seo ? 'green' : 'red');

  const allPassed = Object.values(results).every((r) => r === true);
  
  if (allPassed) {
    log('\n🎉 All tests passed!', 'green');
  } else {
    log('\n⚠️  Some tests failed. Make sure:', 'yellow');
    log('   1. Redis is running (redis-server)', 'yellow');
    log('   2. Workers are running (npm run worker)', 'yellow');
    log('   3. MongoDB is running and connected', 'yellow');
    log('   4. OpenAI API key is set in .env', 'yellow');
  }

  // Cleanup
  await mongoose.connection.close();
  await redisConnection.quit();
  
  process.exit(allPassed ? 0 : 1);
}

// Run tests
runTests().catch((error) => {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

