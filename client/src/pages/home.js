/**
 * Home Screen
 * Main entry point with navigation to different modes
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import socketService from '../services/socket.service';

export default function Home() {
  const router = useRouter();
  const [isConnected, setIsConnected] = useState(false);
  const [spotifyConnected, setSpotifyConnected] = useState(false);

  // Check Spotify connection status
  useEffect(() => {
    const checkSpotifyStatus = () => {
      const connected = localStorage.getItem('spotifyConnected') === 'true';
      setSpotifyConnected(connected);
    };
    
    checkSpotifyStatus();
    // Check periodically in case status changes in another tab
    const spotifyInterval = setInterval(checkSpotifyStatus, 2000);
    
    return () => clearInterval(spotifyInterval);
  }, []);

  // Initialize Socket.IO connection
  useEffect(() => {
    const socket = socketService.connect();

    // Check initial connection status
    const checkConnection = () => {
      const status = socketService.getStatus();
      setIsConnected(status.isConnected);
    };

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

    return () => {
      clearInterval(statusInterval);
    };
  }, []);

  const handleConnectSpotify = () => {
    // Navigate to Spotify OAuth flow
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    window.location.href = `${backendUrl}/api/auth/spotify/login`;
  };

  const handleStartLiveTranslation = () => {
    router.push('/listening');
  };

  const handleIdentifySong = () => {
    router.push('/identify');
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
    }}>
      <div style={{
        maxWidth: '600px',
        width: '100%',
        textAlign: 'center',
      }}>
        {/* Header */}
        <div style={{ marginBottom: '3rem' }}>
          <h1 style={{
            fontSize: '3rem',
            fontWeight: '700',
            color: '#ffffff',
            marginBottom: '1rem',
            textShadow: '0 2px 10px rgba(0,0,0,0.2)',
          }}>
            🎵 Punjabi Lyrics
          </h1>
          <p style={{
            fontSize: '1.25rem',
            color: 'rgba(255,255,255,0.9)',
            margin: 0,
          }}>
            Real-time translation from Punjabi to English
          </p>
        </div>

        {/* Connection Status */}
        <div style={{
          marginBottom: '2rem',
          padding: '0.75rem 1.5rem',
          background: isConnected ? 'rgba(40, 167, 69, 0.2)' : 'rgba(220, 53, 69, 0.2)',
          borderRadius: '8px',
          border: `1px solid ${isConnected ? 'rgba(40, 167, 69, 0.5)' : 'rgba(220, 53, 69, 0.5)'}`,
          color: '#ffffff',
          fontSize: '0.9rem',
        }}>
          {isConnected ? '✅ Connected to server' : '❌ Not connected - check server'}
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          animation: 'fadeIn 0.3s ease-in',
        }}>
          <button
            onClick={handleStartLiveTranslation}
            disabled={!isConnected}
            style={{
              padding: '1.25rem 2rem',
              fontSize: '1.1rem',
              fontWeight: '600',
              backgroundColor: isConnected ? '#ffffff' : 'rgba(255,255,255,0.5)',
              color: isConnected ? '#667eea' : 'rgba(255,255,255,0.7)',
              border: 'none',
              borderRadius: '12px',
              cursor: isConnected ? 'pointer' : 'not-allowed',
              boxShadow: isConnected ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
              transition: 'all 0.3s ease',
              zIndex: 1,
            }}
            onMouseEnter={(e) => {
              if (isConnected) {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)';
              }
            }}
            onMouseLeave={(e) => {
              if (isConnected) {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
              }
            }}
          >
            🎤 Start Live Translation
          </button>

          <button
            onClick={handleIdentifySong}
            disabled={!isConnected}
            style={{
              padding: '1.25rem 2rem',
              fontSize: '1.1rem',
              fontWeight: '600',
              backgroundColor: isConnected ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)',
              color: isConnected ? '#667eea' : 'rgba(255,255,255,0.7)',
              border: 'none',
              borderRadius: '12px',
              cursor: isConnected ? 'pointer' : 'not-allowed',
              boxShadow: isConnected ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
              transition: 'all 0.3s ease',
              zIndex: 1,
            }}
            onMouseEnter={(e) => {
              if (isConnected) {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)';
              }
            }}
            onMouseLeave={(e) => {
              if (isConnected) {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
              }
            }}
          >
            🔍 Identify Song
          </button>

          <button
            onClick={handleConnectSpotify}
            style={{
              padding: '1.25rem 2rem',
              fontSize: '1.1rem',
              fontWeight: '600',
              backgroundColor: spotifyConnected ? 'rgba(30, 215, 96, 0.9)' : 'rgba(255,255,255,0.9)',
              color: spotifyConnected ? '#ffffff' : '#667eea',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              transition: 'all 0.3s ease',
              zIndex: 1,
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 16px rgba(0,0,0,0.2)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
            }}
          >
            {spotifyConnected ? '✅ Spotify Connected' : '🎧 Connect Spotify'}
          </button>
        </div>

        {/* Footer Info */}
        <div style={{
          marginTop: '3rem',
          padding: '1.5rem',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '12px',
          color: 'rgba(255,255,255,0.8)',
          fontSize: '0.9rem',
        }}>
          <p style={{ margin: '0 0 0.5rem 0' }}>
            <strong>Choose a mode:</strong>
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.5rem', textAlign: 'left' }}>
            <li><strong>Live Translation:</strong> Real-time microphone translation</li>
            <li><strong>Identify Song:</strong> Upload audio to identify and translate</li>
            <li><strong>Spotify:</strong> Connect your Spotify account for instant translations</li>
          </ul>
        </div>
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
      `}</style>
    </div>
  );
}

