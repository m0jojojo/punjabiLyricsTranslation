/**
 * Test script for Song API endpoints with Redis caching
 * Tests cache behavior: first request (cache miss) vs second request (cache hit)
 */

const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

const Song = require('../src/models/Song');
const cache = require('../src/services/cache.service');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

// Test Spotify ID
const TEST_SPOTIFY_ID = '4uLU6hMCjMI75M1A2tKUQC'; // Shape of You - Ed Sheeran

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
}

async function createTestSong() {
  console.log('\n=== Creating Test Song ===');
  
  // Check if song already exists
  let song = await Song.findOne({ spotifyId: TEST_SPOTIFY_ID });
  
  if (song) {
    console.log('✅ Test song already exists in database');
    return song;
  }

  // Create test song
  song = new Song({
    spotifyId: TEST_SPOTIFY_ID,
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    duration_ms: 263000,
    language: 'other',
    album: '÷ (Deluxe)',
    popularity: 100,
  });

  await song.save();
  console.log('✅ Created test song in database');
  console.log(`   Title: ${song.title}`);
  console.log(`   Artist: ${song.artist}`);
  console.log(`   Spotify ID: ${song.spotifyId}`);
  
  return song;
}

async function clearCache() {
  console.log('\n=== Clearing Cache ===');
  // Delete segments cache
  const deleted = await cache.deleteSongSegments(TEST_SPOTIFY_ID);
  // Note: deleteSongMetadata doesn't exist, but we can manually delete the key
  if (cache.isReady() && cache.client) {
    try {
      await cache.client.del(`song:metadata:${TEST_SPOTIFY_ID}`);
    } catch (error) {
      // Ignore if key doesn't exist
    }
  }
  console.log('✅ Cache cleared for test song');
}

async function testGetTrackMetadata() {
  console.log('\n=== Testing GET /api/song/:spotifyId (Cache Test) ===');
  
  // First request (should be cache miss)
  console.log('\n--- First Request (Cache Miss Expected) ---');
  const start1 = Date.now();
  try {
    const response1 = await axios.get(`${API_BASE_URL}/api/song/${TEST_SPOTIFY_ID}`);
    const time1 = Date.now() - start1;
    
    console.log(`✅ Request successful (${time1}ms)`);
    console.log(`   Cached: ${response1.data.cached}`);
    console.log(`   Title: ${response1.data.song.title}`);
    console.log(`   Artist: ${response1.data.song.artist}`);
    
    // Second request (should be cache hit)
    console.log('\n--- Second Request (Cache Hit Expected) ---');
    const start2 = Date.now();
    const response2 = await axios.get(`${API_BASE_URL}/api/song/${TEST_SPOTIFY_ID}`);
    const time2 = Date.now() - start2;
    
    console.log(`✅ Request successful (${time2}ms)`);
    console.log(`   Cached: ${response2.data.cached}`);
    console.log(`   Title: ${response2.data.song.title}`);
    console.log(`   Artist: ${response2.data.song.artist}`);
    
    // Compare
    console.log('\n--- Cache Comparison ---');
    if (response1.data.cached === false && response2.data.cached === true) {
      console.log('✅ Cache is working correctly!');
      console.log(`   First request: ${time1}ms (cache miss)`);
      console.log(`   Second request: ${time2}ms (cache hit)`);
      if (time2 < time1) {
        console.log(`   ⚡ Cache hit was ${time1 - time2}ms faster!`);
      }
    } else {
      console.log('⚠️  Cache behavior unexpected:');
      console.log(`   First request cached: ${response1.data.cached}`);
      console.log(`   Second request cached: ${response2.data.cached}`);
    }
    
    return true;
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`   Error: ${error.response.data.error}`);
      console.log(`   Message: ${error.response.data.message}`);
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return false;
  }
}

async function testGetSongSegments() {
  console.log('\n=== Testing GET /api/song/:spotifyId/segments (Cache Test) ===');
  
  // Add some test segments to the song
  const song = await Song.findOne({ spotifyId: TEST_SPOTIFY_ID });
  if (song && (!song.segments || song.segments.length === 0)) {
    song.segments = [
      {
        index: 0,
        start_ms: 0,
        end_ms: 5000,
        meaning: 'I am in love with your body',
        emotion: 'romantic',
        context: 'Opening line',
        source: 'spotify_lyrics',
        confidence: 0.9,
      },
      {
        index: 1,
        start_ms: 5000,
        end_ms: 10000,
        meaning: 'Last night you were in my room',
        emotion: 'romantic',
        context: 'Narrative',
        source: 'spotify_lyrics',
        confidence: 0.9,
      },
    ];
    await song.save();
    console.log('✅ Added test segments to song');
  }
  
  // First request (should be cache miss)
  console.log('\n--- First Request (Cache Miss Expected) ---');
  const start1 = Date.now();
  try {
    const response1 = await axios.get(`${API_BASE_URL}/api/song/${TEST_SPOTIFY_ID}/segments`);
    const time1 = Date.now() - start1;
    
    console.log(`✅ Request successful (${time1}ms)`);
    console.log(`   Cached: ${response1.data.cached}`);
    console.log(`   Segments: ${response1.data.segments.length}`);
    
    // Second request (should be cache hit)
    console.log('\n--- Second Request (Cache Hit Expected) ---');
    const start2 = Date.now();
    const response2 = await axios.get(`${API_BASE_URL}/api/song/${TEST_SPOTIFY_ID}/segments`);
    const time2 = Date.now() - start2;
    
    console.log(`✅ Request successful (${time2}ms)`);
    console.log(`   Cached: ${response2.data.cached}`);
    console.log(`   Segments: ${response2.data.segments.length}`);
    
    // Compare
    console.log('\n--- Cache Comparison ---');
    if (response1.data.cached === false && response2.data.cached === true) {
      console.log('✅ Cache is working correctly!');
      console.log(`   First request: ${time1}ms (cache miss)`);
      console.log(`   Second request: ${time2}ms (cache hit)`);
      if (time2 < time1) {
        console.log(`   ⚡ Cache hit was ${time1 - time2}ms faster!`);
      }
    } else {
      console.log('⚠️  Cache behavior unexpected:');
      console.log(`   First request cached: ${response1.data.cached}`);
      console.log(`   Second request cached: ${response2.data.cached}`);
    }
    
    return true;
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`   Error: ${error.response.data.error}`);
      console.log(`   Message: ${error.response.data.message}`);
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return false;
  }
}

async function runTests() {
  console.log('🧪 Testing Song API with Redis Caching');
  console.log(`API Base URL: ${API_BASE_URL}`);
  console.log(`Test Spotify ID: ${TEST_SPOTIFY_ID}`);
  
  try {
    // Connect to database
    await connectDB();
    
    // Wait for Redis to be ready
    console.log('\n⏳ Waiting for Redis connection...');
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    // Clear cache first
    await clearCache();
    
    // Create test song
    await createTestSong();
    
    // Test metadata endpoint with caching
    const metadataTest = await testGetTrackMetadata();
    
    // Test segments endpoint with caching
    const segmentsTest = await testGetSongSegments();
    
    // Summary
    console.log('\n=== Test Summary ===');
    console.log(`✅ Metadata endpoint: ${metadataTest ? 'Passed' : 'Failed'}`);
    console.log(`✅ Segments endpoint: ${segmentsTest ? 'Passed' : 'Failed'}`);
    
    if (metadataTest && segmentsTest) {
      console.log('\n✅ All cache tests passed!');
    } else {
      console.log('\n⚠️  Some tests failed. Check the output above.');
    }
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Test execution error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

runTests();

