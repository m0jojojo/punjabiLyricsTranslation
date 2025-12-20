/**
 * Orchestration Controller
 * Handles translation orchestration requests
 */

const orchestrationService = require('../services/orchestration.service');
const { validationResult } = require('express-validator');

/**
 * @route   POST /api/start-translation
 * @desc    Start translation orchestration
 * @access  Public (for now, can be protected later)
 */
const startTranslation = async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array(),
      });
    }

    const { spotifyId, audioBuffer, userId } = req.body;

    // Handle audio file upload if provided
    let audioData = null;
    if (req.file) {
      audioData = req.file.buffer;
    } else if (audioBuffer) {
      // If audio is sent as base64 string
      audioData = Buffer.from(audioBuffer, 'base64');
    }

    console.log('📥 Translation request received:');
    console.log(`   Spotify ID: ${spotifyId || 'none'}`);
    console.log(`   Audio: ${audioData ? `${audioData.length} bytes` : 'none'}`);
    console.log(`   User ID: ${userId || 'anonymous'}`);

    // Start orchestration
    const result = await orchestrationService.startTranslation({
      spotifyId,
      audioBuffer: audioData,
      userId,
      sessionData: {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      },
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('❌ Start translation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start translation',
      message: error.message,
    });
  }
};

/**
 * @route   GET /api/translation/:sessionId/status
 * @desc    Get translation session status
 * @access  Public
 */
const getTranslationStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const status = orchestrationService.getSessionStatus(sessionId);

    if (!status) {
      return res.status(404).json({
        success: false,
        error: 'Session not found',
      });
    }

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('❌ Get translation status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get translation status',
      message: error.message,
    });
  }
};

/**
 * @route   GET /api/translation/sessions
 * @desc    Get all active translation sessions
 * @access  Public (should be protected/admin only)
 */
const getAllSessions = async (req, res) => {
  try {
    const sessions = orchestrationService.getAllSessions();

    res.status(200).json({
      success: true,
      data: sessions,
      count: sessions.length,
    });
  } catch (error) {
    console.error('❌ Get all sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get sessions',
      message: error.message,
    });
  }
};

module.exports = {
  startTranslation,
  getTranslationStatus,
  getAllSessions,
};



