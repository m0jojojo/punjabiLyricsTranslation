/**
 * Test script for Socket.IO connection
 * Tests server Socket.IO functionality
 */

const { io } = require('socket.io-client');

const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3001';

console.log('🧪 Testing Socket.IO Connection');
console.log(`Server URL: ${SERVER_URL}`);
console.log('');

const socket = io(SERVER_URL, {
  transports: ['websocket', 'polling'],
  reconnection: true,
});

let testResults = {
  connected: false,
  audioStart: false,
  audioChunk: false,
  audioEnd: false,
  errors: [],
};

// Connection events
socket.on('connect', () => {
  console.log('✅ Socket connected:', socket.id);
  testResults.connected = true;

  // Test 1: Start audio session
  console.log('\n--- Test 1: Start Audio Session ---');
  socket.emit('audio:start', {
    sampleRate: 16000,
    channels: 1,
    language: 'punjabi',
  });
});

socket.on('audio:started', (data) => {
  console.log('✅ Audio session started:', data);
  testResults.audioStart = true;

  // Test 2: Send audio chunk
  console.log('\n--- Test 2: Send Audio Chunk ---');
  const testAudioData = new ArrayBuffer(1024); // Mock audio data
  socket.emit('audio_chunk', {
    data: Buffer.from(testAudioData),
    timestamp: Date.now(),
    duration: 1000,
    sampleRate: 16000,
    channels: 1,
  });
});

socket.on('audio_chunk:received', (data) => {
  console.log('✅ Audio chunk received by server:', data);
  testResults.audioChunk = true;

  // Test 3: End audio session
  console.log('\n--- Test 3: End Audio Session ---');
  socket.emit('audio:end', {});
});

socket.on('audio:ended', (data) => {
  console.log('✅ Audio session ended:', data);
  testResults.audioEnd = true;

  // Test 4: Check for new segment (placeholder from Phase 5.2)
  console.log('\n--- Test 4: Check for Translation Events ---');
  console.log('Waiting for translation events...');
  setTimeout(() => {
    printResults();
    socket.disconnect();
    process.exit(0);
  }, 2000);
});

socket.on('new_segment', (data) => {
  console.log('✅ New segment received:', data);
});

socket.on('translation:error', (error) => {
  console.log('⚠️  Translation error:', error);
  testResults.errors.push(error);
});

socket.on('disconnect', (reason) => {
  console.log('❌ Socket disconnected:', reason);
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
  testResults.errors.push({ type: 'connection', message: error.message });
  printResults();
  process.exit(1);
});

// Timeout after 10 seconds
setTimeout(() => {
  if (!testResults.connected) {
    console.error('❌ Connection timeout');
    printResults();
    process.exit(1);
  }
}, 10000);

function printResults() {
  console.log('\n=== Test Results ===');
  console.log(`Connection: ${testResults.connected ? '✅ Pass' : '❌ Fail'}`);
  console.log(`Audio Start: ${testResults.audioStart ? '✅ Pass' : '❌ Fail'}`);
  console.log(`Audio Chunk: ${testResults.audioChunk ? '✅ Pass' : '❌ Fail'}`);
  console.log(`Audio End: ${testResults.audioEnd ? '✅ Pass' : '❌ Fail'}`);

  if (testResults.errors.length > 0) {
    console.log('\n⚠️  Errors:');
    testResults.errors.forEach((err) => {
      console.log(`   - ${err.type || 'Unknown'}: ${err.message || err}`);
    });
  }

  const allPassed =
    testResults.connected &&
    testResults.audioStart &&
    testResults.audioChunk &&
    testResults.audioEnd;

  console.log(`\n${allPassed ? '✅ All tests passed!' : '❌ Some tests failed'}`);
}

