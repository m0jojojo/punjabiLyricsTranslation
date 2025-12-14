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

/**
 * @route   POST /api/song/:spotifyId/generate-from-lyrics
 * @desc    Generate song segments from lyrics with timestamps
 * @access  Public
 */
router.post('/:spotifyId/generate-from-lyrics', songController.generateFromLyrics);

/**
 * @route   POST /api/song/:spotifyId/translate
 * @desc    Translate song segments using OpenAI
 * @access  Public
 */
router.post('/:spotifyId/translate', songController.translateSegments);

module.exports = router;

