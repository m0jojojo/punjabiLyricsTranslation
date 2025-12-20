/**
 * Listening Screen
 * Shazam-style pulse animation while listening for audio
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import useMicrophone from '../hooks/useMicrophone';
import socketService from '../services/socket.service';

export default function Listening() {
  const router = useRouter();
  const [isListening, setIsListening] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [error, setError] = useState(null);

  const {
    isRecording,
    hasPermission: micPermission,
    error: micError,
    startRecording,
    stopRecording,
  } = useMicrophone({
    chunkDuration: 1000,
    sampleRate: 16000,
    onChunk: (chunk) => {
      if (socketService.getStatus().isConnected) {
        socketService.sendAudioChunk(chunk.data, {
          timestamp: chunk.timestamp,
          duration: chunk.duration,
          sampleRate: chunk.sampleRate,
          channels: chunk.channels,
        });
      }
    },
    onError: (err) => {
      console.error('Microphone error:', err);
      setError(err.message || 'Microphone error');
    },
  });

  useEffect(() => {
    setHasPermission(micPermission);
    if (micError) {
      setError(micError);
    }
  }, [micPermission, micError]);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = socketService.connect();

    if (socket) {
      socket.on('connect', () => {
        console.log('✅ Socket connected');
      });

      socket.on('disconnect', () => {
        console.log('❌ Socket disconnected');
      });
    }

    // Don't disconnect on unmount - keep connection for translation screen
    return () => {
      // Only cleanup status checking, keep socket connected
    };
  }, []);

  const handleStartListening = useCallback(async () => {
    try {
      console.log('🎤 Starting listening...');
      await startRecording();
      
      if (socketService.getStatus().isConnected) {
        socketService.startSession({
          sampleRate: 16000,
          channels: 1,
          language: 'punjabi',
        });
      }
      
      setIsListening(true);
      setError(null);
    } catch (err) {
      console.error('❌ Failed to start listening:', err);
      setError(err.message || 'Failed to start listening');
    }
  }, [startRecording]);

  const handleStopListening = useCallback(() => {
    stopRecording();
    if (socketService.getStatus().isConnected) {
      socketService.endSession();
    }
    setIsListening(false);
    
    // Wait a moment for any final segments to arrive, then navigate
    setTimeout(() => {
      router.push('/translation');
    }, 500);
  }, [stopRecording, router]);

  const handleBack = () => {
    if (isListening) {
      handleStopListening();
    }
    router.push('/');
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Back Button */}
      <button
        onClick={handleBack}
        style={{
          position: 'absolute',
          top: '2rem',
          left: '2rem',
          padding: '0.75rem 1.5rem',
          fontSize: '1rem',
          backgroundColor: 'rgba(255,255,255,0.2)',
          color: '#ffffff',
          border: '1px solid rgba(255,255,255,0.3)',
          borderRadius: '8px',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          zIndex: 10,
        }}
      >
        ← Back
      </button>

      <div style={{
        textAlign: 'center',
        zIndex: 1,
      }}>
        {/* Title */}
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: '700',
          color: '#ffffff',
          marginBottom: '3rem',
          textShadow: '0 2px 10px rgba(0,0,0,0.2)',
        }}>
          {isListening ? '🎤 Listening...' : 'Ready to Listen'}
        </h1>

        {/* Error Messages */}
        {error && (
          <div style={{
            marginBottom: '2rem',
            padding: '1rem 1.5rem',
            background: 'rgba(220, 53, 69, 0.2)',
            border: '1px solid rgba(220, 53, 69, 0.5)',
            borderRadius: '8px',
            color: '#ffffff',
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Microphone Permission Warning */}
        {hasPermission === false && (
          <div style={{
            marginBottom: '2rem',
            padding: '1rem 1.5rem',
            background: 'rgba(255, 193, 7, 0.2)',
            border: '1px solid rgba(255, 193, 7, 0.5)',
            borderRadius: '8px',
            color: '#ffffff',
          }}>
            <strong>⚠️ Microphone Access Required</strong>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9rem' }}>
              Please allow microphone access to use this feature.
            </p>
          </div>
        )}

        {/* Pulse Animation Circle */}
        <div style={{
          position: 'relative',
          width: '300px',
          height: '300px',
          margin: '0 auto 3rem',
        }}>
          {/* Outer pulse rings */}
          {isListening && (
            <>
              <div
                className="pulse-ring pulse-ring-1"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '300px',
                  height: '300px',
                  borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.6)',
                  animation: 'pulse 2s infinite',
                }}
              />
              <div
                className="pulse-ring pulse-ring-2"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '300px',
                  height: '300px',
                  borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.4)',
                  animation: 'pulse 2s infinite 0.5s',
                }}
              />
              <div
                className="pulse-ring pulse-ring-3"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '300px',
                  height: '300px',
                  borderRadius: '50%',
                  border: '3px solid rgba(255,255,255,0.2)',
                  animation: 'pulse 2s infinite 1s',
                }}
              />
            </>
          )}

          {/* Center microphone icon */}
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '150px',
            height: '150px',
            borderRadius: '50%',
            background: isListening ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '4rem',
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
            transition: 'all 0.3s ease',
          }}>
            🎤
          </div>
        </div>

        {/* Control Buttons */}
        {!isListening ? (
          <button
            onClick={handleStartListening}
            disabled={hasPermission === false || !socketService.getStatus().isConnected}
            style={{
              padding: '1.25rem 3rem',
              fontSize: '1.2rem',
              fontWeight: '600',
              backgroundColor: hasPermission !== false && socketService.getStatus().isConnected ? '#ffffff' : 'rgba(255,255,255,0.5)',
              color: hasPermission !== false && socketService.getStatus().isConnected ? '#667eea' : 'rgba(255,255,255,0.7)',
              border: 'none',
              borderRadius: '12px',
              cursor: hasPermission !== false && socketService.getStatus().isConnected ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              transition: 'all 0.3s ease',
            }}
          >
            Start Listening
          </button>
        ) : (
          <button
            onClick={handleStopListening}
            style={{
              padding: '1.25rem 3rem',
              fontSize: '1.2rem',
              fontWeight: '600',
              backgroundColor: '#dc3545',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              transition: 'all 0.3s ease',
            }}
          >
            Stop & View Translation
          </button>
        )}

        {/* Status Text */}
        {isListening && (
          <p style={{
            marginTop: '2rem',
            color: 'rgba(255,255,255,0.9)',
            fontSize: '1.1rem',
          }}>
            Listening for Punjabi audio...
          </p>
        )}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.8);
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.5);
            opacity: 0;
          }
        }
        
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes micPulse {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            box-shadow: 0 8px 24px rgba(0,0,0,0.2);
          }
          50% {
            transform: translate(-50%, -50%) scale(1.05);
            box-shadow: 0 12px 32px rgba(0,0,0,0.3);
          }
        }
      `}</style>
    </div>
  );
}

