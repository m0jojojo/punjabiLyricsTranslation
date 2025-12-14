/**
 * Test script for Lyrics API endpoint
 * Tests: POST /api/song/:spotifyId/generate-from-lyrics
 */

const axios = require('axios');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

// Test Spotify ID (should exist in database from previous tests)
const TEST_SPOTIFY_ID = '4uLU6hMCjMI75M1A2tKUQC';

// Sample lyrics with timestamps (Punjabi song example)
const sampleLyrics = [
  {
    start_ms: 0,
    end_ms: 5000,
    text: 'ਮੈਂ ਤੇਰੇ ਨਾਲ ਹਾਂ',
    emotion: 'romantic',
    context: 'Opening line',
  },
  {
    start_ms: 5000,
    end_ms: 10000,
    text: 'ਤੂੰ ਮੇਰੇ ਨਾਲ ਹੈ',
    emotion: 'romantic',
    context: 'Response',
  },
  {
    start_ms: 10000,
    end_ms: 15000,
    text: 'ਦਿਲ ਦੀ ਗੱਲ ਸੁਣਾ',
    emotion: 'romantic',
    context: 'Request',
  },
  {
    start_ms: 15000,
    end_ms: 20000,
    text: 'ਮੈਂ ਤੇਰਾ ਹਾਂ',
    emotion: 'romantic',
    context: 'Declaration',
  },
];

async function testHealthCheck() {
  console.log('\n=== Testing Health Check ===');
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Server is running!');
    console.log(`Status: ${response.data.status}`);
    return true;
  } catch (error) {
    console.log('❌ Server is not running');
    console.error('Error:', error.message);
    return false;
  }
}

async function testGenerateFromLyrics(spotifyId, lyrics) {
  console.log('\n=== Testing POST /api/song/:spotifyId/generate-from-lyrics ===');
  console.log(`Spotify ID: ${spotifyId}`);
  console.log(`Lyrics lines: ${lyrics.length}`);
  
  try {
    const response = await axios.post(
      `${API_BASE_URL}/api/song/${spotifyId}/generate-from-lyrics`,
      {
        lines: lyrics,
        fillGaps: false, // Set to true to fill gaps between segments
      }
    );
    
    if (response.status === 200) {
      console.log('✅ Segments generated successfully!');
      console.log(`Segments count: ${response.data.segmentsCount}`);
      console.log(`Success: ${response.data.success}`);
      console.log(`Message: ${response.data.message}`);
      
      if (response.data.warnings && response.data.warnings.length > 0) {
        console.log('\n⚠️  Warnings:');
        response.data.warnings.forEach((warning) => {
          console.log(`   ${warning.message}`);
        });
      }
      
      if (response.data.segments && response.data.segments.length > 0) {
        console.log('\nFirst segment:');
        const first = response.data.segments[0];
        console.log(`   Index: ${first.index}`);
        console.log(`   Time: ${first.start_ms}ms - ${first.end_ms}ms`);
        console.log(`   Text: ${first.meaning}`);
        console.log(`   Emotion: ${first.emotion || 'N/A'}`);
        console.log(`   Source: ${first.source}`);
      }
      
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error || 'Unknown error'}`);
      console.log(`Message: ${error.response.data.message || 'No message'}`);
      
      if (error.response.data.errors) {
        console.log('\nValidation errors:');
        error.response.data.errors.forEach((err) => {
          console.log(`   - ${err}`);
        });
      }
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function testGetSegmentsAfterGeneration(spotifyId) {
  console.log('\n=== Testing GET /api/song/:spotifyId/segments (After Generation) ===');
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/song/${spotifyId}/segments`);
    
    if (response.status === 200) {
      console.log('✅ Segments retrieved successfully!');
      console.log(`Cached: ${response.data.cached}`);
      console.log(`Segments count: ${response.data.segments.length}`);
      
      if (response.data.segments.length > 0) {
        console.log('\nSample segments:');
        response.data.segments.slice(0, 3).forEach((segment) => {
          console.log(`   [${segment.start_ms}ms-${segment.end_ms}ms] ${segment.meaning}`);
        });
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

async function runTests() {
  console.log('🧪 Testing Lyrics API');
  console.log(`API Base URL: ${API_BASE_URL}`);
  console.log(`Test Spotify ID: ${TEST_SPOTIFY_ID}`);
  
  // Test health check
  const isHealthy = await testHealthCheck();
  if (!isHealthy) {
    console.log('\n❌ Server is not running. Please start the server first.');
    process.exit(1);
  }
  
  // Test generate from lyrics
  console.log('\n--- Test 1: Generate Segments from Lyrics ---');
  const generateResult = await testGenerateFromLyrics(TEST_SPOTIFY_ID, sampleLyrics);
  
  // Test get segments after generation
  if (generateResult) {
    console.log('\n--- Test 2: Get Segments After Generation ---');
    await testGetSegmentsAfterGeneration(TEST_SPOTIFY_ID);
  }
  
  // Summary
  console.log('\n=== Test Summary ===');
  console.log('✅ Health Check: Passed');
  console.log(generateResult ? '✅ Generate from Lyrics: Passed' : '❌ Generate from Lyrics: Failed');
  
  console.log('\n✅ All tests completed!');
}

runTests().catch((error) => {
  console.error('Test execution error:', error);
  process.exit(1);
});

