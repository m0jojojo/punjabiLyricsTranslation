const Song = require('../models/Song');
const UserSession = require('../models/UserSession');
const spotifyService = require('../services/spotify.service');
const cache = require('../services/cache.service');
const lyricsService = require('../services/lyrics.service');
const translationService = require('../services/translation.service');

/**
 * Get track metadata by Spotify ID
 * GET /api/song/:spotifyId
 */
const getTrackMetadata = async (req, res, next) => {
  try {
    const { spotifyId } = req.params;
    const { spotifyUserId } = req.query; // Optional: user's Spotify ID for token

    // Check cache first
    const cachedMetadata = await cache.getSongMetadata(spotifyId);
    if (cachedMetadata) {
      return res.status(200).json({
        success: true,
        song: cachedMetadata,
        cached: true,
      });
    }

    // Check database
    let song = await Song.findOne({ spotifyId });

    if (song) {
      // Cache the metadata
      await cache.setSongMetadata(spotifyId, {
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
      });

      return res.status(200).json({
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
        },
        cached: false,
      });
    }

    // If not in database, fetch from Spotify API (if user token provided)
    if (spotifyUserId) {
      const userSession = await UserSession.findOne({ spotifyId: spotifyUserId });

      if (!userSession) {
        return res.status(404).json({
          error: 'Not Found',
          message: 'User session not found. Please connect your Spotify account.',
        });
      }

      // Check if token is expired
      if (userSession.isTokenExpired()) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Token expired. Please reconnect your Spotify account.',
        });
      }

      try {
        // Fetch track from Spotify API
        const spotifyTrack = await spotifyService.getTrack(userSession.accessToken, spotifyId);

        // Create song entry in database
        song = new Song({
          spotifyId: spotifyTrack.id,
          title: spotifyTrack.name,
          artist: spotifyTrack.artists.map((a) => a.name).join(', '),
          duration_ms: spotifyTrack.duration_ms,
          language: 'other', // Will be determined later
          album: spotifyTrack.album?.name,
          albumArt: spotifyTrack.album?.images?.[0]?.url,
          releaseDate: spotifyTrack.album?.release_date ? new Date(spotifyTrack.album.release_date) : null,
          popularity: spotifyTrack.popularity,
        });

        await song.save();

        // Cache the metadata
        await cache.setSongMetadata(spotifyId, {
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
        });

        return res.status(200).json({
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
          },
          cached: false,
          source: 'spotify',
        });
      } catch (spotifyError) {
        console.error('Spotify API error:', spotifyError.message);
        return res.status(404).json({
          error: 'Not Found',
          message: 'Track not found in Spotify or unable to fetch.',
        });
      }
    }

    // No user token and not in database
    return res.status(404).json({
      error: 'Not Found',
      message: 'Track not found. Please provide spotifyUserId query parameter to fetch from Spotify.',
    });
  } catch (error) {
    console.error('Get track metadata error:', error);
    next(error);
  }
};

/**
 * Get song segments by Spotify ID
 * GET /api/song/:spotifyId/segments
 */
const getSongSegments = async (req, res, next) => {
  try {
    const { spotifyId } = req.params;

    // Check cache first
    const cachedSegments = await cache.getSongSegments(spotifyId);
    if (cachedSegments) {
      return res.status(200).json({
        success: true,
        segments: cachedSegments,
        cached: true,
      });
    }

    // Check database
    const song = await Song.findOne({ spotifyId });

    if (!song) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Song not found. Please fetch track metadata first.',
      });
    }

    if (!song.segments || song.segments.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No segments found for this song. Segments need to be generated first.',
      });
    }

    // Cache the segments
    await cache.setSongSegments(spotifyId, song.segments);

    return res.status(200).json({
      success: true,
      segments: song.segments,
      cached: false,
    });
  } catch (error) {
    console.error('Get song segments error:', error);
    next(error);
  }
};

/**
 * Generate segments from lyrics
 * POST /api/song/:spotifyId/generate-from-lyrics
 */
