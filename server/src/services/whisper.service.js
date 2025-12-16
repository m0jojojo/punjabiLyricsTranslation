/**
 * Whisper ASR Service
 * Handles audio transcription using OpenAI Whisper API
 */

const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class WhisperService {
  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    
    if (!this.apiKey) {
      console.warn('⚠️  OPENAI_API_KEY not set. Whisper transcription will be disabled.');
      this.client = null;
    } else {
      this.client = new OpenAI({
        apiKey: this.apiKey,
      });
    }

    // Temporary directory for audio files
    this.tempDir = path.join(__dirname, '../../temp/audio');
    this.ensureTempDir();
  }

  /**
   * Ensure temporary directory exists
   */
  ensureTempDir() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  /**
   * Check if service is available
   */
  isAvailable() {
    return this.client !== null && this.apiKey !== null;
  }

  /**
   * Convert PCM audio buffer to WAV format
   * @param {Buffer} pcmBuffer - PCM audio data (16-bit, 16kHz, mono)
   * @param {number} sampleRate - Sample rate (default: 16000)
   * @param {number} channels - Number of channels (default: 1)
   * @returns {Buffer} WAV file buffer
   */
  convertPCMToWAV(pcmBuffer, sampleRate = 16000, channels = 1) {
    const numSamples = pcmBuffer.length / 2; // 16-bit = 2 bytes per sample
    const byteRate = sampleRate * channels * 2;
    const blockAlign = channels * 2;
    const dataSize = pcmBuffer.length;
    const fileSize = 36 + dataSize;

    // WAV header
    const header = Buffer.alloc(44);
    
    // RIFF header
    header.write('RIFF', 0);
    header.writeUInt32LE(fileSize, 4);
    header.write('WAVE', 8);
    
    // fmt chunk
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // fmt chunk size
    header.writeUInt16LE(1, 20); // audio format (PCM)
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(16, 34); // bits per sample
    
    // data chunk
    header.write('data', 36);
    header.writeUInt32LE(dataSize, 40);

    // Combine header and PCM data
    return Buffer.concat([header, pcmBuffer]);
  }

  /**
   * Transcribe audio buffer using OpenAI Whisper API
   * @param {Buffer} audioBuffer - Audio data (PCM or WAV)
   * @param {Object} options - Transcription options
   * @param {string} options.language - Language code (e.g., 'pa' for Punjabi, 'en' for English)
   * @param {number} options.sampleRate - Sample rate (default: 16000)
   * @param {number} options.channels - Number of channels (default: 1)
   * @param {string} options.responseFormat - Response format ('json', 'text', 'srt', 'verbose_json', 'vtt')
   * @returns {Promise<Object>} Transcription result with text and timestamps
   */
  async transcribe(audioBuffer, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('Whisper service is not available. OPENAI_API_KEY not configured.');
    }

    try {
      const {
        language = 'pa', // Punjabi by default
        sampleRate = 16000,
        channels = 1,
        responseFormat = 'verbose_json', // Get timestamps
      } = options;

      // Convert PCM to WAV if needed
      let wavBuffer;
      if (audioBuffer.length < 44 || audioBuffer.toString('ascii', 0, 4) !== 'RIFF') {
        // Not a WAV file, assume PCM and convert
        console.log('🔄 Converting PCM to WAV format...');
        wavBuffer = this.convertPCMToWAV(audioBuffer, sampleRate, channels);
      } else {
        wavBuffer = audioBuffer;
      }

      // Save to temporary file (Whisper API requires file upload)
      const tempFileName = `whisper-${uuidv4()}.wav`;
      const tempFilePath = path.join(this.tempDir, tempFileName);

      try {
        fs.writeFileSync(tempFilePath, wavBuffer);
        console.log(`💾 Saved audio to temp file: ${tempFileName} (${wavBuffer.length} bytes)`);

        // Call Whisper API
        // OpenAI SDK accepts a File-like object or a stream
        const languageLabel = language || 'auto-detect';
        console.log(`🎤 Transcribing audio with Whisper API (language: ${languageLabel})...`);
        const fileStream = fs.createReadStream(tempFilePath);
        
        // Build request parameters (only include language if specified)
        const requestParams = {
          file: fileStream,
          model: 'whisper-1',
          response_format: responseFormat,
          temperature: 0,
        };
        
        // Only add language parameter if specified (Whisper will auto-detect if omitted)
        if (language) {
          requestParams.language = language;
        }
        
        const transcription = await this.client.audio.transcriptions.create(requestParams);

        console.log(`✅ Transcription complete: "${transcription.text}"`);

        // Parse response based on format
        let result;
        if (responseFormat === 'verbose_json') {
          result = {
            text: transcription.text,
            language: transcription.language,
            duration: transcription.duration,
            segments: transcription.segments || [],
          };
        } else if (responseFormat === 'json') {
          result = {
            text: transcription.text,
          };
        } else {
          result = {
            text: typeof transcription === 'string' ? transcription : transcription.text,
          };
        }

        return result;
      } finally {
        // Clean up temporary file
        try {
          if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
            console.log(`🗑️  Cleaned up temp file: ${tempFileName}`);
          }
        } catch (error) {
          console.warn(`⚠️  Failed to delete temp file: ${error.message}`);
        }
      }
    } catch (error) {
      console.error('❌ Whisper transcription error:', error.message);
      
      // Handle specific OpenAI errors
      if (error.response) {
        if (error.response.status === 401) {
          throw new Error('Invalid OpenAI API key');
        } else if (error.response.status === 429) {
          throw new Error('OpenAI API rate limit exceeded. Please try again later.');
        } else if (error.response.status >= 500) {
          throw new Error('OpenAI API server error. Please try again later.');
        }
      }
      
      throw new Error(`Whisper transcription failed: ${error.message}`);
    }
  }

  /**
   * Transcribe multiple audio chunks and combine results
   * @param {Array<Buffer>} audioChunks - Array of audio buffers
   * @param {Object} options - Transcription options
   * @returns {Promise<Object>} Combined transcription result
   */
  async transcribeChunks(audioChunks, options = {}) {
    if (audioChunks.length === 0) {
      return {
        text: '',
        segments: [],
      };
    }

    // Combine all chunks into a single buffer
    const totalLength = audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const combinedBuffer = Buffer.alloc(totalLength);
    let offset = 0;

    audioChunks.forEach((chunk) => {
      chunk.copy(combinedBuffer, offset);
      offset += chunk.length;
    });

    // Transcribe combined audio
    return await this.transcribe(combinedBuffer, options);
  }

  /**
   * Extract text segments with timestamps from transcription
   * @param {Object} transcription - Transcription result from Whisper
   * @returns {Array<Object>} Array of segments with text, start, and end times
   */
  extractSegments(transcription) {
    if (!transcription.segments || transcription.segments.length === 0) {
      // If no segments, return the full text as a single segment
      return [
        {
          text: transcription.text || '',
          start: 0,
          end: transcription.duration || 0,
        },
      ];
    }

    return transcription.segments.map((segment) => ({
      text: segment.text.trim(),
      start: segment.start,
      end: segment.end,
    }));
  }
}

module.exports = new WhisperService();

