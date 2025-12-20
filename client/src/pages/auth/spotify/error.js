/**
 * Spotify OAuth Error Page
 * Handles Spotify authentication errors
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';

export default function SpotifyError() {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get error from query params
    const { error: errorParam } = router.query;
    if (errorParam) {
      setError(errorParam);
      setLoading(false);
      
      // Store error in localStorage for debugging
      localStorage.setItem('spotifyError', errorParam);
    } else {
      setError('Unknown error occurred');
      setLoading(false);
    }
  }, [router.query]);

  const getErrorMessage = (errorCode) => {
    const errorMessages = {
      'access_denied': 'You denied access to your Spotify account. Please try again and grant the necessary permissions.',
      'no_code': 'No authorization code received from Spotify. Please try again.',
      'invalid_state': 'Invalid state parameter. This may be a security issue. Please try again.',
      'server_error': 'Spotify server error. Please try again later.',
      'invalid_grant': 'Invalid authorization code. Please try connecting again.',
    };
    
    return errorMessages[errorCode] || `An error occurred: ${errorCode}`;
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}>
        <div style={{
          textAlign: 'center',
          color: '#ffffff',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⏳</div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      padding: '2rem',
    }}>
      <div style={{
        maxWidth: '500px',
        width: '100%',
        background: '#ffffff',
        borderRadius: '16px',
        padding: '3rem',
        textAlign: 'center',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      }}>
        <div style={{
          fontSize: '4rem',
          marginBottom: '1.5rem',
        }}>
          ❌
        </div>
        <h1 style={{
          fontSize: '2rem',
          fontWeight: '700',
          color: '#212529',
          marginBottom: '1rem',
        }}>
          Connection Failed
        </h1>
        <p style={{
          fontSize: '1.1rem',
          color: '#6c757d',
          marginBottom: '2rem',
          lineHeight: '1.6',
        }}>
          {getErrorMessage(error)}
        </p>
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center',
        }}>
          <Link href="/home">
            <button style={{
              padding: '0.75rem 2rem',
              fontSize: '1rem',
              fontWeight: '600',
              backgroundColor: '#6c757d',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(108, 117, 125, 0.3)',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 16px rgba(108, 117, 125, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(108, 117, 125, 0.3)';
            }}
            >
              Go to Home
            </button>
          </Link>
          <button
            onClick={() => {
              const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
              window.location.href = `${backendUrl}/api/auth/spotify/login`;
            }}
            style={{
              padding: '0.75rem 2rem',
              fontSize: '1rem',
              fontWeight: '600',
              backgroundColor: '#667eea',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
            }}
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}

