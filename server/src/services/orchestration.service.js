/**
 * Orchestration Service
 * Decision engine for routing translation requests to appropriate mode
 * Implements fallback chain: Spotify → Cache → Lyrics → Mic
 */

const cacheService = require('./cache.service');
const spotifyService = require('./spotify.service');
const translationService = require('./translation.service');
const fingerprintService = require('./fingerprint.service');
const Song = require('../models/Song');

class OrchestrationService {
  constructor() {
    this.translationSessions = new Map(); // Track active translation sessions
  }

  /**
   * Start translation orchestration
   * Decision flow:
   * 1. Check if Spotify ID provided → try Spotify mode
   * 2. Check cache for existing segments
   * 3. If cached, return immediately
   * 4. If not cached, try to get lyrics from Spotify
   * 5. If lyrics available, translate and cache
   * 6. If no lyrics, fall back to mic mode
   * 7. If no Spotify ID, try audio identification
   * 8. If identification fails, use mic mode
   * 
   * @param {Object} options - Translation options
   * @param {string} options.spotifyId - Spotify track ID (optional)
   * @param {Buffer} options.audioBuffer - Audio file buffer (optional)
   * @param {string} options.userId - User ID (optional)
   * @param {Object} options.sessionData - Session metadata (optional)
   * @returns {Promise<Object>} Translation result with mode used and segments
   */
  async startTranslation(options = {}) {
    const {
      spotifyId = null,
      audioBuffer = null,
      userId = null,
      sessionData = {},
    } = options;

    const sessionId = this.generateSessionId();
    const session = {
      id: sessionId,
      spotifyId,
      userId,
      status: 'processing',
      mode: null,
      startedAt: Date.now(),
      segments: [],
      error: null,
      ...sessionData,
    };

    this.translationSessions.set(sessionId, session);

    try {
      console.log(`🔄 Starting translation orchestration (session: ${sessionId})`);
      console.log(`   Spotify ID: ${spotifyId || 'none'}`);
      console.log(`   Audio buffer: ${audioBuffer ? `${audioBuffer.length} bytes` : 'none'}`);

      // Path 1: Spotify ID provided
      if (spotifyId) {
        const result = await this.handleSpotifyPath(spotifyId, session);
        if (result) {
          session.status = 'completed';
          session.mode = result.mode;
          session.segments = result.segments;
          return {
            sessionId,
            mode: result.mode,
            segments: result.segments,
            cached: result.cached || false,
          };
        }
      }

      // Path 2: Audio buffer provided (try identification)
      if (audioBuffer) {
        const result = await this.handleAudioIdentificationPath(audioBuffer, session);
        if (result) {
          session.status = 'completed';
          session.mode = result.mode;
          session.segments = result.segments;
          return {
            sessionId,
            mode: result.mode,
            segments: result.segments,
            cached: result.cached || false,
          };
        }
      }

      // Path 3: Fallback to mic mode
      console.log('⚠️  No Spotify ID or audio provided, falling back to mic mode');
      session.status = 'pending_mic';
      session.mode = 'mic';
      return {
        sessionId,
        mode: 'mic',
        segments: [],
        requiresMic: true,
        message: 'Please use microphone mode for real-time translation',
      };
    } catch (error) {
      console.error(`❌ Orchestration error: ${error.message}`);
      session.status = 'error';
      session.error = error.message;
      throw error;
    }
  }

  /**
   * Handle Spotify path: Check cache → Get lyrics → Translate
   * @param {string} spotifyId - Spotify track ID
   * @param {Object} session - Session object
   * @returns {Promise<Object|null>} Translation result or null if should fallback
   */
  async handleSpotifyPath(spotifyId, session) {
    try {
      console.log(`📊 Path 1: Spotify mode (ID: ${spotifyId})`);

      // Step 1: Check cache first
      if (cacheService.isReady()) {
        const cachedSegments = await cacheService.getSongSegments(spotifyId);
        if (cachedSegments && cachedSegments.length > 0) {
          console.log(`✅ Found cached segments (${cachedSegments.length} segments)`);
          session.mode = 'spotify_cached';
          return {
            mode: 'spotify_cached',
            segments: cachedSegments,
            cached: true,
          };
        }
      }

      // Step 2: Get song from database
      let song = await Song.findOne({ spotifyId });
      if (!song) {
        console.log('⚠️  Song not found in database, trying Spotify API...');
        // Try to get from Spotify API (would need access token)
        // For now, return null to fallback
        return null;
      }

      // Step 3: Check if song has segments already
      if (song.segments && song.segments.length > 0) {
        console.log(`✅ Found segments in database (${song.segments.length} segments)`);
        // Cache them for future use
        if (cacheService.isReady()) {
          await cacheService.setSongSegments(spotifyId, song.segments);
        }
        session.mode = 'spotify_database';
        return {
          mode: 'spotify_database',
          segments: song.segments,
          cached: false,
        };
      }

      // Step 4: Check if song has lyrics (from Spotify)
      // Note: This would require Spotify lyrics API integration
      // For now, if no segments exist, fall back to mic mode
      console.log('⚠️  No segments found, lyrics translation not implemented yet');
      console.log('   Falling back to mic mode for real-time translation');
      return null;
    } catch (error) {
      console.error(`❌ Spotify path error: ${error.message}`);
      return null; // Fallback to next path
    }
  }

