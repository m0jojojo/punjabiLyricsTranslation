/**
 * Test script for audio identification API
 * 
 * Usage: node scripts/test-identify-api.js [audio-file-path]
 * 
 * This script tests the audio identification endpoints:
 * 1. Search songs
 * 2. Get song by ID
 * 3. Identify audio (if file provided)
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

const API_BASE_URL = process.env.API_URL || 'http://localhost:3001';

async function testSearchSongs() {
  console.log('\n=== Testing Song Search ===');
  try {
    const response = await axios.get(`${API_BASE_URL}/api/identify/songs`, {
      params: { q: 'test', limit: 5 },
    });
    console.log('✅ Search endpoint working!');
    console.log(`Found ${response.data.count} songs`);
    if (response.data.songs.length > 0) {
      console.log('\nFirst result:');
      console.log(`  Title: ${response.data.songs[0].title}`);
      console.log(`  Artist: ${response.data.songs[0].artist}`);
    } else {
      console.log('No songs found (database is empty - this is expected)');
    }
  } catch (error) {
    console.error('❌ Search endpoint error:', error.response?.status, error.message);
  }
}

async function testGetSongById() {
  console.log('\n=== Testing Get Song by ID ===');
  const testId = '507f1f77bcf86cd799439011'; // Non-existent ID
  try {
    const response = await axios.get(`${API_BASE_URL}/api/identify/song/${testId}`);
    console.log('Unexpected: Song found');
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('✅ Endpoint exists and returns 404 for non-existent song (expected)');
      console.log(`Error message: ${error.response.data.message}`);
    } else {
      console.error('❌ Unexpected error:', error.response?.status, error.message);
    }
  }
}

async function testIdentifyAudio(audioFilePath) {
  console.log('\n=== Testing Audio Identification ===');
  
  if (!audioFilePath) {
    console.log('⚠️  No audio file provided. Skipping identification test.');
    console.log('Usage: node scripts/test-identify-api.js [audio-file-path]');
    return;
  }

  try {
    // Check if file exists
    await fs.access(audioFilePath);
    const stats = await fs.stat(audioFilePath);
    console.log(`File: ${audioFilePath}`);
    console.log(`Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);

    // Read file
    const audioBuffer = await fs.readFile(audioFilePath);
    const fileName = path.basename(audioFilePath);
    const fileExtension = path.extname(fileName).substring(1) || 'mp3';

    // Create form data
    const FormData = require('form-data');
    const form = new FormData();
    form.append('audio', audioBuffer, {
      filename: fileName,
      contentType: `audio/${fileExtension}`,
    });

    console.log('\nUploading audio file...');
    const response = await axios.post(
      `${API_BASE_URL}/api/identify/audio`,
      form,
      {
        headers: form.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: 30000, // 30 second timeout
      }
    );

    console.log('✅ Audio identification successful!');
    console.log(`Match: ${response.data.match}`);
    console.log(`Source: ${response.data.source}`);
    if (response.data.song) {
      console.log('\nSong Details:');
      console.log(`  Title: ${response.data.song.title}`);
      console.log(`  Artist: ${response.data.song.artist}`);
      console.log(`  Duration: ${response.data.song.duration_ms}ms`);
      console.log(`  Language: ${response.data.song.language}`);
      if (response.data.acoustidScore) {
        console.log(`  AcoustID Score: ${response.data.acoustidScore}`);
      }
    }
  } catch (error) {
    if (error.response) {
      console.error('❌ Identification failed');
      console.error(`Status: ${error.response.status}`);
      console.error(`Error: ${error.response.data.error || 'Unknown error'}`);
      console.error(`Message: ${error.response.data.message || 'No message'}`);
      
      if (error.response.status === 503) {
        console.error('\n⚠️  Service Unavailable - fpcalc (Chromaprint) may not be installed');
        console.error('Install instructions:');
        console.error('  Windows: Download from https://acoustid.org/chromaprint');
        console.error('  macOS: brew install chromaprint');
        console.error('  Linux: apt-get install chromaprint-tools');
      }
    } else if (error.code === 'ECONNABORTED') {
      console.error('❌ Request timeout - the audio file may be too large or processing is slow');
    } else {
      console.error('❌ Error:', error.message);
    }
  }
}

async function testHealthCheck() {
  console.log('\n=== Testing Health Check ===');
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    console.log('✅ Server is running!');
    console.log(`Status: ${response.data.status}`);
    console.log(`Uptime: ${Math.round(response.data.uptime)} seconds`);
  } catch (error) {
    console.error('❌ Server is not running');
    console.error('Error:', error.message);
    process.exit(1);
  }
}

async function runTests() {
  console.log('🧪 Testing Audio Identification API');
  console.log(`API Base URL: ${API_BASE_URL}`);

  // Test health check first
  await testHealthCheck();

  // Test search
  await testSearchSongs();

  // Test get by ID
  await testGetSongById();

  // Test audio identification (if file provided)
  const audioFilePath = process.argv[2];
  await testIdentifyAudio(audioFilePath);

  console.log('\n✅ All tests completed!');
}

// Run tests
runTests().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

