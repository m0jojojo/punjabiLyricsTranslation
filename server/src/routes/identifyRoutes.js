const express = require('express');
const router = express.Router();
const identifyController = require('../controllers/identifyController');
const { uploadAudio, validateAudioUpload } = require('../middleware/audioValidation');

/**
 * POST /api/identify/audio
 * Identify song from uploaded audio file
 */
router.post('/audio', uploadAudio, validateAudioUpload, identifyController.identifyAudio);

/**
 * GET /api/identify/song/:id
 * Get song by ID
 */
router.get('/song/:id', identifyController.getSongById);

/**
 * GET /api/identify/songs
 * Search songs by title or artist
 * Query params: q (search query), limit (max results, default 10)
 */
router.get('/songs', identifyController.searchSongs);

module.exports = router;

