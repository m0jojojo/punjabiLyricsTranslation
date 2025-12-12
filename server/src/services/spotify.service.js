const axios = require('axios');

class SpotifyService {
  constructor() {
    this.clientId = process.env.SPOTIFY_CLIENT_ID;
    this.clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    // Spotify doesn't allow 'localhost' - must use 127.0.0.1 or [::1] for loopback
    this.redirectUri = process.env.SPOTIFY_REDIRECT_URI || 'http://127.0.0.1:3001/api/auth/spotify/callback';
    this.baseUrl = 'https://accounts.spotify.com';
    this.apiUrl = 'https://api.spotify.com/v1';
  }

  /**
   * Generate Spotify OAuth authorization URL
   * @param {string} state - Optional state parameter for CSRF protection
   * @returns {string} Authorization URL
   */
  getAuthUrl(state = null) {
    const params = new URLSearchParams({
      client_id: this.clientId,
      response_type: 'code',
      redirect_uri: this.redirectUri,
      scope: 'user-read-private user-read-email user-read-playback-state user-read-currently-playing user-read-recently-played',
      ...(state && { state }),
    });

    return `${this.baseUrl}/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   * @param {string} code - Authorization code from callback
   * @returns {Promise<Object>} Token response with access_token, refresh_token, etc.
   */
  async exchangeCodeForToken(code) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/token`,
        new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: this.redirectUri,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`,
          },
        }
      );

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
        expiresIn: response.data.expires_in,
        tokenType: response.data.token_type,
        scope: response.data.scope,
      };
    } catch (error) {
      console.error('Spotify token exchange error:', error.response?.data || error.message);
      throw new Error('Failed to exchange code for token');
    }
  }

  /**
   * Refresh access token using refresh token
   * @param {string} refreshToken - Refresh token
   * @returns {Promise<Object>} New token response
   */
  async refreshAccessToken(refreshToken) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/token`,
        new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`,
          },
        }
      );

      return {
        accessToken: response.data.access_token,
        expiresIn: response.data.expires_in,
        tokenType: response.data.token_type,
        ...(response.data.refresh_token && { refreshToken: response.data.refresh_token }),
      };
    } catch (error) {
      console.error('Spotify token refresh error:', error.response?.data || error.message);
      throw new Error('Failed to refresh access token');
    }
  }

  /**
   * Get current user's profile
   * @param {string} accessToken - Access token
   * @returns {Promise<Object>} User profile
   */
  async getUserProfile(accessToken) {
    try {
      const response = await axios.get(`${this.apiUrl}/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return {
        spotifyId: response.data.id,
        displayName: response.data.display_name,
        email: response.data.email,
        country: response.data.country,
        images: response.data.images,
        product: response.data.product, // free, premium, etc.
      };
    } catch (error) {
      console.error('Spotify get user profile error:', error.response?.data || error.message);
      throw new Error('Failed to get user profile');
    }
  }

  /**
   * Get currently playing track
   * @param {string} accessToken - Access token
   * @returns {Promise<Object|null>} Currently playing track or null
   */
  async getCurrentlyPlaying(accessToken) {
    try {
      const response = await axios.get(`${this.apiUrl}/me/player/currently-playing`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.status === 204 || !response.data) {
        return null; // Nothing is currently playing
      }

      return {
        track: response.data.item,
        isPlaying: response.data.is_playing,
        progressMs: response.data.progress_ms,
        timestamp: response.data.timestamp,
      };
    } catch (error) {
      if (error.response?.status === 204) {
        return null; // Nothing is currently playing
      }
      console.error('Spotify get currently playing error:', error.response?.data || error.message);
      throw new Error('Failed to get currently playing track');
    }
  }

  /**
   * Get track by ID
   * @param {string} accessToken - Access token
   * @param {string} trackId - Spotify track ID
   * @returns {Promise<Object>} Track details
   */
  async getTrack(accessToken, trackId) {
    try {
      const response = await axios.get(`${this.apiUrl}/tracks/${trackId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return response.data;
    } catch (error) {
      console.error('Spotify get track error:', error.response?.data || error.message);
      throw new Error('Failed to get track');
    }
  }
}

module.exports = new SpotifyService();

