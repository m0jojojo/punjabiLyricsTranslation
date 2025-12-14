const Song = require('../models/Song');
const UserSession = require('../models/UserSession');
const spotifyService = require('../services/spotify.service');
const cache = require('../services/cache.service');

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

module.exports = {
  getTrackMetadata,
  getSongSegments,
};

