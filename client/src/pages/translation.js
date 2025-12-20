/**
 * Translation Screen
 * Displays real-time translated segments with current line highlight
 */

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import socketService from '../services/socket.service';

export default function Translation() {
  const router = useRouter();
  const [translatedSegments, setTranslatedSegments] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(-1);
  const [mode, setMode] = useState('mic'); // 'mic' or 'spotify'
  const segmentsEndRef = useRef(null);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = socketService.connect();
    console.log('🔌 Translation screen - Socket:', socket?.id);
    console.log('🔌 Translation screen - Socket service status:', socketService.getStatus());

    // Check initial connection status
    const checkConnection = () => {
      const status = socketService.getStatus();
      setIsConnected(status.isConnected);
      if (status.socketId) {
        console.log('🔌 Current socket ID:', status.socketId);
      }
    };

    checkConnection();
    const statusInterval = setInterval(checkConnection, 1000);

    // Handle new segment event - use a stable callback
    const handleNewSegment = (data) => {
      console.log('📝 New segment received in translation screen:', data);
      console.log('📝 Current socket ID:', socket?.id);
      console.log('📝 Segment data:', JSON.stringify(data, null, 2));
      
      setTranslatedSegments((prev) => {
        // Check if segment already exists (prevent duplicates)
        const exists = prev.some(s => s.timestamp === data.timestamp);
        if (exists) {
          console.log('⚠️  Duplicate segment ignored');
          return prev;
        }
        
        console.log(`✅ Adding segment ${prev.length + 1} to state`);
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
    };

    // Handle translation errors
    const handleTranslationError = (error) => {
      console.error('❌ Translation error:', error);
    };

    // Listen for native socket events
    if (socket) {
      const handleConnect = () => {
        console.log('✅ Socket connected in translation screen:', socket.id);
        setIsConnected(true);
      };

      const handleDisconnect = (reason) => {
        console.log('❌ Socket disconnected in translation screen:', reason);
        setIsConnected(false);
      };

      const handleConnectError = (error) => {
        console.error('❌ Socket connection error in translation screen:', error);
        setIsConnected(false);
      };

      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);
      socket.on('connect_error', handleConnectError);

      // Listen for translation results - set up listener on socket directly
      console.log('🔗 Setting up event listeners on socket:', socket.id);
      socket.on('new_segment', (data) => {
        console.log('📨 Direct socket.on("new_segment") received:', data);
        handleNewSegment(data);
      });
      socket.on('translation:error', handleTranslationError);

      // Also use socketService.on as backup
      console.log('🔗 Setting up event listeners via socketService');
      socketService.on('new_segment', (data) => {
        console.log('📨 socketService.on("new_segment") received:', data);
        handleNewSegment(data);
      });
      socketService.on('translation:error', handleTranslationError);
      
      // Log all socket events for debugging
      const originalEmit = socket.emit;
      socket.emit = function(...args) {
        console.log('📤 Socket emitting:', args[0]);
        return originalEmit.apply(this, args);
      };

      // Cleanup on unmount
      return () => {
        clearInterval(statusInterval);
        if (socket) {
          socket.off('connect', handleConnect);
          socket.off('disconnect', handleDisconnect);
          socket.off('connect_error', handleConnectError);
          socket.off('new_segment', handleNewSegment);
          socket.off('translation:error', handleTranslationError);
        }
        socketService.off('new_segment', handleNewSegment);
        socketService.off('translation:error', handleTranslationError);
      };
    }

    return () => {
      clearInterval(statusInterval);
    };
  }, []);

  const handleBack = () => {
    router.push('/');
  };

  const handleModeToggle = () => {
    setMode(mode === 'mic' ? 'spotify' : 'mic');
  };

  // Calculate progress based on segments
  const progress = translatedSegments.length > 0 
    ? Math.min((translatedSegments.length * 3) / 60 * 100, 100) 
    : 0;

  return (
    <div style={{
      minHeight: '100vh',
      padding: '2rem',
      background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <button
          onClick={handleBack}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            backgroundColor: '#6c757d',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          ← Back to Home
        </button>

        {/* Mode Toggle */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
        }}>
          <span style={{ fontSize: '0.9rem', color: '#6c757d' }}>Mode:</span>
          <button
            onClick={handleModeToggle}
            style={{
              padding: '0.5rem 1rem',
              fontSize: '0.9rem',
              backgroundColor: mode === 'mic' ? '#667eea' : '#e9ecef',
              color: mode === 'mic' ? '#ffffff' : '#212529',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            {mode === 'mic' ? '🎤 Mic' : '🎧 Spotify'}
          </button>
        </div>
      </div>

      {/* Connection Status */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto 2rem',
        padding: '0.75rem 1rem',
        background: isConnected ? '#d4edda' : '#f8d7da',
        borderRadius: '8px',
        border: `1px solid ${isConnected ? '#c3e6cb' : '#f5c6cb'}`,
        color: isConnected ? '#155724' : '#721c24',
      }}>
        <strong>Status:</strong> {isConnected ? '✅ Connected' : '❌ Disconnected'}
      </div>

      {/* Progress Bar */}
      {translatedSegments.length > 0 && (
        <div style={{
          maxWidth: '900px',
          margin: '0 auto 2rem',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '0.5rem',
            fontSize: '0.9rem',
            color: '#6c757d',
          }}>
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div style={{
            width: '100%',
            height: '8px',
            backgroundColor: '#e9ecef',
            borderRadius: '4px',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
              transition: 'width 0.3s ease',
              borderRadius: '4px',
            }} />
          </div>
        </div>
      )}

      {/* Translated Segments */}
      <div style={{
        maxWidth: '900px',
        margin: '0 auto',
      }}>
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
            padding: '4rem 2rem',
            color: '#6c757d',
            background: '#f8f9fa',
            borderRadius: '12px',
            border: '2px dashed #dee2e6',
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📝</div>
            <p style={{ fontSize: '1.1rem', margin: 0 }}>
              No segments translated yet.
            </p>
            <p style={{ fontSize: '0.9rem', margin: '0.5rem 0 0 0', opacity: 0.7 }}>
              Start listening from the home screen to see translations here.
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
                    animation: isCurrent 
                      ? 'pulseHighlight 2s infinite' 
                      : isRecent 
                        ? 'fadeIn 0.2s ease-in' 
                        : 'fadeIn 0.2s ease-in',
                    opacity: 1,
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
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulseHighlight {
          0%, 100% {
            box-shadow: 0 8px 16px rgba(102, 126, 234, 0.3);
          }
          50% {
            box-shadow: 0 8px 24px rgba(102, 126, 234, 0.5);
          }
        }
      `}</style>
    </div>
  );
}

