/**
 * Orchestration Routes
 * Routes for translation orchestration
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const { body } = require('express-validator');
const orchestrationController = require('../controllers/orchestrationController');

// Configure multer for audio file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'), false);
    }
  },
});

/**
 * @route   POST /api/start-translation
 * @desc    Start translation orchestration
 * @access  Public
 */
router.post(
  '/start-translation',
  upload.single('audio'), // Handle audio file upload
  [
    body('spotifyId')
      .optional()
      .isString()
      .withMessage('Spotify ID must be a string'),
    body('audioBuffer')
      .optional()
      .isString()
      .withMessage('Audio buffer must be a base64 string'),
    body('userId')
      .optional()
      .isString()
      .withMessage('User ID must be a string'),
  ],
  orchestrationController.startTranslation
);

/**
 * @route   GET /api/translation/:sessionId/status
 * @desc    Get translation session status
 * @access  Public
 */
router.get(
  '/translation/:sessionId/status',
  orchestrationController.getTranslationStatus
);

/**
 * @route   GET /api/translation/sessions
 * @desc    Get all active translation sessions
 * @access  Public (should be admin only)
 */
router.get(
  '/translation/sessions',
  orchestrationController.getAllSessions
);

module.exports = router;



