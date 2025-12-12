# Infrastructure Setup Guide

This document outlines the external services and infrastructure needed for the Punjabi Lyrics Translation System.

## Required Services

### 1. MongoDB Atlas

**Purpose:** Database storage for songs, segments, SEO pages, and user sessions.

**Setup Steps:**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account (M0 cluster is free)
3. Create a new cluster (choose region closest to you)
4. Create a database user:
   - Go to Database Access → Add New Database User
   - Choose Password authentication
   - Save username and password securely
5. Whitelist IP addresses:
   - Go to Network Access → Add IP Address
   - For development: Add Current IP Address
   - For production: Add your server IP or 0.0.0.0/0 (less secure)
6. Get connection string:
   - Go to Clusters → Connect → Connect your application
   - Copy connection string
   - Replace `<password>` with your database user password
   - Add to `MONGODB_URI` in `.env`

**Connection String Format:**
```
mongodb+srv://<username>:<password>@cluster.mongodb.net/punjabiLyrics?retryWrites=true&w=majority
```

---

### 2. Redis

**Purpose:** Caching song segments and session management.

**Option A: Local Redis (Development)**
```bash
# Install Redis (varies by OS)
# Windows: Use WSL or Docker
# macOS: brew install redis
# Linux: sudo apt-get install redis-server

# Start Redis
redis-server

# Test connection
redis-cli ping  # Should return PONG
```

**Option B: Redis Cloud (Production)**
1. Go to https://redis.com/try-free/
2. Sign up for free account
3. Create a database
4. Get connection URL from dashboard
5. Add to `REDIS_URL` in `.env`

**Connection String Format:**
```
redis://default:<password>@<host>:<port>
```

---

### 3. OpenAI Account

**Purpose:** Translation API and Whisper ASR.

**Setup Steps:**
1. Go to https://platform.openai.com/
2. Create account or sign in
3. Go to API Keys: https://platform.openai.com/api-keys
4. Create new secret key
5. Copy key immediately (won't be shown again)
6. Add to `OPENAI_API_KEY` in `.env`
7. Set up billing (required for API usage)
8. Set usage limits to control costs

**Cost Considerations:**
- GPT-4: More expensive, better quality
- GPT-3.5-turbo: Cheaper, good for most translations
- Whisper API: Pay per minute of audio

**Rate Limits:**
- Monitor usage in dashboard
- Set up alerts for high usage
- Consider implementing rate limiting in application

---

### 4. Spotify Developer Account

**Purpose:** OAuth authentication and track metadata/lyrics.

**Setup Steps:**
1. Go to https://developer.spotify.com/dashboard
2. Log in with Spotify account
3. Create a new app:
   - Click "Create app"
   - Fill in app name and description
   - Accept terms
4. Get credentials:
   - Copy Client ID
   - Click "Show client secret" and copy
   - Add both to `.env` files
5. Configure redirect URIs:
   - Go to app settings
   - Add redirect URI: `http://localhost:3001/api/auth/spotify/callback`
   - For production: Add your production callback URL
6. Request API access (if needed for lyrics):
   - Some endpoints may require approval
   - Check Spotify Web API documentation

**Note:** Spotify lyrics availability varies by region and track.

---

### 5. S3 Bucket (Optional)

**Purpose:** Store admin-uploaded audio files or assets.

**Setup Steps:**
1. AWS Account: https://aws.amazon.com/
2. Go to S3 Console
3. Create bucket:
   - Choose unique name
   - Select region
   - Configure permissions (private recommended)
4. Create IAM user with S3 access:
   - Generate access key and secret
   - Add to `.env` if implementing file uploads

**Alternative:** Use other object storage (Cloudflare R2, DigitalOcean Spaces, etc.)

---

## Service Status Checklist

Before starting development, ensure:

- [ ] MongoDB Atlas cluster created and accessible
- [ ] Redis instance running (local or cloud)
- [ ] OpenAI API key created and billing configured
- [ ] Spotify Developer app created
- [ ] All credentials added to `.env` files
- [ ] Connection strings tested

## Testing Connections

### Test MongoDB Connection
```bash
# Using mongosh
mongosh "your_connection_string"

# Or test in Node.js
node -e "require('mongoose').connect(process.env.MONGODB_URI).then(() => console.log('Connected')).catch(console.error)"
```

### Test Redis Connection
```bash
# Using redis-cli
redis-cli -u "your_redis_url" ping

# Should return: PONG
```

### Test OpenAI API
```bash
# Using curl
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### Test Spotify API
```bash
# Test OAuth flow manually
# Navigate to: http://localhost:3001/api/auth/spotify/login
```

## Cost Estimates (Monthly)

**Development/Testing:**
- MongoDB Atlas (M0): Free
- Redis Cloud (30MB): Free
- OpenAI API: ~$5-20 (depending on usage)
- Spotify API: Free
- **Total: ~$5-20/month**

**Production (Low Traffic):**
- MongoDB Atlas (M10): ~$57/month
- Redis Cloud (100MB): ~$10/month
- OpenAI API: ~$50-200/month
- AWS S3: ~$1-5/month
- **Total: ~$118-272/month**

**Production (High Traffic):**
- Scale based on usage
- Consider caching strategies to reduce API costs
- Monitor OpenAI usage closely

## Security Best Practices

1. **Never commit secrets** - Use `.env` files (in `.gitignore`)
2. **Rotate keys regularly** - Especially if exposed
3. **Use environment-specific keys** - Different keys for dev/prod
4. **Restrict API permissions** - Only grant necessary access
5. **Monitor usage** - Set up alerts for unusual activity
6. **Use secrets management** - For production, use proper secrets management tools

## Next Steps

After completing infrastructure setup:
1. Verify all services are accessible
2. Test connections from your development environment
3. Proceed to Phase 1: Backend Foundation

