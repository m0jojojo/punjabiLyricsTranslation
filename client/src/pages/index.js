/**
 * Home Page
 * Main entry point for the application
 */

import { useState, useEffect, useRef } from 'react';
import useMicrophone from '../hooks/useMicrophone';
import socketService from '../services/socket.service';

export default function Home() {
  const [translatedSegments, setTranslatedSegments] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(-1);
  const segmentsEndRef = useRef(null);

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
        // sendAudioChunk now returns a Promise - handle it asynchronously
        socketService.sendAudioChunk(chunk.data, {
          timestamp: chunk.timestamp,
          duration: chunk.duration,
          sampleRate: chunk.sampleRate,
          channels: chunk.channels,
        }).then((success) => {
          if (!success) {
            console.warn('⚠️  Audio chunk failed to send (socket may have disconnected)');
          }
        }).catch((error) => {
          console.error('❌ Error sending audio chunk:', error);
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
      setTranslatedSegments((prev) => {
        const newSegments = [...prev, data];
        // Highlight the new segment
        setCurrentSegmentIndex(newSegments.length - 1);
        // Auto-scroll to new segment after a brief delay
        setTimeout(() => {
          if (segmentsEndRef.current) {
            segmentsEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 100);
        return newSegments;
      });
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

  // Calculate recording progress (based on segments)
  const recordingProgress = isRecording ? Math.min((translatedSegments.length * 3) / 60 * 100, 100) : 0;

  return (
    <div style={{ 
      padding: '2rem', 
      maxWidth: '900px', 
      margin: '0 auto',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      minHeight: '100vh',
      background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ 
          fontSize: '2.5rem', 
          fontWeight: '700', 
          color: '#212529',
          marginBottom: '0.5rem',
        }}>
          🎵 Punjabi Lyrics Translation
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#6c757d', margin: 0 }}>
          Live microphone mode for real-time translation
        </p>
      </div>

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
          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: '#dc3545',
                  animation: 'pulse 1s infinite',
                }}
              />
              <span style={{ fontWeight: '500' }}>Recording...</span>
              <span style={{ color: '#6c757d', fontSize: '0.9rem' }}>
                ({translatedSegments.length} segments)
              </span>
            </div>
            {/* Progress Bar */}
            <div style={{
              width: '100%',
              height: '6px',
              backgroundColor: '#e9ecef',
              borderRadius: '3px',
              overflow: 'hidden',
              marginTop: '0.5rem',
            }}>
              <div style={{
                width: `${recordingProgress}%`,
                height: '100%',
                backgroundColor: '#28a745',
                transition: 'width 0.3s ease',
                borderRadius: '3px',
              }} />
            </div>
          </div>
        )}
      </div>

      {/* Translated Segments */}
      <div style={{ marginTop: '3rem' }}>
        <h2 style={{ 
          fontSize: '1.75rem', 
          fontWeight: '600', 
          color: '#212529',
          marginBottom: '1.5rem',
        }}>
          Translated Segments
        </h2>
        {translatedSegments.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '3rem', 
            color: '#6c757d',
            background: '#f8f9fa',
            borderRadius: '8px',
            border: '2px dashed #dee2e6',
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎤</div>
            <p style={{ fontSize: '1.1rem', margin: 0 }}>
              No segments translated yet. Start recording to see translations.
            </p>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '1.25rem',
            maxHeight: '70vh',
            overflowY: 'auto',
            paddingRight: '0.5rem',
          }}>
            {translatedSegments.map((segment, index) => {
              const isCurrent = index === currentSegmentIndex;
              const isRecent = index >= translatedSegments.length - 3;
              
              return (
                <div
                  key={index}
                  ref={index === translatedSegments.length - 1 ? segmentsEndRef : null}
                  style={{
                    padding: '1.5rem',
                    background: isCurrent 
                      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                      : isRecent 
                        ? '#ffffff' 
                        : '#f8f9fa',
                    borderRadius: '12px',
                    border: isCurrent 
                      ? '2px solid #667eea' 
                      : '1px solid #dee2e6',
                    boxShadow: isCurrent 
                      ? '0 8px 16px rgba(102, 126, 234, 0.3)' 
                      : '0 2px 4px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s ease',
                    transform: isCurrent ? 'scale(1.02)' : 'scale(1)',
                    color: isCurrent ? '#ffffff' : '#212529',
                  }}
                >
                  {isCurrent && (
                    <div style={{ 
                      fontSize: '0.75rem', 
                      fontWeight: '600', 
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      marginBottom: '0.75rem',
                      opacity: 0.9,
                    }}>
                      ⭐ Current
                    </div>
                  )}
                  <div style={{ 
                    marginBottom: '1rem',
                    fontSize: '1.1rem',
                    lineHeight: '1.6',
                    fontWeight: '500',
                  }}>
                    <div style={{ 
                      fontSize: '0.85rem', 
                      fontWeight: '600', 
                      marginBottom: '0.5rem',
                      opacity: isCurrent ? 0.9 : 0.7,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}>
                      Original (Punjabi)
                    </div>
                    <div style={{ 
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                      direction: 'rtl',
                      textAlign: 'right',
                    }}>
                      {segment.original || segment.text || 'N/A'}
                    </div>
                  </div>
                  <div style={{ 
                    marginBottom: '0.75rem',
                    fontSize: '1.2rem',
                    lineHeight: '1.6',
                    fontWeight: '600',
                  }}>
                    <div style={{ 
                      fontSize: '0.85rem', 
                      fontWeight: '600', 
                      marginBottom: '0.5rem',
                      opacity: isCurrent ? 0.9 : 0.7,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}>
                      Translation (English)
                    </div>
                    <div>
                      {segment.meaning || segment.translation || 'N/A'}
                    </div>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    gap: '1rem', 
                    flexWrap: 'wrap',
                    marginTop: '1rem',
                    paddingTop: '1rem',
                    borderTop: `1px solid ${isCurrent ? 'rgba(255,255,255,0.2)' : '#dee2e6'}`,
                  }}>
                    {segment.emotion && (
                      <div style={{ 
                        fontSize: '0.85rem',
                        opacity: isCurrent ? 0.9 : 0.7,
                      }}>
                        <strong>Emotion:</strong>{' '}
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          background: isCurrent ? 'rgba(255,255,255,0.2)' : '#e9ecef',
                          fontWeight: '500',
                        }}>
                          {segment.emotion}
                        </span>
                      </div>
                    )}
                    {segment.context && (
                      <div style={{ 
                        fontSize: '0.85rem',
                        opacity: isCurrent ? 0.9 : 0.7,
                        flex: '1',
                        minWidth: '200px',
                      }}>
                        <strong>Context:</strong> {segment.context}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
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

