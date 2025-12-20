/**
 * Socket.IO Service
 * Handles real-time communication with the server for audio streaming
 */

import { io } from 'socket.io-client';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.listeners = new Map();
  }

  /**
   * Connect to the server
   * @param {string} serverUrl - Server URL (default: http://localhost:3001)
   * @param {Object} options - Connection options
   */
  connect(serverUrl = null, options = {}) {
    if (this.socket?.connected) {
      console.warn('Socket already connected, returning existing socket:', this.socket.id);
      return this.socket;
    }

    const url = serverUrl || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    this.socket = io(url, {
      transports: ['polling', 'websocket'], // Try polling first to avoid WebSocket warning
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      ...options,
    });

    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
      this.isConnected = true;
      this.emit('socket:connected', { socketId: this.socket.id });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      this.isConnected = false;
      this.emit('socket:disconnected', { reason });
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error);
      this.emit('socket:error', { error: error.message });
    });

    return this.socket;
  }

  /**
   * Disconnect from the server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.listeners.clear();
    }
  }

  /**
   * Emit an event to the server
   * @param {string} event - Event name
   * @param {*} data - Data to send
   */
  emit(event, data) {
    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected. Cannot emit:', event);
      return false;
    }

    this.socket.emit(event, data);
    return true;
  }

  /**
   * Send audio chunk to server
   * @param {Blob} audioChunk - Audio chunk data
   * @param {Object} metadata - Additional metadata (timestamp, duration, etc.)
   */
  sendAudioChunk(audioChunk, metadata = {}) {
    if (!this.isConnected) {
      console.warn('Socket not connected. Cannot send audio chunk');
      return false;
    }

    // Convert Blob to ArrayBuffer for transmission
    const reader = new FileReader();
    reader.onload = () => {
      const arrayBuffer = reader.result;
      console.log(`📡 Emitting audio_chunk: ${metadata.duration}ms, size: ${arrayBuffer.byteLength} bytes`);
      this.emit('audio_chunk', {
        data: arrayBuffer,
        timestamp: metadata.timestamp || Date.now(),
        duration: metadata.duration || 0,
        sampleRate: metadata.sampleRate || 16000,
        channels: metadata.channels || 1,
      });
    };
    reader.onerror = (error) => {
      console.error('❌ Error reading audio chunk:', error);
    };
    reader.readAsArrayBuffer(audioChunk);

    return true;
  }

  /**
   * Start a new audio session
   * @param {Object} options - Session options
   */
  startSession(options = {}) {
    return this.emit('audio:start', {
      sampleRate: options.sampleRate || 16000,
      channels: options.channels || 1,
      language: options.language || 'punjabi',
    });
  }

  /**
   * End the current audio session
   */
  endSession() {
    return this.emit('audio:end', {});
  }

  /**
   * Listen to server events
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  on(event, callback) {
    if (!this.socket) {
      console.warn('Socket not initialized. Cannot listen to:', event);
      return;
    }

    this.socket.on(event, callback);

    // Store listener for cleanup
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  /**
   * Remove event listener
   * @param {string} event - Event name
   * @param {Function} callback - Optional specific callback to remove
   */
  off(event, callback = null) {
    if (!this.socket) {
      return;
    }

    if (callback) {
      this.socket.off(event, callback);
      const listeners = this.listeners.get(event);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    } else {
      this.socket.off(event);
      this.listeners.delete(event);
    }
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket?.id || null,
    };
  }
}

// Export singleton instance
export default new SocketService();
