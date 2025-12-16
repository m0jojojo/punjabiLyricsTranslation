/**
 * Socket.IO Service
 * Handles real-time audio streaming and translation via WebSockets
 */

const { Server } = require('socket.io');
const whisperService = require('./whisper.service');
const translationService = require('./translation.service');

class SocketService {
  constructor() {
    this.io = null;
    this.sessions = new Map(); // Store active audio sessions
  }

  /**
   * Initialize Socket.IO server
   * @param {http.Server} httpServer - HTTP server instance
   * @param {Object} options - Socket.IO options
   */
  initialize(httpServer, options = {}) {
    const defaultOptions = {
      cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      transports: ['websocket', 'polling'],
    };

    this.io = new Server(httpServer, {
      ...defaultOptions,
      ...options,
    });

    this.setupEventHandlers();

    console.log('✅ Socket.IO server initialized');
    return this.io;
  }

  /**
   * Setup Socket.IO event handlers
   */
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`✅ Client connected: ${socket.id}`);

      // Initialize session for this socket
      this.sessions.set(socket.id, {
        socketId: socket.id,
        connectedAt: Date.now(),
        audioChunks: [],
        isRecording: false,
        sampleRate: null,
        channels: null,
        language: null,
      });

      // Handle audio session start
      socket.on('audio:start', (data) => {
        console.log(`🎤 Audio session started: ${socket.id}`);
        const session = this.sessions.get(socket.id);
        if (session) {
          session.isRecording = true;
          session.sampleRate = data.sampleRate || 16000;
          session.channels = data.channels || 1;
          session.language = data.language || 'punjabi';
          session.audioChunks = [];
          session.startedAt = Date.now();
        }
        socket.emit('audio:started', { success: true });
      });

      // Handle audio chunk
      socket.on('audio_chunk', async (data) => {
        const session = this.sessions.get(socket.id);
        if (!session || !session.isRecording) {
          console.warn(`⚠️  Received audio chunk but session not active: ${socket.id}`);
          return;
        }

        try {
          // Store chunk in session
          session.audioChunks.push({
            data: Buffer.from(data.data),
            timestamp: data.timestamp || Date.now(),
            duration: data.duration || 0,
            sampleRate: data.sampleRate || session.sampleRate,
            channels: data.channels || session.channels,
          });

          console.log(`📦 Audio chunk received: ${socket.id} (chunk ${session.audioChunks.length}, duration: ${data.duration || 0}ms)`);

          // Process audio chunk (send to Whisper service)
          // This will be implemented in Phase 5.3
          // For now, we'll just acknowledge receipt
          socket.emit('audio_chunk:received', {
            timestamp: data.timestamp,
            chunkIndex: session.audioChunks.length - 1,
          });

          // If we have enough audio (e.g., 3 seconds), process it
          const totalDuration = session.audioChunks.reduce(
            (sum, chunk) => sum + (chunk.duration || 0),
            0
          );

          console.log(`📊 Total duration: ${totalDuration}ms (${session.audioChunks.length} chunks)`);

          if (totalDuration >= 3000) {
            // Process accumulated chunks
            console.log(`🔄 Processing ${session.audioChunks.length} audio chunks (${totalDuration}ms total)`);
            await this.processAudioChunks(socket, session);
          } else {
            console.log(`⏳ Waiting for more audio... (${totalDuration}ms / 3000ms)`);
          }
        } catch (error) {
          console.error(`❌ Error processing audio chunk: ${error.message}`);
          socket.emit('translation:error', {
            error: 'Failed to process audio chunk',
            message: error.message,
          });
        }
      });

      // Handle audio session end
      socket.on('audio:end', async () => {
        console.log(`⏹️  Audio session ended: ${socket.id}`);
        const session = this.sessions.get(socket.id);
        if (session) {
          session.isRecording = false;

          // Process any remaining chunks
          if (session.audioChunks.length > 0) {
            const totalDuration = session.audioChunks.reduce(
              (sum, chunk) => sum + (chunk.duration || 0),
              0
            );
            console.log(`🔄 Processing final ${session.audioChunks.length} audio chunks (${totalDuration}ms total)`);
            await this.processAudioChunks(socket, session);
          } else {
            console.log(`ℹ️  No audio chunks to process for ${socket.id}`);
          }

          // Clear session after a delay
          setTimeout(() => {
            this.sessions.delete(socket.id);
          }, 5000);
        }
        socket.emit('audio:ended', { success: true });
      });

      // Handle disconnection
      socket.on('disconnect', (reason) => {
        console.log(`❌ Client disconnected: ${socket.id} (${reason})`);
        this.sessions.delete(socket.id);
      });

      // Handle errors
      socket.on('error', (error) => {
        console.error(`❌ Socket error for ${socket.id}:`, error);
      });
    });
  }

  /**
   * Process accumulated audio chunks
   * This will send chunks to Whisper service for transcription
   * @param {Socket} socket - Socket instance
   * @param {Object} session - Session data
   */
  async processAudioChunks(socket, session) {
    if (session.audioChunks.length === 0) {
      return;
    }

    try {
      console.log(`🔄 Processing ${session.audioChunks.length} audio chunks for ${socket.id}`);

      // Combine all chunks into a single buffer
      const totalLength = session.audioChunks.reduce(
        (sum, chunk) => sum + chunk.data.length,
        0
      );
      const combinedBuffer = Buffer.alloc(totalLength);
      let offset = 0;

      session.audioChunks.forEach((chunk) => {
        chunk.data.copy(combinedBuffer, offset);
        offset += chunk.data.length;
      });

      // Send to Whisper service for transcription
      if (!whisperService.isAvailable()) {
        console.warn('⚠️  Whisper service not available, sending placeholder');
        const placeholderSegment = {
          original: 'Processing audio...',
          meaning: 'Whisper service not configured. Please set OPENAI_API_KEY.',
          emotion: 'other',
          context: 'Whisper transcription unavailable',
          timestamp: Date.now(),
        };
        socket.emit('new_segment', placeholderSegment);
        session.audioChunks = [];
        return;
      }

      try {
        console.log(`🎤 Sending ${session.audioChunks.length} chunks to Whisper for transcription...`);
        
        // Extract audio buffers from chunks
        const audioBuffers = session.audioChunks.map((chunk) => chunk.data);
        
        // Transcribe using Whisper
        // Note: Whisper doesn't support 'pa' code, so we use auto-detect for Punjabi
        // or specify a supported language. For Punjabi, we'll let Whisper auto-detect.
        const languageCode = session.language === 'punjabi' ? null : (session.language === 'english' ? 'en' : null);
        
        const transcription = await whisperService.transcribeChunks(audioBuffers, {
          language: languageCode, // null = auto-detect (works better for Punjabi)
          sampleRate: session.sampleRate || 16000,
          channels: session.channels || 1,
          responseFormat: 'verbose_json',
        });

        console.log(`✅ Whisper transcription: "${transcription.text}"`);

        // Extract segments with timestamps
        const segments = whisperService.extractSegments(transcription);

        // Translate and emit each segment to client
        for (const segment of segments) {
          let segmentData = {
            original: segment.text,
            meaning: segment.text, // Default to original if translation fails
            emotion: 'other',
            context: 'Transcribed from audio',
            timestamp: Date.now(),
            start: segment.start,
            end: segment.end,
          };

          // Translate the transcribed text
          if (translationService.isAvailable() && segment.text.trim()) {
            try {
              console.log(`🔄 Translating: "${segment.text}"`);
              const translation = await translationService.translateSegment(segment.text);
              segmentData.meaning = translation.meaning || segment.text;
              segmentData.emotion = translation.emotion || 'other';
              segmentData.context = translation.context || 'Transcribed from audio';
              console.log(`✅ Translated: "${segment.text}" → "${translation.meaning}"`);
            } catch (translationError) {
              console.warn(`⚠️  Translation failed for "${segment.text}": ${translationError.message}`);
              // Keep original text as meaning if translation fails
            }
          } else if (!translationService.isAvailable()) {
            console.warn('⚠️  Translation service not available, using original text');
          }

          socket.emit('new_segment', segmentData);
          console.log(`📤 Emitted segment: "${segment.text}" → "${segmentData.meaning}" (${segment.start}s - ${segment.end}s)`);
        }
      } catch (error) {
        console.error(`❌ Whisper transcription error: ${error.message}`);
        socket.emit('translation:error', {
          error: 'Failed to transcribe audio',
          message: error.message,
        });
      }

      // Clear processed chunks
      session.audioChunks = [];
    } catch (error) {
      console.error(`❌ Error processing audio chunks: ${error.message}`);
      socket.emit('translation:error', {
        error: 'Failed to process audio',
        message: error.message,
      });
    }
  }

  /**
   * Get active sessions count
   */
  getActiveSessionsCount() {
    return Array.from(this.sessions.values()).filter((s) => s.isRecording).length;
  }

  /**
   * Get all sessions
   */
  getAllSessions() {
    return Array.from(this.sessions.values());
  }

  /**
   * Get Socket.IO instance
   */
  getIO() {
    return this.io;
  }
}

module.exports = new SocketService();

