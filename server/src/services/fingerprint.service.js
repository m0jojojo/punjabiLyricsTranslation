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
        // Note: AcoustID API requires COMPRESSED format, not raw format
        // For Windows: Download from https://acoustid.org/chromaprint
        // Can set FPCALC_PATH environment variable for custom location
        // Using -json flag to get both duration and compressed fingerprint
        const { stdout } = await execAsync(
          `"${this.fpcalcPath}" -json "${tempFilePath}"`
        );

        // Parse JSON output from fpcalc
        // Format: {"duration": 11.75, "fingerprint": "AQAASYmSSlS4wOOHe1NwJ4Z45IPbBFdeuI6ToiX6FE1UfGmDmI6hSwgz6kJLXQlOEbVjVDjKo31xo_nRbTeeI_7RBx6n4zuDXEp04WFwhYaPPsazZ0IsH9chXhdOHc80-LkQixkR_miuGT_-I4xyVM-D3Gge9IdWC9eOPNtR8kfDhajE4NOLM42F4wnSKz3-48G81MKdo7sR5jiTRcLLCXnzA4KMYcooQQ0gnAMnECJCEAEME0IhIAAQhgiAAEVAGIaAEwQBYhBhhBoAhACAMoAIMQZIZoYQBAA"}
        let fpcalcData;
        try {
          fpcalcData = JSON.parse(stdout);
        } catch (parseError) {
          console.error('Failed to parse fpcalc JSON output:', stdout.substring(0, 200));
          throw new Error('Failed to parse fingerprint output');
        }

        if (!fpcalcData.fingerprint || !fpcalcData.duration) {
          console.error('Invalid fpcalc output:', fpcalcData);
          throw new Error('Invalid fingerprint data from fpcalc');
        }

        // AcoustID expects compressed fingerprint (base64-like string)
        const fingerprint = fpcalcData.fingerprint.trim();
        // Duration should be rounded to nearest integer for AcoustID
        const duration = Math.round(fpcalcData.duration);

        // Validate fingerprint format (compressed format: base64-like string)
        if (!/^[A-Za-z0-9_-]+$/.test(fingerprint)) {
          console.error('Invalid compressed fingerprint format:', fingerprint.substring(0, 100));
          throw new Error(`Invalid compressed fingerprint format`);
        }

        // Log fingerprint info for debugging
        console.log(`✅ Generated compressed fingerprint: ${fingerprint.length} chars, duration: ${duration}s`);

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

    // Validate compressed fingerprint format before sending (base64-like string)
    if (!fingerprint || !/^[A-Za-z0-9_-]+$/.test(fingerprint)) {
      console.error('❌ Invalid compressed fingerprint format before AcoustID lookup:', fingerprint?.substring(0, 50));
      return null;
    }

    // AcoustID requires duration to be an integer
    const durationInt = Math.round(duration || 0);
    if (durationInt <= 0) {
      console.warn('⚠️  Invalid duration for AcoustID lookup:', duration);
      return null;
    }

    try {
      console.log(`🔍 Looking up in AcoustID: compressed fingerprint (${fingerprint.length} chars), ${durationInt}s duration`);
      console.log(`📤 Fingerprint preview (first 100 chars): ${fingerprint.substring(0, 100)}...`);
      console.log(`📤 Fingerprint preview (last 50 chars): ...${fingerprint.substring(fingerprint.length - 50)}`);
      
      const requestParams = {
        client: this.acoustidApiKey,
        fingerprint: fingerprint,
        duration: durationInt,
        meta: 'recordings+releasegroups+releases+tracks',
      };
      
      console.log(`📤 Request URL: ${this.acoustidBaseUrl}`);
      console.log(`📤 Request params: client=${this.acoustidApiKey?.substring(0, 10)}..., duration=${durationInt}, fingerprint length=${fingerprint.length}`);
      
      const response = await axios.get(this.acoustidBaseUrl, {
        params: requestParams,
        timeout: 10000, // 10 second timeout
      });

      if (response.data.status !== 'ok') {
        const errorData = response.data.error || {};
        console.error('❌ AcoustID API error:', {
          code: errorData.code,
          message: errorData.message,
          fullResponse: response.data
        });
        return null;
      }

      const results = response.data.results || [];

      if (results.length === 0) {
        console.log('ℹ️  AcoustID lookup: No matches found (song not in database)');
        return null;
      }

      console.log(`✅ AcoustID found ${results.length} potential match(es)`);

      // Get the best match (highest score)
      const bestMatch = results.reduce((best, current) => {
        return current.score > (best?.score || 0) ? current : best;
      }, results[0]);

      // Extract song metadata from AcoustID response
      let recording = bestMatch.recordings?.[0];
      
      // If no recording data in the response, try to fetch it using the record ID
      if (!recording && bestMatch.id) {
        console.log(`⚠️  No recording data in response, fetching details for record ID: ${bestMatch.id}`);
        try {
          // Try to get recording details using the lookup result ID
          // Note: AcoustID might need a separate API call or the metadata might be in a different format
          const detailResponse = await axios.get('https://api.acoustid.org/v2/lookup', {
            params: {
              client: this.acoustidApiKey,
              fingerprint: fingerprint,
              duration: durationInt,
              meta: 'recordings+releasegroups+releases+tracks+sources',
              batch: false,
            },
            timeout: 10000,
          });
          
          if (detailResponse.data.status === 'ok' && detailResponse.data.results?.[0]?.recordings?.[0]) {
            recording = detailResponse.data.results[0].recordings[0];
            console.log(`✅ Fetched recording details: "${recording.title}" by ${recording.artists?.[0]?.name || 'Unknown'}`);
          }
        } catch (fetchError) {
          console.log('⚠️  Could not fetch recording details:', fetchError.message);
        }
      }
      
      if (!recording) {
        console.log('⚠️  AcoustID match found but no recording data available');
        console.log('Match details:', JSON.stringify(bestMatch, null, 2));
        // Even without recording data, we can still create a basic song entry
        // using the AcoustID record ID and score
        const songData = {
          title: `Unknown (AcoustID: ${bestMatch.id.substring(0, 8)}...)`,
          artist: 'Unknown Artist',
          duration_ms: duration ? duration * 1000 : null,
          language: 'other', // Default to 'other' when metadata is missing
          fingerprintIds: [bestMatch.id],
        };
        
        return {
          songData,
          acoustidId: bestMatch.id,
          score: bestMatch.score,
          recordings: null,
        };
      }
      
      console.log(`✅ Found recording: "${recording.title}" by ${recording.artists?.[0]?.name || 'Unknown'}`);

      // Get track info
      const track = recording.tracks?.[0];
      const release = track?.releases?.[0];
      const releaseGroup = release?.releasegroups?.[0];

      // Map AcoustID data to our Song model format
      // Note: Don't set language field - let it use the schema default ('punjabi')
      // MongoDB Atlas has issues with 'other' as a language override for text indexes
      const songData = {
        title: recording.title || 'Unknown',
        artist: recording.artists?.[0]?.name || 'Unknown Artist',
        duration_ms: duration ? duration * 1000 : null,
        // Omit language field - will use schema default 'punjabi'
        // Can be updated later via admin interface
        fingerprintIds: [bestMatch.id], // Store AcoustID record ID
        // Additional metadata if available
        album: releaseGroup?.title,
        releaseDate: release?.date ? new Date(release.date) : null,
      };

      console.log(`📝 Song data prepared: "${songData.title}" by ${songData.artist}`);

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
        const errorData = error.response.data;
        const errorCode = errorData?.error?.code;
        const errorMessage = errorData?.error?.message || 'Unknown error';
        
        // Handle specific error codes
        if (errorCode === 4) {
          console.error('❌ AcoustID API Key Error: Invalid API key');
          console.error('   Please check your ACOUSTID_API_KEY in .env file');
          console.error('   Get a key at: https://acoustid.org/api-key');
        } else {
          console.error('AcoustID API error:', error.response.status, errorData);
        }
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
        console.log('⚠️  lookupSong returned null - no match found or error occurred');
        return {
          song: null,
          match: false,
          source: 'none',
          fingerprint,
        };
      }

      console.log(`✅ lookupSong returned result:`, {
        title: lookupResult.songData?.title,
        artist: lookupResult.songData?.artist,
        acoustidId: lookupResult.acoustidId,
        score: lookupResult.score
      });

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
      console.log('📝 Creating new song in database...');
      console.log('Song data to save:', JSON.stringify(lookupResult.songData, null, 2));
      song = new Song({
        ...lookupResult.songData,
        fingerprintIds: [lookupResult.acoustidId],
      });

      try {
        await song.save();
        console.log(`✅ Song saved to database with ID: ${song._id}`);
      } catch (saveError) {
        console.error('❌ Error saving song to database:', saveError.message);
        console.error('Error name:', saveError.name);
        console.error('Error stack:', saveError.stack);
        if (saveError.errors) {
          console.error('Validation errors:', JSON.stringify(saveError.errors, null, 2));
        }
        throw saveError;
      }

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

