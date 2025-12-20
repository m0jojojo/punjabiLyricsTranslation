/**
 * Whisper Service
 * Handles audio transcription using OpenAI's Whisper models.
 *
 * This service expects raw PCM Int16 mono audio buffers (as produced by the client)
 * and wraps them into a minimal WAV container before sending to OpenAI.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const OpenAI = require('openai');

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

    // Default model for transcription
    // You can switch to "whisper-1" or any other supported transcription model.
    this.model = process.env.WHISPER_MODEL || 'gpt-4o-transcribe';
  }

  /**
   * Check if Whisper service is available
   * @returns {boolean}
   */
  isAvailable() {
    return Boolean(this.client && this.apiKey);
  }

  /**
   * Convert raw PCM Int16 audio buffer to a 16-bit mono WAV buffer.
   * @param {Buffer} pcmBuffer - Raw PCM Int16LE mono audio
   * @param {Object} options
   * @param {number} options.sampleRate - Sample rate (e.g., 16000)
   * @param {number} options.channels - Number of channels (1 = mono)
   * @returns {Buffer} WAV buffer
   */
  pcmToWav(pcmBuffer, { sampleRate = 16000, channels = 1 } = {}) {
    const bitsPerSample = 16;
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;
    const dataSize = pcmBuffer.length;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;

    const buffer = Buffer.alloc(totalSize);

    // RIFF chunk descriptor
    buffer.write('RIFF', 0); // ChunkID
    buffer.writeUInt32LE(totalSize - 8, 4); // ChunkSize
    buffer.write('WAVE', 8); // Format

    // fmt sub-chunk
    buffer.write('fmt ', 12); // Subchunk1ID
    buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
    buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
    buffer.writeUInt16LE(channels, 22); // NumChannels
    buffer.writeUInt32LE(sampleRate, 24); // SampleRate
    buffer.writeUInt32LE(byteRate, 28); // ByteRate
    buffer.writeUInt16LE(blockAlign, 32); // BlockAlign
    buffer.writeUInt16LE(bitsPerSample, 34); // BitsPerSample

    // data sub-chunk
    buffer.write('data', 36); // Subchunk2ID
    buffer.writeUInt32LE(dataSize, 40); // Subchunk2Size

    // PCM data
    pcmBuffer.copy(buffer, headerSize);

    return buffer;
  }

  /**
   * Transcribe raw PCM Int16 audio buffer using OpenAI Whisper.
   * @param {Buffer} pcmBuffer - Raw PCM Int16LE mono audio
   * @param {Object} options
   * @param {number} options.sampleRate - Sample rate (default 16000)
   * @param {number} options.channels - Number of channels (default 1)
   * @returns {Promise<{ text: string }>} Transcription result
   */
  async transcribePcmBuffer(pcmBuffer, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('OpenAI API key not configured. Whisper service unavailable.');
    }

    if (!pcmBuffer || !pcmBuffer.length) {
      throw new Error('PCM buffer is empty');
    }

    const sampleRate = options.sampleRate || 16000;
    const channels = options.channels || 1;

    // Convert PCM to WAV
    console.log('🔄 Converting PCM to WAV format for Whisper transcription...');
    const wavBuffer = this.pcmToWav(pcmBuffer, { sampleRate, channels });

    // Write to temp file for the OpenAI SDK
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(
      tempDir,
      `whisper-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`
    );

    await fs.promises.writeFile(tempFilePath, wavBuffer);
    console.log(
      `💾 Saved audio to temp file: ${path.basename(tempFilePath)} (${wavBuffer.length} bytes)`
    );

    try {
      console.log(`🎤 Transcribing audio with Whisper API (model: ${this.model})...`);

      const response = await this.client.audio.transcriptions.create({
        file: fs.createReadStream(tempFilePath),
        model: this.model,
      });

      const text = response.text || '';
      console.log(`✅ Transcription complete: "${text.slice(0, 80)}"${text.length > 80 ? '...' : ''}`);

      return { text };
    } catch (error) {
      console.error('❌ Whisper transcription error:', error.message || error);
      throw new Error(`Whisper transcription failed: ${error.message || 'Unknown error'}`);
    } finally {
      // Cleanup temp file
      try {
        await fs.promises.unlink(tempFilePath);
        console.log(`🗑️  Cleaned up temp file: ${path.basename(tempFilePath)}`);
      } catch (cleanupError) {
        console.warn('⚠️  Failed to delete temp audio file:', cleanupError.message);
      }
    }
  }
}

module.exports = new WhisperService();

