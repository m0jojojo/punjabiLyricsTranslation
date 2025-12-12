const fingerprintService = require('../services/fingerprint.service');
const Song = require('../models/Song');

/**
 * Identify song from uploaded audio file
 * POST /api/identify/audio
 */
const identifyAudio = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'No audio file provided',
      });
    }

    const audioBuffer = req.file.buffer;
    const fileExtension = req.file.originalname.split('.').pop() || 'mp3';

    // Check if fpcalc is available
    const fpcalcAvailable = await fingerprintService.checkFpcalcAvailable();
    if (!fpcalcAvailable) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message:
          'Audio fingerprinting service is not available. Please install Chromaprint (fpcalc).',
        installInstructions: {
          windows:
            'Download from https://acoustid.org/chromaprint',
          macos: 'brew install chromaprint',
          linux: 'apt-get install chromaprint-tools',
        },
      });
    }

    // Identify song
    const result = await fingerprintService.identifySong(
      audioBuffer,
      fileExtension
    );

    if (!result.match) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Song could not be identified',
        match: false,
        fingerprint: result.fingerprint || null,
      });
    }

    // Return identified song
    res.status(200).json({
      success: true,
      song: {
        id: result.song._id,
        spotifyId: result.song.spotifyId,
        title: result.song.title,
        artist: result.song.artist,
        duration_ms: result.song.duration_ms,
        language: result.song.language,
        album: result.song.album,
        albumArt: result.song.albumArt,
        releaseDate: result.song.releaseDate,
        popularity: result.song.popularity,
        segments: result.song.segments || [],
      },
      match: true,
      source: result.source,
      acoustidScore: result.acoustidScore || null,
    });
  } catch (error) {
    console.error('Audio identification error:', error);

    // Handle specific errors
    if (error.message.includes('fpcalc') || error.message.includes('Chromaprint')) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: error.message,
      });
    }

    if (error.message.includes('timeout')) {
      return res.status(504).json({
        error: 'Gateway Timeout',
        message: 'AcoustID lookup timed out. Please try again.',
      });
    }

    // Generic error
    next(error);
  }
};

/**
 * Get song by ID
 * GET /api/identify/song/:id
 */
const getSongById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const song = await Song.findById(id);

    if (!song) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Song not found',
      });
    }

    res.status(200).json({
      success: true,
      song: {
        id: song._id,
        spotifyId: song.spotifyId,
        title: song.title,
        artist: song.artist,
        duration_ms: song.duration_ms,
        language: song.language,
        album: song.album,
        albumArt: song.albumArt,
        releaseDate: song.releaseDate,
        popularity: song.popularity,
        segments: song.segments || [],
        fingerprintIds: song.fingerprintIds || [],
      },
    });
  } catch (error) {
    console.error('Get song error:', error);
    next(error);
  }
};

/**
 * Search songs by title or artist
 * GET /api/identify/songs?q=query
 */
const searchSongs = async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Query parameter "q" is required',
      });
    }

    const searchLimit = Math.min(parseInt(limit, 10) || 10, 50); // Max 50 results

    const songs = await Song.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { artist: { $regex: q, $options: 'i' } },
      ],
    })
      .limit(searchLimit)
      .select('title artist duration_ms language album albumArt spotifyId')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: songs.length,
      songs: songs.map((song) => ({
        id: song._id,
        spotifyId: song.spotifyId,
        title: song.title,
        artist: song.artist,
        duration_ms: song.duration_ms,
        language: song.language,
        album: song.album,
        albumArt: song.albumArt,
      })),
    });
  } catch (error) {
    console.error('Search songs error:', error);
    next(error);
  }
};

module.exports = {
  identifyAudio,
  getSongById,
  searchSongs,
};

