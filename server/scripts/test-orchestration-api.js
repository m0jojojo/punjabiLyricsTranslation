/**
 * Test Orchestration API Endpoints
 * Tests the unified orchestration system
 */

const axios = require('axios');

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

async function testStartTranslationWithSpotifyId() {
  logSection('Test 1: Start Translation with Spotify ID');

  try {
    // Use a known Spotify ID (you can replace this with a real one)
    const spotifyId = '4uLU6hMCjMI75M1A2tKUQC'; // Example placeholder
    
    log(`📤 Sending POST /api/start-translation with spotifyId: ${spotifyId}`, 'blue');
    
    const response = await axios.post(`${API_URL}/start-translation`, {
      spotifyId,
    });

    log(`✅ Status: ${response.status}`, 'green');
    log('📦 Response:', 'blue');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data.success && response.data.data.sessionId) {
      return response.data.data.sessionId;
    }
    return null;
  } catch (error) {
    if (error.response) {
      log(`❌ Error: ${error.response.status} - ${error.response.statusText}`, 'red');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    } else {
      log(`❌ Error: ${error.message}`, 'red');
    }
    return null;
  }
}

async function testStartTranslationWithAudio() {
  logSection('Test 2: Start Translation with Audio File');

  try {
    // Note: This would require an actual audio file
    // For now, we'll just test the endpoint structure
    log('📤 Sending POST /api/start-translation with audio file', 'blue');
    log('⚠️  Note: Audio file upload test requires actual file', 'yellow');
    
    // This is a placeholder - in real test, you'd use FormData with actual file
    log('ℹ️  To test with audio file, use:', 'yellow');
    log(`   curl -X POST ${API_URL}/start-translation \\`, 'yellow');
    log('     -F "audio=@path/to/audio.mp3"', 'yellow');
    
    return null;
  } catch (error) {
    if (error.response) {
      log(`❌ Error: ${error.response.status} - ${error.response.statusText}`, 'red');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    } else {
      log(`❌ Error: ${error.message}`, 'red');
    }
    return null;
  }
}

async function testGetTranslationStatus(sessionId) {
  logSection('Test 3: Get Translation Status');

  if (!sessionId) {
    log('⚠️  No session ID available, skipping status check', 'yellow');
    return;
  }

  try {
    log(`📤 Sending GET /api/translation/${sessionId}/status`, 'blue');
    
    const response = await axios.get(`${API_URL}/translation/${sessionId}/status`);

    log(`✅ Status: ${response.status}`, 'green');
    log('📦 Response:', 'blue');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    if (error.response) {
      log(`❌ Error: ${error.response.status} - ${error.response.statusText}`, 'red');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    } else {
      log(`❌ Error: ${error.message}`, 'red');
    }
  }
}

async function testGetAllSessions() {
  logSection('Test 4: Get All Sessions');

  try {
    log('📤 Sending GET /api/translation/sessions', 'blue');
    
    const response = await axios.get(`${API_URL}/translation/sessions`);

    log(`✅ Status: ${response.status}`, 'green');
    log('📦 Response:', 'blue');
    console.log(JSON.stringify(response.data, null, 2));
    
    if (response.data.success && response.data.data) {
      log(`\n📊 Found ${response.data.count || 0} active session(s)`, 'cyan');
    }
  } catch (error) {
    if (error.response) {
      log(`❌ Error: ${error.response.status} - ${error.response.statusText}`, 'red');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    } else {
      log(`❌ Error: ${error.message}`, 'red');
    }
  }
}

async function testInvalidSessionId() {
  logSection('Test 5: Get Status with Invalid Session ID');

  try {
    const invalidSessionId = 'invalid_session_id_12345';
    log(`📤 Sending GET /api/translation/${invalidSessionId}/status`, 'blue');
    
    const response = await axios.get(`${API_URL}/translation/${invalidSessionId}/status`);

    log(`✅ Status: ${response.status}`, 'green');
    log('📦 Response:', 'blue');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (error) {
    if (error.response) {
      log(`✅ Expected error: ${error.response.status} - ${error.response.statusText}`, 'green');
      log(`📦 Response: ${JSON.stringify(error.response.data, null, 2)}`, 'blue');
    } else {
      log(`❌ Unexpected error: ${error.message}`, 'red');
    }
  }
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
      log('   Connection refused - Start the server first!', 'red');
    } else {
      log(`   Error: ${error.message}`, 'red');
    }
    return false;
  }
}

async function runAllTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('🧪 Orchestration API Test Suite', 'cyan');
  log('='.repeat(60) + '\n', 'cyan');

  // First check if server is running
  const serverRunning = await testHealthCheck();
  if (!serverRunning) {
    log('\n❌ Cannot run tests - server is not running', 'red');
    log('   Please start the server first: cd server && npm run dev', 'yellow');
    process.exit(1);
  }

  // Test 1: Start translation with Spotify ID
  const sessionId = await testStartTranslationWithSpotifyId();
  
  // Test 2: Start translation with audio (placeholder)
  await testStartTranslationWithAudio();
  
  // Test 3: Get translation status
  await testGetTranslationStatus(sessionId);
  
  // Test 4: Get all sessions
  await testGetAllSessions();
  
  // Test 5: Invalid session ID
  await testInvalidSessionId();

  logSection('Test Summary');
  log('✅ All tests completed!', 'green');
  log('\n📋 Test Results:', 'cyan');
  log('   - Test 1: Start translation with Spotify ID');
  log('   - Test 2: Start translation with audio (placeholder)');
  log('   - Test 3: Get translation status');
  log('   - Test 4: Get all sessions');
  log('   - Test 5: Invalid session ID handling');
  log('\n💡 Tips:', 'yellow');
  log(`   - Make sure the server is running on ${BASE_URL}`);
  log('   - Check server logs for orchestration decisions');
  log('   - Try different Spotify IDs to test different paths');
  log('\n');
}

// Run tests
runAllTests().catch((error) => {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  process.exit(1);
});



