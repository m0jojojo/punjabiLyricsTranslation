/**
 * Test Orchestration API with Audio File Upload
 * Tests POST /api/start-translation with audio file
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.API_URL || 'http://localhost:3001';
const API_URL = `${BASE_URL}/api`;

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60) + '\n');
}

async function testHealthCheck() {
  logSection('Health Check');
  
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    log('✅ Server is running!', 'green');
    log(`   Status: ${response.data.status}`);
    log(`   Uptime: ${Math.round(response.data.uptime)}s`);
    return true;
  } catch (error) {
    log('❌ Server is NOT running or not accessible', 'red');
    if (error.code === 'ECONNREFUSED') {
      log(`   Connection refused - Start the server first!`, 'red');
    } else {
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function findTestAudioFile() {
  logSection('Finding Test Audio File');
  
  // Common locations to check
  const possiblePaths = [
    path.join(__dirname, '../tests/fixtures/audio/test-song.mp3'),
    path.join(__dirname, '../tests/fixtures/audio/test-audio.mp3'),
    path.join(__dirname, '../../test-audio.mp3'),
    path.join(__dirname, '../test-audio.mp3'),
    // User's Downloads folder (common location)
    path.join(process.env.USERPROFILE || process.env.HOME, 'Downloads', 'aa.mp3'),
    path.join(process.env.USERPROFILE || process.env.HOME, 'Downloads', 'test-audio.mp3'),
  ];

  for (const filePath of possiblePaths) {
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      log(`✅ Found audio file: ${filePath}`, 'green');
      log(`   Size: ${(stats.size / 1024).toFixed(2)} KB`, 'blue');
      return filePath;
    }
  }

  log('⚠️  No test audio file found in common locations', 'yellow');
  log('\n💡 To test with your own audio file:', 'cyan');
  log('   1. Place an audio file (MP3, WAV, etc.) in one of these locations:', 'cyan');
  possiblePaths.slice(0, 3).forEach((p, i) => {
    log(`      ${i + 1}. ${p}`, 'cyan');
  });
  log('   2. Or specify the path as an argument:', 'cyan');
  log('      node scripts/test-orchestration-audio-upload.js "C:\\path\\to\\audio.mp3"', 'cyan');
  
  return null;
}

async function testAudioFileUpload(audioFilePath) {
  logSection('Test: Audio File Upload');

  if (!audioFilePath) {
    log('❌ No audio file provided', 'red');
    return null;
  }

  try {
    // Check if file exists
    if (!fs.existsSync(audioFilePath)) {
      log(`❌ Audio file not found: ${audioFilePath}`, 'red');
      return null;
    }

    const stats = fs.statSync(audioFilePath);
    log(`📁 Audio file: ${audioFilePath}`, 'blue');
    log(`   Size: ${(stats.size / 1024).toFixed(2)} KB`, 'blue');
    log(`   Type: ${path.extname(audioFilePath)}`, 'blue');

    // Create FormData
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(audioFilePath));

    log('\n📤 Sending POST /api/start-translation with audio file...', 'blue');
    log('   This may take a moment for audio processing...', 'yellow');

    const response = await axios.post(`${API_URL}/start-translation`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 60000, // 60 second timeout for audio processing
    });

    log(`✅ Status: ${response.status}`, 'green');
    log('📦 Response:', 'blue');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data.success && response.data.data.sessionId) {
      const sessionId = response.data.data.sessionId;
      log('\n✅ Translation started successfully!', 'green');
      log(`   Session ID: ${sessionId}`, 'cyan');
      log(`   Mode: ${response.data.data.mode || 'unknown'}`, 'cyan');
      log(`   Segments: ${response.data.data.segments?.length || 0}`, 'cyan');
      
      return sessionId;
    }
    return null;
  } catch (error) {
    if (error.response) {
      log(`❌ Error: ${error.response.status} - ${error.response.statusText}`, 'red');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    } else if (error.code === 'ECONNREFUSED') {
      log(`❌ Connection refused - Is the server running on ${BASE_URL}?`, 'red');
    } else if (error.code === 'ECONNABORTED') {
      log('❌ Request timeout - Audio processing took too long', 'red');
      log('   Try with a shorter audio file (5-10 seconds)', 'yellow');
    } else {
      log(`❌ Error: ${error.message}`, 'red');
      if (error.code) {
        log(`   Code: ${error.code}`, 'red');
      }
    }
    return null;
  }
}

async function testWithBase64Audio() {
  logSection('Test: Audio as Base64 String (Alternative)');

  log('ℹ️  This test shows how to send audio as base64 string', 'yellow');
  log('   Note: This requires the audio file to be encoded first', 'yellow');
  
  log('\n💡 Example usage:', 'cyan');
  log("   const fs = require('fs');", 'cyan');
  log("   const audioBuffer = fs.readFileSync('audio.mp3');", 'cyan');
  log("   const base64Audio = audioBuffer.toString('base64');", 'cyan');
  log('   ', 'cyan');
  log(`   axios.post('${API_URL}/start-translation', {`, 'cyan');
  log('     audioBuffer: base64Audio', 'cyan');
  log('   });', 'cyan');
}

async function runTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('🧪 Orchestration Audio Upload Test', 'cyan');
  log('='.repeat(60) + '\n', 'cyan');

  // Check if server is running
  const serverRunning = await testHealthCheck();
  if (!serverRunning) {
    log('\n❌ Cannot run tests - server is not running', 'red');
    log('   Please start the server first: cd server && npm run dev', 'yellow');
    process.exit(1);
  }

  // Get audio file path from command line argument or find one
  const audioFilePath = process.argv[2] || await findTestAudioFile();

  if (audioFilePath) {
    // Test with actual file upload
    const sessionId = await testAudioFileUpload(audioFilePath);
    
    if (sessionId) {
      logSection('Next Steps');
      log('✅ Audio upload successful!', 'green');
      log('\n📋 You can check the session status:', 'cyan');
      log(`   GET ${API_URL}/translation/${sessionId}/status`, 'cyan');
      log('\n   Or run:', 'cyan');
      log('   node scripts/test-orchestration-api.js', 'cyan');
    }
  } else {
    // Show alternative method
    await testWithBase64Audio();
  }

  logSection('Test Summary');
  log('✅ Tests completed!', 'green');
  log('\n💡 Tips:', 'yellow');
  log('   - Use short audio files (5-10 seconds) for faster testing', 'yellow');
  log('   - Supported formats: MP3, WAV, M4A, OGG', 'yellow');
  log('   - Maximum file size: 10MB', 'yellow');
  log('   - Check server logs for orchestration decisions', 'yellow');
  log('\n');
}

// Run tests
runTests().catch((error) => {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});



