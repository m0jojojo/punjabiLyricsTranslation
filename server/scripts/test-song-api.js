/**
 * Test script for Song API endpoints
 * Tests: GET /api/song/:spotifyId and GET /api/song/:spotifyId/segments
 */

const axios = require('axios');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

// Test Spotify ID (Shape of You by Ed Sheeran - a well-known song)
const TEST_SPOTIFY_ID = '4uLU6hMCjMI75M1A2tKUQC';

async function testHealthCheck() {
  console.log('\n=== Testing Health Check ===');
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Server is running!');
    console.log(`Status: ${response.data.status}`);
    console.log(`Uptime: ${Math.round(response.data.uptime)} seconds`);
    return true;
  } catch (error) {
    console.log('❌ Server is not running');
    console.error('Error:', error.message);
    return false;
  }
}

async function testGetTrackMetadata(spotifyId, spotifyUserId = null) {
  console.log('\n=== Testing Get Track Metadata ===');
  console.log(`Spotify ID: ${spotifyId}`);
  if (spotifyUserId) {
    console.log(`User Spotify ID: ${spotifyUserId}`);
  }
  
  try {
    const url = spotifyUserId 
      ? `${API_BASE_URL}/api/song/${spotifyId}?spotifyUserId=${spotifyUserId}`
      : `${API_BASE_URL}/api/song/${spotifyId}`;
    
    const response = await axios.get(url);
    
    if (response.status === 200) {
      console.log('✅ Track metadata retrieved successfully!');
      console.log(`Cached: ${response.data.cached}`);
      console.log(`Source: ${response.data.source || 'database'}`);
      console.log('\nSong Details:');
      console.log(`  Title: ${response.data.song.title}`);
      console.log(`  Artist: ${response.data.song.artist}`);
      console.log(`  Duration: ${response.data.song.duration_ms}ms`);
      console.log(`  Language: ${response.data.song.language}`);
      if (response.data.song.album) {
        console.log(`  Album: ${response.data.song.album}`);
      }
      if (response.data.song.albumArt) {
        console.log(`  Album Art: ${response.data.song.albumArt}`);
      }
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error || 'Unknown error'}`);
      console.log(`Message: ${error.response.data.message || 'No message'}`);
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function testGetSongSegments(spotifyId) {
  console.log('\n=== Testing Get Song Segments ===');
  console.log(`Spotify ID: ${spotifyId}`);
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/song/${spotifyId}/segments`);
    
    if (response.status === 200) {
      console.log('✅ Song segments retrieved successfully!');
      console.log(`Cached: ${response.data.cached}`);
      console.log(`Number of segments: ${response.data.segments.length}`);
      
      if (response.data.segments.length > 0) {
        console.log('\nFirst segment:');
        const first = response.data.segments[0];
        console.log(`  Index: ${first.index}`);
        console.log(`  Time: ${first.start_ms}ms - ${first.end_ms}ms`);
        console.log(`  Meaning: ${first.meaning}`);
        if (first.emotion) {
          console.log(`  Emotion: ${first.emotion}`);
        }
        if (first.context) {
          console.log(`  Context: ${first.context}`);
        }
      }
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error || 'Unknown error'}`);
      console.log(`Message: ${error.response.data.message || 'No message'}`);
      
      if (error.response.status === 404) {
        console.log('\nℹ️  This is expected if segments haven\'t been generated yet.');
      }
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function runTests() {
  console.log('🧪 Testing Song API');
  console.log(`API Base URL: ${API_BASE_URL}`);
  
  // Test health check
  const isHealthy = await testHealthCheck();
  if (!isHealthy) {
    console.log('\n❌ Server is not running. Please start the server first.');
    process.exit(1);
  }
  
  // Test 1: Get track metadata without user token (should check cache/DB)
  console.log('\n--- Test 1: Get Track Metadata (No User Token) ---');
  const metadata1 = await testGetTrackMetadata(TEST_SPOTIFY_ID);
  
  // Test 2: Get track metadata with user token (if provided)
  const spotifyUserId = process.argv[2]; // Optional: pass user's Spotify ID as argument
  if (spotifyUserId) {
    console.log('\n--- Test 2: Get Track Metadata (With User Token) ---');
    const metadata2 = await testGetTrackMetadata(TEST_SPOTIFY_ID, spotifyUserId);
  } else {
    console.log('\n--- Test 2: Skipped (No User Token Provided) ---');
    console.log('ℹ️  To test with Spotify API, provide user Spotify ID as argument:');
    console.log(`   node scripts/test-song-api.js <spotifyUserId>`);
  }
  
  // Test 3: Get song segments
  console.log('\n--- Test 3: Get Song Segments ---');
  const segments = await testGetSongSegments(TEST_SPOTIFY_ID);
  
  // Summary
  console.log('\n=== Test Summary ===');
  console.log('✅ Health Check: Passed');
  console.log(metadata1 ? '✅ Get Track Metadata: Passed' : '❌ Get Track Metadata: Failed');
  console.log(segments ? '✅ Get Song Segments: Passed' : 'ℹ️  Get Song Segments: No segments (expected if not generated)');
  
  console.log('\n✅ All tests completed!');
}

// Run tests
runTests().catch((error) => {
  console.error('Test execution error:', error);
  process.exit(1);
});

