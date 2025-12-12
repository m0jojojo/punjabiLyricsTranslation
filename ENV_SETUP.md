# Environment Variables Setup Guide

## Server Environment Variables

### Required Variables

1. **OPENAI_API_KEY**
   - Get from: https://platform.openai.com/api-keys
   - Used for: Translation and Whisper ASR
   - Format: `sk-...`

2. **SPOTIFY_CLIENT_ID** and **SPOTIFY_CLIENT_SECRET**
   - Get from: https://developer.spotify.com/dashboard
   - Create a new app in Spotify Developer Dashboard
   - Add redirect URI: `http://localhost:3001/api/auth/spotify/callback`
   - Used for: Spotify OAuth and API access

3. **JWT_SECRET**
   - Generate with: `openssl rand -hex 32`
   - Minimum 32 characters
   - Used for: Admin authentication tokens

4. **MONGODB_URI**
   - Get from: MongoDB Atlas (https://www.mongodb.com/cloud/atlas)
   - Format: `mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority`
   - Used for: Database storage

5. **REDIS_URL**
   - Local: `redis://localhost:6379`
   - Cloud: `redis://default:password@host:port`
   - Get from: Redis Cloud or run locally
   - Used for: Caching and sessions

6. **ACOUSTID_API_KEY**
   - Get from: https://acoustid.org/api-key
   - Create account and request API key
   - Used for: Audio fingerprinting and song identification
   - Optional: Service works without it but won't identify unknown songs

### Optional Variables

- **PORT**: Server port (default: 3001)
- **NODE_ENV**: Environment mode (development/production)
- **CORS_ORIGIN**: Allowed CORS origins
- **MAX_FILE_SIZE**: Maximum upload size in bytes
- **UPLOAD_DIR**: Directory for file uploads

## Client Environment Variables

### Required Variables

1. **NEXT_PUBLIC_API_URL**
   - Backend API URL
   - Development: `http://localhost:3001`
   - Production: Your production API URL

2. **NEXT_PUBLIC_SPOTIFY_CLIENT_ID**
   - Same as server SPOTIFY_CLIENT_ID
   - Used for: Client-side Spotify SDK

3. **NEXT_PUBLIC_SPOTIFY_REDIRECT_URI**
   - Must match Spotify app settings
   - Development: `http://localhost:3000/auth/spotify/callback`

## Setup Steps

1. Copy example files:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env.local
   ```

2. Fill in all required variables

3. Never commit `.env` or `.env.local` files (they're in .gitignore)

4. For production, use environment variable management:
   - GitHub Secrets (for CI/CD)
   - Vercel Environment Variables (for Next.js)
   - AWS Secrets Manager
   - Doppler
   - HashiCorp Vault

## Security Notes

- Never commit secrets to git
- Use different secrets for development and production
- Rotate secrets regularly
- Use environment-specific values
- Restrict API key permissions when possible

