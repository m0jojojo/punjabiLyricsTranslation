const express = require('express');
const {
  spotifyLogin,
  spotifyCallback,
  getCurrentSession,
  refreshToken,
} = require('../controllers/spotifyController');

const router = express.Router();

// Spotify OAuth login - redirects to Spotify
router.get('/login', spotifyLogin);

// Spotify OAuth callback - handles redirect from Spotify
router.get('/callback', spotifyCallback);

// Get current user session
router.get('/session/:spotifyId', getCurrentSession);

// Refresh access token
router.post('/refresh/:spotifyId', refreshToken);

module.exports = router;