  /**
   * Handle audio identification path: Identify → Check cache → Mic
   * @param {Buffer} audioBuffer - Audio file buffer
   * @param {Object} session - Session object
   * @returns {Promise<Object|null>} Translation result or null if should fallback
   */
  async handleAudioIdentificationPath(audioBuffer, session) {
    try {
      console.log('📊 Path 2: Audio identification mode');
      if (!audioBuffer || !audioBuffer.length) {
        console.log('⚠️  No audio buffer provided to audio identification path');
        return null;
      }

      // For now, assume MP3 input when called from orchestration upload endpoint.
      // This can be extended later to detect/accept different formats.
      const format = 'mp3';
      console.log(`🔍 Identifying song from audio fingerprint (format: ${format})...`);

      const identification = await fingerprintService.identifySong(audioBuffer, format);

      if (!identification || !identification.match || !identification.song) {
        console.log('⚠️  Song could not be identified from audio');
        return null;
      }

      const { song, source, acoustidScore } = identification;

      console.log(
        `✅ Song identified: "${song.title}" by ${song.artist} (source: ${source || 'unknown'})`
      );

      // Attach basic song metadata to the session for debugging / future UI
      session.identifiedSong = {
        id: song._id,
        title: song.title,
        artist: song.artist,
        source: source || 'unknown',
        acoustidScore: typeof acoustidScore === 'number' ? acoustidScore : null,
      };

      // If we already have segments for this song, return them so the client can
      // display structured translations instead of falling back to pure mic mode.
      if (song.segments && song.segments.length > 0) {
        console.log(
          `✅ Song has ${song.segments.length} segment(s) stored in database, returning structured segments`
        );

        // Cache segments for faster future lookups. Prefer Spotify ID if present;
        // otherwise, fall back to MongoDB _id as the cache key.
        const cacheKey = song.spotifyId || song._id.toString();
        if (cacheService.isReady()) {
          await cacheService.setSongSegments(cacheKey, song.segments);
        }

        return {
          mode: 'audio_identification_segments',
          segments: song.segments,
          cached: false,
          songId: song._id.toString(),
          source: 'audio_identification',
        };
      }

      // No segments yet – we still return null so the caller falls back to mic mode,
      // but we keep the identifiedSong metadata on the session for observability.
      console.log(
        '⚠️  Song identified but no segments available. Falling back to mic mode for real-time translation.'
      );
      return null;
    } catch (error) {
      console.error(`❌ Audio identification path error: ${error.message}`);
      return null; // Fallback to mic mode
    }
  }

  /**
   * Get translation session status
   * @param {string} sessionId - Session ID
   * @returns {Object|null} Session status or null if not found
   */
  getSessionStatus(sessionId) {
    const session = this.translationSessions.get(sessionId);
    if (!session) {
      return null;
    }

    return {
      id: session.id,
      status: session.status,
      mode: session.mode,
      startedAt: session.startedAt,
      segmentsCount: session.segments?.length || 0,
      error: session.error,
      progress: this.calculateProgress(session),
    };
  }

  /**
   * Calculate progress percentage for a session
   * @param {Object} session - Session object
   * @returns {number} Progress percentage (0-100)
   */
  calculateProgress(session) {
    if (session.status === 'completed') {
      return 100;
    }
    if (session.status === 'error') {
      return 0;
    }
    if (session.status === 'processing') {
      // Estimate based on mode
      if (session.mode === 'spotify_cached') {
        return 100; // Instant
      }
      if (session.mode === 'spotify_database') {
        return 100; // Instant
      }
      // For translation in progress, estimate based on segments
      return Math.min((session.segments?.length || 0) * 10, 90);
    }
    return 0;
  }

  /**
   * Generate unique session ID
   * @returns {string} Session ID
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clean up old sessions (older than 1 hour)
   */
  cleanupOldSessions() {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    for (const [sessionId, session] of this.translationSessions.entries()) {
      if (session.startedAt < oneHourAgo) {
        this.translationSessions.delete(sessionId);
        console.log(`🗑️  Cleaned up old session: ${sessionId}`);
      }
    }
  }

  /**
   * Get all active sessions
   * @returns {Array<Object>} Array of session statuses
   */
  getAllSessions() {
    return Array.from(this.translationSessions.values()).map((session) =>
      this.getSessionStatus(session.id)
    );
  }
}

// Run cleanup every 30 minutes
const orchestrationService = new OrchestrationService();
setInterval(() => {
  orchestrationService.cleanupOldSessions();
}, 30 * 60 * 1000);

module.exports = orchestrationService;



