const spotifyService = require('../services/spotify.service');
const UserSession = require('../models/UserSession');

/**
 * Generate OAuth URL and redirect to Spotify
 */
const spotifyLogin = (req, res) => {
  try {
    // Generate state for CSRF protection (optional but recommended)
    const state = req.query.state || Math.random().toString(36).substring(7);

    // Store state in session if you're using sessions
    // For now, we'll include it in the redirect URL
    const authUrl = spotifyService.getAuthUrl(state);

    res.redirect(authUrl);
  } catch (error) {
    console.error('Spotify login error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to initiate Spotify login',
    });
  }
};

/**
 * Handle OAuth callback from Spotify
 */
const spotifyCallback = async (req, res) => {
  try {
    const { code, error, state } = req.query;

    // Handle errors from Spotify
    if (error) {
      return res.redirect(
        `${process.env.CLIENT_URL || 'http://localhost:3000'}/auth/spotify/error?error=${encodeURIComponent(error)}`
      );
    }

    if (!code) {
      return res.redirect(
        `${process.env.CLIENT_URL || 'http://localhost:3000'}/auth/spotify/error?error=no_code`
      );
    }

    // Exchange code for tokens
    const tokenData = await spotifyService.exchangeCodeForToken(code);

    // Get user profile
    const userProfile = await spotifyService.getUserProfile(tokenData.accessToken);

    // Calculate token expiration
    const tokenExpiresAt = new Date();
    tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + tokenData.expiresIn);

    // Create or update user session
    const sessionData = {
      spotifyId: userProfile.spotifyId,
      displayName: userProfile.displayName,
      email: userProfile.email,
      accessToken: tokenData.accessToken,
      refreshToken: tokenData.refreshToken,
      tokenExpiresAt,
      scope: tokenData.scope,
      country: userProfile.country,
      product: userProfile.product,
      lastActiveAt: new Date(),
    };

    const userSession = await UserSession.findOneAndUpdate(
      { spotifyId: userProfile.spotifyId },
      sessionData,
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    // Redirect to client with success
    // In production, you might want to create a session/JWT and redirect with that
    const redirectUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/auth/spotify/success?spotifyId=${userProfile.spotifyId}`;
    res.redirect(redirectUrl);
  } catch (error) {
    console.error('Spotify callback error:', error);
    res.redirect(
      `${process.env.CLIENT_URL || 'http://localhost:3000'}/auth/spotify/error?error=${encodeURIComponent(error.message)}`
    );
  }
};

/**
 * Get current user session
 */
const getCurrentSession = async (req, res) => {
  try {
    const { spotifyId } = req.params;

    const session = await UserSession.findOne({ spotifyId });

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User session not found',
      });
    }

    // Check if token is expired
    if (session.isTokenExpired()) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Token expired. Please reconnect your Spotify account.',
      });
    }

    // Update last active time
    await session.updateLastActive();

    res.status(200).json({
      success: true,
      session: {
        spotifyId: session.spotifyId,
        displayName: session.displayName,
        email: session.email,
        country: session.country,
        product: session.product,
        lastActiveAt: session.lastActiveAt,
      },
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to get session',
    });
  }
};

/**
 * Refresh access token
 */
const refreshToken = async (req, res) => {
  try {
    const { spotifyId } = req.params;

    const session = await UserSession.findOne({ spotifyId });

    if (!session) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User session not found',
      });
    }

    // Refresh the token
    const tokenData = await spotifyService.refreshAccessToken(session.refreshToken);

    // Update session
    const tokenExpiresAt = new Date();
    tokenExpiresAt.setSeconds(tokenExpiresAt.getSeconds() + tokenData.expiresIn);

    session.accessToken = tokenData.accessToken;
    if (tokenData.refreshToken) {
      session.refreshToken = tokenData.refreshToken;
    }
    session.tokenExpiresAt = tokenExpiresAt;
    await session.save();

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to refresh token',
    });
  }
};

module.exports = {
  spotifyLogin,
  spotifyCallback,
  getCurrentSession,
  refreshToken,
};

