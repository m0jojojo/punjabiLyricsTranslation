require('dotenv').config();
const spotifyService = require('../src/services/spotify.service');

console.log('=== Spotify OAuth Configuration Test ===\n');

// Check environment variables
console.log('Environment Variables:');
console.log('  SPOTIFY_CLIENT_ID:', process.env.SPOTIFY_CLIENT_ID ? '✅ Set' : '❌ Not set');
console.log('  SPOTIFY_CLIENT_SECRET:', process.env.SPOTIFY_CLIENT_SECRET ? '✅ Set' : '❌ Not set');
console.log('  SPOTIFY_REDIRECT_URI:', process.env.SPOTIFY_REDIRECT_URI || '⚠️  Using default: http://127.0.0.1:3001/api/auth/spotify/callback');
console.log('  CLIENT_URL:', process.env.CLIENT_URL || '⚠️  Using default: http://localhost:3000');
console.log('');

// Generate OAuth URL
try {
  const authUrl = spotifyService.getAuthUrl();
  console.log('✅ OAuth URL Generated Successfully!\n');
  console.log('Authorization URL:');
  console.log(authUrl);
  console.log('');
  
  // Parse and display URL components
  const url = new URL(authUrl);
  console.log('URL Components:');
  console.log('  Base URL:', url.origin + url.pathname);
  console.log('  Client ID:', url.searchParams.get('client_id'));
  console.log('  Redirect URI:', url.searchParams.get('redirect_uri'));
  console.log('  Scope:', url.searchParams.get('scope'));
  console.log('');
  
  // Verify redirect URI
  const redirectUri = url.searchParams.get('redirect_uri');
  console.log('⚠️  IMPORTANT: Make sure this redirect URI is added in Spotify Dashboard:');
  console.log('   ' + redirectUri);
  console.log('');
  console.log('⚠️  NOTE: Spotify does NOT allow "localhost" - must use 127.0.0.1');
  console.log('   See: https://developer.spotify.com/documentation/web-api/concepts/redirect_uri');
  console.log('');
  console.log('Steps:');
  console.log('1. Go to: https://developer.spotify.com/dashboard');
  console.log('2. Select your app');
  console.log('3. Click "Edit Settings"');
  console.log('4. Under "Redirect URIs", add: ' + redirectUri);
  console.log('5. Click "Add" then "Save"');
  console.log('');
  console.log('Test URL (open in browser):');
  console.log('   http://localhost:3001/api/auth/spotify/login');
  
} catch (error) {
  console.error('❌ Error generating OAuth URL:', error.message);
  console.error('');
  console.error('Make sure SPOTIFY_CLIENT_ID is set in .env file');
  process.exit(1);
}

