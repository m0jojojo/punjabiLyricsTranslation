/**
 * Home Page
 * Main entry point for the application
 */

import { useState, useEffect } from 'react';
import useMicrophone from '../hooks/useMicrophone';
import socketService from '../services/socket.service';

export default function Home() {
  const [translatedSegments, setTranslatedSegments] = useState([]);
  const [isConnected, setIsConnected] = useState(false);

  const {
    isRecording,
    isPaused,
    hasPermission,
    error: micError,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
  } = useMicrophone({
    chunkDuration: 1000, // 1 second chunks
    sampleRate: 16000,
    onChunk: (chunk) => {
      // Send audio chunk to server via Socket.IO
      if (socketService.getStatus().isConnected) {
        console.log(`📤 Sending audio chunk: ${chunk.duration}ms, ${chunk.sampleRate}Hz`);
        socketService.sendAudioChunk(chunk.data, {
          timestamp: chunk.timestamp,
          duration: chunk.duration,
          sampleRate: chunk.sampleRate,
          channels: chunk.channels,
        });
      } else {
        console.warn('⚠️  Socket not connected, cannot send audio chunk');
      }
    },
    onError: (err) => {
      console.error('Microphone error:', err);
    },
  });

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = socketService.connect();

    // Check initial connection status
    const checkConnection = () => {
      const status = socketService.getStatus();
      setIsConnected(status.isConnected);
    };

    // Check immediately and then periodically
    checkConnection();
    const statusInterval = setInterval(checkConnection, 1000);

    // Listen for native socket events
    if (socket) {
      socket.on('connect', () => {
        console.log('✅ Socket connected:', socket.id);
        setIsConnected(true);
      });

      socket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        setIsConnected(false);
      });

      socket.on('connect_error', (error) => {
        console.error('❌ Socket connection error:', error);
        setIsConnected(false);
      });
    }

    // Listen for translation results
    socketService.on('new_segment', (data) => {
      console.log('New segment received:', data);
      setTranslatedSegments((prev) => [...prev, data]);
    });

    socketService.on('translation:error', (error) => {
      console.error('Translation error:', error);
    });

    // Cleanup on unmount
    return () => {
      clearInterval(statusInterval);
      socketService.disconnect();
    };
  }, []);

  // Handle recording start/stop
  const handleStartRecording = async () => {
    try {
      console.log('🎤 Starting recording...');
      await startRecording();
      console.log('✅ Recording started successfully');
      
      if (socketService.getStatus().isConnected) {
        console.log('📡 Starting audio session on server...');
        socketService.startSession({
          sampleRate: 16000,
          channels: 1,
          language: 'punjabi',
        });
      } else {
        console.error('❌ Socket not connected, cannot start session');
      }
    } catch (err) {
      console.error('❌ Failed to start recording:', err);
    }
  };

  const handleStopRecording = () => {
    stopRecording();
    if (socketService.getStatus().isConnected) {
      socketService.endSession();
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Punjabi Lyrics Translation</h1>
      <p>Live microphone mode for real-time translation</p>

      {/* Connection Status */}
      <div style={{ marginBottom: '1rem', padding: '0.5rem', background: isConnected ? '#d4edda' : '#f8d7da', borderRadius: '4px' }}>
        <strong>Status:</strong> {isConnected ? '✅ Connected' : '❌ Disconnected'}
      </div>

      {/* Microphone Permission */}
      {hasPermission === false && (
        <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#fff3cd', borderRadius: '4px' }}>
          <strong>⚠️ Microphone Access Required</strong>
          <p>Please allow microphone access to use this feature.</p>
        </div>
      )}

      {/* Error Messages */}
      {micError && (
        <div style={{ marginBottom: '1rem', padding: '0.5rem', background: '#f8d7da', borderRadius: '4px', color: '#721c24' }}>
          <strong>Error:</strong> {micError}
        </div>
      )}

      {/* Recording Controls */}
      <div style={{ marginBottom: '2rem' }}>
        {!isRecording ? (
          <button
            onClick={handleStartRecording}
            disabled={!isConnected}
            style={{
              padding: '0.75rem 1.5rem',
              fontSize: '1rem',
              backgroundColor: isConnected ? '#007bff' : '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isConnected ? 'pointer' : 'not-allowed',
              opacity: isConnected ? 1 : 0.6,
            }}
          >
            🎤 Start Recording
          </button>
        ) : (
          <div>
            <button
              onClick={isPaused ? resumeRecording : pauseRecording}
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                backgroundColor: '#ffc107',
                color: 'black',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                marginRight: '0.5rem',
              }}
            >
              {isPaused ? '▶️ Resume' : '⏸️ Pause'}
            </button>
            <button
              onClick={handleStopRecording}
              style={{
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              ⏹️ Stop Recording
            </button>
          </div>
        )}

        {isRecording && (
          <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: '#dc3545',
                animation: 'pulse 1s infinite',
              }}
            />
            <span>Recording...</span>
          </div>
        )}
      </div>

      {/* Translated Segments */}
      <div style={{ marginTop: '2rem' }}>
        <h2>Translated Segments</h2>
        {translatedSegments.length === 0 ? (
          <p style={{ color: '#6c757d' }}>No segments translated yet. Start recording to see translations.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {translatedSegments.map((segment, index) => (
              <div
                key={index}
                style={{
                  padding: '1rem',
                  background: '#f8f9fa',
                  borderRadius: '4px',
                  border: '1px solid #dee2e6',
                }}
              >
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong>Original:</strong> {segment.original || segment.text || 'N/A'}
                </div>
                <div style={{ marginBottom: '0.5rem' }}>
                  <strong>Translation:</strong> {segment.meaning || segment.translation || 'N/A'}
                </div>
                {segment.emotion && (
                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong>Emotion:</strong> {segment.emotion}
                  </div>
                )}
                {segment.context && (
                  <div>
                    <strong>Context:</strong> {segment.context}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}

