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
      if (audioBuffer && audioBuffer.length > 0) {
        console.log(`📊 Attempting audio identification (buffer size: ${audioBuffer.length} bytes)`);
        const result = await this.handleAudioIdentificationPath(audioBuffer, session);
        if (result) {
          session.status = 'completed';
          session.mode = result.mode;
          session.segments = result.segments || [];
          return {
            sessionId,
            mode: result.mode,
            segments: result.segments || [],
            cached: result.cached || false,
            identified: result.identified || false,
            identificationSource: result.identificationSource || null,
          };
        }
        // If identification didn't return a result, continue to mic mode fallback
        console.log(`⚠️  Audio identification did not return segments, falling back to mic mode`);
      }

      // Path 3: Fallback to mic mode
      console.log(`⚠️  No Spotify ID or audio provided, falling back to mic mode`);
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
        console.log(`⚠️  Song not found in database, trying Spotify API...`);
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
      console.log(`⚠️  No segments found, lyrics translation not implemented yet`);
      console.log(`   Falling back to mic mode for real-time translation`);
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
      console.log(`📊 Path 2: Audio identification mode`);

      // Step 1: Check if fingerprinting is available
      const fpcalcAvailable = await fingerprintService.checkFpcalcAvailable();
      if (!fpcalcAvailable) {
        console.log(`⚠️  Fingerprinting service not available (fpcalc not installed)`);
        console.log(`   Falling back to mic mode`);
        return null;
      }

      // Step 2: Identify the song using fingerprinting
      // Determine audio format from buffer or default to mp3
      // For now, we'll try mp3 first (most common format)
      const audioFormat = 'mp3'; // Could be enhanced to detect format from buffer
      console.log(`🔍 Identifying song from audio fingerprint (format: ${audioFormat})...`);
      const identifyResult = await fingerprintService.identifySong(audioBuffer, audioFormat);

      if (!identifyResult || !identifyResult.match) {
        console.log(`⚠️  Song could not be identified from audio`);
        console.log(`   Falling back to mic mode`);
        return null;
      }

      console.log(`✅ Song identified: "${identifyResult.song.title}" by ${identifyResult.song.artist}`);
      console.log(`   Spotify ID: ${identifyResult.song.spotifyId || 'none'}`);
      console.log(`   Source: ${identifyResult.source}`);
      console.log(`   AcoustID Score: ${identifyResult.acoustidScore || 'N/A'}`);

      // Check if this is a partial match (Unknown title/artist from AcoustID)
      const isPartialMatch = identifyResult.song.title?.includes('Unknown') || 
                             identifyResult.song.artist?.includes('Unknown');
      
      if (isPartialMatch) {
        console.log(`ℹ️  Partial match: AcoustID found fingerprint but metadata incomplete`);
        console.log(`   This is normal - AcoustID may have fingerprint without full metadata`);
      }

      // Step 3: If song has Spotify ID, follow Spotify path
      if (identifyResult.song.spotifyId) {
        console.log(`🔄 Following Spotify path with identified Spotify ID...`);
        const spotifyResult = await this.handleSpotifyPath(identifyResult.song.spotifyId, session);
        if (spotifyResult) {
          // Add identification metadata
          spotifyResult.identified = true;
          spotifyResult.identificationSource = identifyResult.source;
          spotifyResult.acoustidScore = identifyResult.acoustidScore;
          return spotifyResult;
        }
      }

      // Step 4: If song found but no Spotify ID, check if it has segments
      if (identifyResult.song.segments && identifyResult.song.segments.length > 0) {
        console.log(`✅ Found segments in identified song (${identifyResult.song.segments.length} segments)`);
        // Cache them if we have a spotifyId or song ID
        const songId = identifyResult.song.spotifyId || identifyResult.song._id?.toString();
        if (songId && cacheService.isReady()) {
          await cacheService.setSongSegments(songId, identifyResult.song.segments);
        }
        session.mode = 'audio_identified';
        return {
          mode: 'audio_identified',
          segments: identifyResult.song.segments,
          cached: false,
          identified: true,
          identificationSource: identifyResult.source,
          acoustidScore: identifyResult.acoustidScore,
        };
      }

      // Step 5: Song identified but no segments - fallback to mic mode
      // This is expected when AcoustID has fingerprint but no metadata/segments
      if (isPartialMatch) {
        console.log(`ℹ️  Song identified by fingerprint but no metadata/segments available`);
        console.log(`   AcoustID matched the audio but doesn't have song details`);
        console.log(`   Falling back to mic mode for real-time translation`);
      } else {
        console.log(`⚠️  Song identified but no segments available`);
        console.log(`   Falling back to mic mode for real-time translation`);
      }
      return null;
    } catch (error) {
      console.error(`❌ Audio identification path error: ${error.message}`);
      // Don't throw - gracefully fallback to mic mode
      return null;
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

