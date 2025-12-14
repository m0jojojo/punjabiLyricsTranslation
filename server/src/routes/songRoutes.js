const express = require('express');
const router = express.Router();
const songController = require('../controllers/songController');

/**
 * @route   GET /api/song/:spotifyId
 * @desc    Get track metadata by Spotify ID
 * @access  Public (but spotifyUserId query param required for Spotify API fetch)
 */
router.get('/:spotifyId', songController.getTrackMetadata);

/**
 * @route   GET /api/song/:spotifyId/segments
 * @desc    Get song segments by Spotify ID
 * @access  Public
 */
router.get('/:spotifyId/segments', songController.getSongSegments);

module.exports = router;