const generateFromLyrics = async (req, res, next) => {
  try {
    const { spotifyId } = req.params;
    const { lines, fillGaps = false } = req.body;

    // Validate request body
    if (!lines || !Array.isArray(lines)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Request body must include "lines" array with lyric data',
      });
    }

    // Validate lyric lines format
    const validation = lyricsService.validateLyricLines(lines);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid lyric lines format',
        errors: validation.errors,
      });
    }

    // Find or create song
    let song = await Song.findOne({ spotifyId });

    if (!song) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Song not found. Please fetch track metadata first.',
      });
    }

    // Parse lyrics to segments
    let segments;
    try {
      segments = lyricsService.parseLyricsToSegments(lines, spotifyId);
    } catch (parseError) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Failed to parse lyrics',
        details: parseError.message,
      });
    }

    // Check for overlaps (warning only)
    const overlaps = lyricsService.checkOverlaps(segments);
    if (overlaps.length > 0) {
      console.warn('⚠️  Overlapping segments detected:', overlaps);
    }

    // Fill gaps if requested
    if (fillGaps && song.duration_ms) {
      segments = lyricsService.fillGaps(segments, song.duration_ms);
    }

    // Update song with segments
    song.segments = segments;
    await song.save();

    // Clear cache to force refresh
    await cache.deleteSongSegments(spotifyId);

    // Cache the new segments
    await cache.setSongSegments(spotifyId, segments);

    return res.status(200).json({
      success: true,
      message: 'Segments generated successfully from lyrics',
      segmentsCount: segments.length,
      segments,
      warnings: overlaps.length > 0 ? overlaps : undefined,
    });
  } catch (error) {
    console.error('Generate from lyrics error:', error);
    next(error);
  }
};

/**
 * Translate segments for a song
 * POST /api/song/:spotifyId/translate
 */
const translateSegments = async (req, res, next) => {
  try {
    const { spotifyId } = req.params;
    const { translateAll = false, segmentIndices = [] } = req.body;

    // Check if translation service is available
    if (!translationService.isAvailable()) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Translation service is not available. Please configure OPENAI_API_KEY.',
      });
    }

    // Find song
    const song = await Song.findOne({ spotifyId });

    if (!song) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Song not found.',
      });
    }

    if (!song.segments || song.segments.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No segments found. Please generate segments from lyrics first.',
      });
    }

    // Determine which segments to translate
    let segmentsToTranslate;
    if (translateAll) {
      // Translate all segments
      segmentsToTranslate = [...song.segments];
    } else if (Array.isArray(segmentIndices) && segmentIndices.length > 0) {
      // Translate specific segments by index
      segmentsToTranslate = song.segments.filter((segment, index) =>
        segmentIndices.includes(index)
      );
    } else {
      // Default: translate all segments (they currently have Punjabi text as meaning)
      segmentsToTranslate = [...song.segments];
    }

    if (segmentsToTranslate.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No segments need translation',
        translatedCount: 0,
      });
    }

    // Translate segments
    console.log(`Translating ${segmentsToTranslate.length} segments...`);
    const punjabiTexts = segmentsToTranslate.map((s) => {
      // The meaning field currently contains the Punjabi text
      // We'll translate it and replace it with English
      return s.meaning || '';
    });
    
    const translationResults = await translationService.translateSegments(punjabiTexts, {
      batchSize: 5,
      delay: 1000,
    });

    // Update segments with translations
    let translatedCount = 0;
    segmentsToTranslate.forEach((segment, index) => {
      const translation = translationResults[index];
      if (translation) {
        segment.meaning = translation.meaning;
        segment.emotion = translation.emotion || segment.emotion;
        segment.context = translation.context || segment.context;
        translatedCount++;
      }
    });

    // Save updated song
    await song.save();

    // Clear cache to force refresh
    await cache.deleteSongSegments(spotifyId);

    // Cache the updated segments
    await cache.setSongSegments(spotifyId, song.segments);

    return res.status(200).json({
      success: true,
      message: 'Segments translated successfully',
      translatedCount,
      totalSegments: song.segments.length,
      segments: song.segments,
    });
  } catch (error) {
    console.error('Translate segments error:', error);
    
    if (error.message.includes('API key')) {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: error.message,
      });
    }
    
    if (error.message.includes('rate limit')) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: error.message,
      });
    }
    
    next(error);
  }
};

module.exports = {
  getTrackMetadata,
  getSongSegments,
  generateFromLyrics,
  translateSegments,
};

