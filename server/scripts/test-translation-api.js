/**
 * Test script for Translation API endpoint
 * Tests: POST /api/song/:spotifyId/translate
 */

const axios = require('axios');

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

// Test Spotify ID (should exist in database with segments from previous tests)
const TEST_SPOTIFY_ID = '4uLU6hMCjMI75M1A2tKUQC';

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

async function testGetSegmentsBeforeTranslation(spotifyId) {
  console.log('\n=== Getting Segments Before Translation ===');
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/song/${spotifyId}/segments`);
    
    if (response.status === 200) {
      console.log('✅ Segments retrieved');
      console.log(`Segments count: ${response.data.segments.length}`);
      
      if (response.data.segments.length > 0) {
        console.log('\nSample segments (before translation):');
        response.data.segments.slice(0, 3).forEach((segment, index) => {
          console.log(`   [${index}] [${segment.start_ms}ms-${segment.end_ms}ms]`);
          console.log(`       Text: ${segment.meaning}`);
          console.log(`       Emotion: ${segment.emotion || 'N/A'}`);
        });
      }
      
      return response.data.segments;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error}`);
      console.log(`Message: ${error.response.data.message}`);
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function testTranslateSegments(spotifyId, translateAll = true, segmentIndices = []) {
  console.log('\n=== Testing POST /api/song/:spotifyId/translate ===');
  console.log(`Spotify ID: ${spotifyId}`);
  console.log(`Translate all: ${translateAll}`);
  if (segmentIndices.length > 0) {
    console.log(`Segment indices: ${segmentIndices.join(', ')}`);
  }
  
  try {
    const startTime = Date.now();
    const response = await axios.post(
      `${API_BASE_URL}/api/song/${spotifyId}/translate`,
      {
        translateAll,
        segmentIndices,
      }
    );
    const duration = Date.now() - startTime;
    
    if (response.status === 200) {
      console.log(`✅ Translation successful! (${duration}ms)`);
      console.log(`Translated: ${response.data.translatedCount} segments`);
      console.log(`Total segments: ${response.data.totalSegments}`);
      console.log(`Success: ${response.data.success}`);
      console.log(`Message: ${response.data.message}`);
      
      if (response.data.segments && response.data.segments.length > 0) {
        console.log('\nSample translated segments:');
        response.data.segments.slice(0, 3).forEach((segment, index) => {
          console.log(`   [${index}] [${segment.start_ms}ms-${segment.end_ms}ms]`);
          console.log(`       Original: ${segment.meaning || 'N/A'}`);
          console.log(`       Emotion: ${segment.emotion || 'N/A'}`);
          if (segment.context) {
            console.log(`       Context: ${segment.context}`);
          }
        });
      }
      
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error || 'Unknown error'}`);
      console.log(`Message: ${error.response.data.message || 'No message'}`);
      
      if (error.response.status === 503) {
        console.log('\n⚠️  Translation service unavailable.');
        console.log('   Make sure OPENAI_API_KEY is set in .env file');
      } else if (error.response.status === 429) {
        console.log('\n⚠️  Rate limit exceeded. Please wait and try again.');
      }
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function testGetSegmentsAfterTranslation(spotifyId) {
  console.log('\n=== Getting Segments After Translation ===');
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/song/${spotifyId}/segments`);
    
    if (response.status === 200) {
      console.log('✅ Segments retrieved');
      console.log(`Cached: ${response.data.cached}`);
      console.log(`Segments count: ${response.data.segments.length}`);
      
      if (response.data.segments.length > 0) {
        console.log('\nSample segments (after translation):');
        response.data.segments.slice(0, 3).forEach((segment, index) => {
          console.log(`   [${index}] [${segment.start_ms}ms-${segment.end_ms}ms]`);
          console.log(`       Meaning: ${segment.meaning}`);
          console.log(`       Emotion: ${segment.emotion || 'N/A'}`);
          if (segment.context) {
            console.log(`       Context: ${segment.context}`);
          }
        });
      }
      
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      console.log(`❌ Request failed: ${error.response.status}`);
      console.log(`Error: ${error.response.data.error}`);
      console.log(`Message: ${error.response.data.message}`);
    } else {
      console.log('❌ Request failed:', error.message);
    }
    return null;
  }
}

async function runTests() {
  console.log('🧪 Testing Translation API');
  console.log(`API Base URL: ${API_BASE_URL}`);
  console.log(`Test Spotify ID: ${TEST_SPOTIFY_ID}`);
  
  // Test health check
  const isHealthy = await testHealthCheck();
  if (!isHealthy) {
    console.log('\n❌ Server is not running. Please start the server first.');
    process.exit(1);
  }
  
  // Get segments before translation
  console.log('\n--- Step 1: Get Segments Before Translation ---');
  const segmentsBefore = await testGetSegmentsBeforeTranslation(TEST_SPOTIFY_ID);
  
  if (!segmentsBefore || segmentsBefore.length === 0) {
    console.log('\n⚠️  No segments found. Please generate segments first:');
    console.log(`   POST /api/song/${TEST_SPOTIFY_ID}/generate-from-lyrics`);
    process.exit(1);
  }
  
  // Test translation
  console.log('\n--- Step 2: Translate Segments ---');
  const translateResult = await testTranslateSegments(TEST_SPOTIFY_ID, true);
  
  // Get segments after translation
  if (translateResult) {
    console.log('\n--- Step 3: Get Segments After Translation ---');
    await testGetSegmentsAfterTranslation(TEST_SPOTIFY_ID);
  }
  
  // Summary
  console.log('\n=== Test Summary ===');
  console.log('✅ Health Check: Passed');
  console.log(segmentsBefore ? '✅ Get Segments (Before): Passed' : '❌ Get Segments (Before): Failed');
  console.log(translateResult ? '✅ Translate Segments: Passed' : '❌ Translate Segments: Failed');
  
  if (translateResult) {
    console.log(`\n✅ Translation completed successfully!`);
    console.log(`   Translated ${translateResult.translatedCount} segments`);
  } else {
    console.log('\n⚠️  Translation failed. Check the error messages above.');
  }
  
  console.log('\n✅ All tests completed!');
}

runTests().catch((error) => {
  console.error('Test execution error:', error);
  process.exit(1);
});

