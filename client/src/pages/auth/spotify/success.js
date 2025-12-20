/**
 * Spotify OAuth Success Page
 * Handles successful Spotify authentication callback
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';

export default function SpotifySuccess() {
  const router = useRouter();
  const [spotifyId, setSpotifyId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get spotifyId from query params
    const { spotifyId: id } = router.query;
    if (id) {
      setSpotifyId(id);
      setLoading(false);
      
      // Store Spotify connection status in localStorage
      localStorage.setItem('spotifyConnected', 'true');
      localStorage.setItem('spotifyId', id);
      
      // Redirect to home after 3 seconds
      const timer = setTimeout(() => {
        router.push('/home');
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [router.query]);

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
          ✅
        </div>
        <h1 style={{
          fontSize: '2rem',
          fontWeight: '700',
          color: '#212529',
          marginBottom: '1rem',
        }}>
          Spotify Connected!
        </h1>
        <p style={{
          fontSize: '1.1rem',
          color: '#6c757d',
          marginBottom: '2rem',
        }}>
          Your Spotify account has been successfully connected.
          {spotifyId && (
            <span style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.9rem' }}>
              Account ID: {spotifyId}
            </span>
          )}
        </p>
        <p style={{
          fontSize: '0.9rem',
          color: '#6c757d',
          marginBottom: '2rem',
        }}>
          Redirecting to home page in 3 seconds...
        </p>
        <Link href="/home">
          <button style={{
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
            Go to Home
          </button>
        </Link>
      </div>
    </div>
  );
}

