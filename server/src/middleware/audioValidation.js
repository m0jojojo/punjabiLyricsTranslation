const multer = require('multer');
const path = require('path');

// Configure multer for memory storage (we'll process the buffer directly)
const storage = multer.memoryStorage();

// File filter for audio files
const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/x-wav',
    'audio/ogg',
    'audio/webm',
    'audio/mp4',
    'audio/x-m4a',
    'audio/flac',
  ];

  const allowedExtensions = ['.mp3', '.wav', '.ogg', '.webm', '.m4a', '.flac'];

  // Check MIME type
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
    return;
  }

  // Check file extension as fallback
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
    return;
  }

  cb(
    new Error(
      `Invalid file type. Allowed types: ${allowedExtensions.join(', ')}`
    ),
    false
  );
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

/**
 * Middleware to validate audio file upload
 * Validates file size, format, and duration
 */
const validateAudioUpload = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'No audio file provided. Please upload an audio file.',
    });
  }

  // File size validation (already handled by multer, but double-check)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (req.file.size > maxSize) {
    return res.status(400).json({
      error: 'Bad Request',
      message: `File size exceeds maximum of ${maxSize / 1024 / 1024}MB`,
    });
  }

  // Additional validation can be added here (e.g., duration check)
  // For now, we'll let the fingerprint service handle duration validation

  next();
};

/**
 * Multer middleware for single file upload
 * Field name: 'audio'
 */
const uploadAudio = upload.single('audio');

module.exports = {
  uploadAudio,
  validateAudioUpload,
};

