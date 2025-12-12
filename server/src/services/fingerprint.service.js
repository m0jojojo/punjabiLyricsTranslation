const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const axios = require('axios');
const Song = require('../models/Song');

const execAsync = promisify(exec);

class FingerprintService {
  constructor() {
    this.acoustidApiKey = process.env.ACOUSTID_API_KEY;
    this.acoustidBaseUrl = 'https://api.acoustid.org/v2/lookup';
    this.tempDir = os.tmpdir();
    // Allow custom fpcalc path via environment variable
    // Default: try 'fpcalc' in PATH, fallback to common Windows location
    this.fpcalcPath = process.env.FPCALC_PATH || 'fpcalc';
  }

  /**
   * Generate audio fingerprint using Chromaprint
   * @param {Buffer} audioBuffer - Audio file buffer
   * @param {string} format - Audio format (mp3, wav, etc.)
   * @returns {Promise<string>} Fingerprint hash
   */
  async generateFingerprint(audioBuffer, format = 'mp3') {
    try {
      // Create temporary file
      const tempFilePath = path.join(
        this.tempDir,
        `audio_${Date.now()}_${Math.random().toString(36).substring(7)}.${format}`
      );

      // Write buffer to temp file
      await fs.writeFile(tempFilePath, audioBuffer);

      try {
        // Use fpcalc (Chromaprint CLI) to generate fingerprint
        // Note: fpcalc must be installed on the system
        // For Windows: Download from https://acoustid.org/chromaprint
        // Can set FPCALC_PATH environment variable for custom location
        const { stdout } = await execAsync(
          `"${this.fpcalcPath}" -raw "${tempFilePath}"`
        );

        // Parse fingerprint from output
        // Format: DURATION=123 FINGERPRINT=...
        const fingerprintMatch = stdout.match(/FINGERPRINT=([^\n\r]+)/);
        const durationMatch = stdout.match(/DURATION=(\d+)/);

        if (!fingerprintMatch) {
          throw new Error('Failed to generate fingerprint');
        }

        // Get fingerprint string (comma-separated numbers)
        let fingerprint = fingerprintMatch[1].trim();
        
        // AcoustID API expects clean fingerprint format
        // Remove any whitespace, newlines, or extra characters
        fingerprint = fingerprint.replace(/\s+/g, ''); // Remove all whitespace
        
        const duration = durationMatch ? parseInt(durationMatch[1], 10) : null;
        
        // Validate fingerprint format (should be comma-separated numbers)
        if (!/^\d+(,\d+)*$/.test(fingerprint)) {
          throw new Error(`Invalid fingerprint format: ${fingerprint.substring(0, 50)}...`);
        }

        // Clean up temp file
        await fs.unlink(tempFilePath).catch(() => {});

        return {
          fingerprint,
          duration,
        };
      } catch (error) {
        // Clean up temp file on error
        await fs.unlink(tempFilePath).catch(() => {});
        throw error;
      }
    } catch (error) {
      if (error.message.includes('fpcalc') || error.message.includes('not found')) {
        throw new Error(
          'fpcalc (Chromaprint) not found. Please install Chromaprint:\n' +
          '  Windows: Download from https://acoustid.org/chromaprint\n' +
          '  macOS: brew install chromaprint\n' +
          '  Linux: apt-get install chromaprint-tools'
        );
      }
      throw error;
    }
  }

  /**
   * Lookup song using AcoustID API
   * @param {string} fingerprint - Chromaprint fingerprint
   * @param {number} duration - Audio duration in seconds
   * @returns {Promise<Object|null>} Song metadata or null if not found
   */
  async lookupSong(fingerprint, duration) {
    if (!this.acoustidApiKey) {
      console.warn('⚠️  ACOUSTID_API_KEY not set. Skipping AcoustID lookup.');
      return null;
    }

    try {
      const response = await axios.get(this.acoustidBaseUrl, {
        params: {
          client: this.acoustidApiKey,
          fingerprint: fingerprint,
          duration: duration,
          meta: 'recordings+releasegroups+releases+tracks',
        },
        timeout: 10000, // 10 second timeout
      });

      if (response.data.status !== 'ok') {
        console.warn('AcoustID API error:', response.data.error?.message);
        return null;
      }

      const results = response.data.results || [];

      if (results.length === 0) {
        return null;
      }

      // Get the best match (highest score)
      const bestMatch = results.reduce((best, current) => {
        return current.score > (best?.score || 0) ? current : best;
      }, results[0]);

      // Extract song metadata from AcoustID response
      const recording = bestMatch.recordings?.[0];
      if (!recording) {
        return null;
      }

      // Get track info
      const track = recording.tracks?.[0];
      const release = track?.releases?.[0];
      const releaseGroup = release?.releasegroups?.[0];

      // Map AcoustID data to our Song model format
      const songData = {
        title: recording.title || 'Unknown',
        artist: recording.artists?.[0]?.name || 'Unknown Artist',
        duration_ms: duration ? duration * 1000 : null,
        language: 'punjabi', // Default, can be updated later
        fingerprintIds: [bestMatch.id], // Store AcoustID record ID
        // Additional metadata if available
        album: releaseGroup?.title,
        releaseDate: release?.date ? new Date(release.date) : null,
      };

      return {
        songData,
        acoustidId: bestMatch.id,
        score: bestMatch.score,
        recordings: recording,
      };
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        console.error('AcoustID API timeout');
      } else if (error.response) {
        console.error('AcoustID API error:', error.response.status, error.response.data);
      } else {
        console.error('AcoustID lookup error:', error.message);
      }
      return null;
    }
  }

  /**
   * Identify song from audio buffer
   * @param {Buffer} audioBuffer - Audio file buffer
   * @param {string} format - Audio format
   * @returns {Promise<Object>} Identification result
   */
  async identifySong(audioBuffer, format = 'mp3') {
    try {
      // Generate fingerprint
      const { fingerprint, duration } = await this.generateFingerprint(audioBuffer, format);

      // Lookup in database first by fingerprint
      const existingSong = await Song.findOne({
        fingerprintIds: { $in: [fingerprint] },
      });

      if (existingSong) {
        return {
          song: existingSong,
          match: true,
          source: 'database',
        };
      }

      // Lookup via AcoustID
      const lookupResult = await this.lookupSong(fingerprint, duration);

      if (!lookupResult) {
        return {
          song: null,
          match: false,
          source: 'none',
          fingerprint,
        };
      }

      // Check if song exists in database by title/artist
      let song = await Song.findOne({
        title: { $regex: new RegExp(lookupResult.songData.title, 'i') },
        artist: { $regex: new RegExp(lookupResult.songData.artist, 'i') },
      });

      if (song) {
        // Update existing song with fingerprint
        if (!song.fingerprintIds.includes(lookupResult.acoustidId)) {
          song.fingerprintIds.push(lookupResult.acoustidId);
          await song.save();
        }
        return {
          song,
          match: true,
          source: 'acoustid_database',
          acoustidScore: lookupResult.score,
        };
      }

      // Create new song from AcoustID data
      song = new Song({
        ...lookupResult.songData,
        fingerprintIds: [lookupResult.acoustidId],
      });

      await song.save();

      return {
        song,
        match: true,
        source: 'acoustid_new',
        acoustidScore: lookupResult.score,
      };
    } catch (error) {
      console.error('Song identification error:', error);
      throw error;
    }
  }

  /**
   * Check if fpcalc is available
   * @returns {Promise<boolean>}
   */
  async checkFpcalcAvailable() {
    try {
      await execAsync(`"${this.fpcalcPath}" -version`);
      return true;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new FingerprintService();

