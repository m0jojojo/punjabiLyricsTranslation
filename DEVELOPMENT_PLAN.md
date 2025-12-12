# Development Plan: Shazam-Style Live Punjabi → English Translation System

## Table of Contents
1. [Git Commit Strategy](#git-commit-strategy)
2. [Project Structure](#project-structure)
3. [Phase-by-Phase Development Plan](#phase-by-phase-development-plan)
4. [Local Testing Procedures](#local-testing-procedures)
5. [Development Workflow](#development-workflow)

---

## Git Commit Strategy

### Commit Message Convention
We follow [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, missing semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks, dependencies, build config
- `perf`: Performance improvements
- `ci`: CI/CD changes

### Branch Strategy
- `main`: Production-ready code
- `develop`: Integration branch for features
- `feature/<phase>-<feature-name>`: Feature branches
- `hotfix/<issue>`: Critical bug fixes

### Commit Examples
```
feat(auth): implement Spotify OAuth flow
fix(translation): handle empty audio chunks gracefully
test(whisper): add unit tests for audio processing
docs(readme): add local setup instructions
```

---

## Project Structure

```
punjabiLyricsTranslation/
├── client/                    # Frontend (React/Next.js)
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   └── utils/
│   ├── public/
│   └── package.json
├── server/                    # Backend (Express/Node.js)
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── workers/
│   ├── tests/
│   └── package.json
├── shared/                    # Shared types/utilities
│   └── types/
├── docker/                    # Docker configs
├── .github/
│   └── workflows/            # CI/CD
├── .nvmrc                     # Node version
├── .editorconfig
├── .gitignore
├── .prettierrc
├── README.md
└── DEVELOPMENT_PLAN.md        # This file
```

---

## Phase-by-Phase Development Plan

### PHASE 0 — Project Setup & Foundation

#### 0.1 Repository & Configuration

**Commits:**
1. `chore(init): initialize monorepo structure`
   - Create `client/` and `server/` directories
   - Initialize both with `npm init -y`

2. `chore(config): add Node.js version management`
   - Create `.nvmrc` with Node 20.x
   - Add Node version check script

3. `docs(readme): add project description and setup guide`
   - Project overview
   - Tech stack
   - Prerequisites

4. `chore(config): add editor configuration files`
   - `.editorconfig` (indentation, charset, etc.)
   - `.gitignore` (Node, OS, IDE files)
   - `.prettierrc` (code formatting rules)

5. `chore(config): add ESLint configuration`
   - ESLint config for both client and server
   - Add lint scripts to package.json

**Local Testing:**
```bash
# Verify Node version
node --version  # Should match .nvmrc

# Verify structure
ls -la client/ server/

# Test gitignore
git status  # Should not show node_modules

# Test formatting
npm run format  # Should format code
```

---

#### 0.2 Environment & Secrets

**Commits:**
1. `chore(env): create environment variable templates`
   - Create `.env.example` in server/
   - Create `.env.example` in client/
   - Document all required variables

2. `docs(env): add environment setup documentation`
   - Add to README.md
   - Include instructions for each service

**Environment Variables:**
```env
# Server .env.example
OPENAI_API_KEY=your_openai_key
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_secret
JWT_SECRET=your_jwt_secret_min_32_chars
MONGODB_URI=mongodb+srv://...
REDIS_URL=redis://localhost:6379
NODE_ENV=development
PORT=3001

# Client .env.example
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_spotify_client_id
```

**Local Testing:**
```bash
# Copy example files
cp server/.env.example server/.env
cp client/.env.example client/.env

# Verify variables are loaded (add test script)
node -e "require('dotenv').config(); console.log(process.env.NODE_ENV)"
```

---

#### 0.3 Infrastructure Prep

**Commits:**
1. `docs(infra): add infrastructure setup guide`
   - MongoDB Atlas setup steps
   - Redis setup (local + cloud options)
   - Spotify Developer Dashboard registration
   - OpenAI API key generation

**Local Testing:**
```bash
# Test MongoDB connection
npm run test:db-connection

# Test Redis connection
npm run test:redis-connection

# Verify Spotify credentials
npm run test:spotify-auth
```

---

### PHASE 1 — Backend Foundation

#### 1.1 Express App Setup

**Commits:**
1. `chore(server): install Express and core dependencies`
   ```json
   {
     "express": "^4.18.2",
     "helmet": "^7.1.0",
     "cors": "^2.8.5",
     "dotenv": "^16.3.1",
     "morgan": "^1.10.0",
     "express-validator": "^7.0.1"
   }
   ```

2. `feat(server): initialize Express application`
   - Create `server/src/app.js`
   - Basic Express setup
   - Health check endpoint

3. `feat(server): add security middleware`
   - Helmet configuration
   - CORS rules (allow client origin)
   - Rate limiting setup

4. `feat(server): add request logging`
   - Morgan middleware (dev: combined, prod: common)
   - Winston logger setup

5. `feat(server): add global error handler`
   - Error middleware
   - 404 handler
   - Error response formatting

6. `feat(server): add server entry point`
   - Create `server/src/server.js`
   - Connect to MongoDB
   - Connect to Redis
   - Start Express server

**Local Testing:**
```bash
# Start server
cd server && npm run dev

# Test health endpoint
curl http://localhost:3001/health

# Test error handling
curl http://localhost:3001/nonexistent

# Check logs
# Should see Morgan logs in console
```

**Test Script:**
```javascript
// server/tests/integration/app.test.js
describe('Express App', () => {
  test('health check returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });
});
```

---

#### 1.2 User & Admin Authentication

**Commits:**
1. `chore(server): install auth dependencies`
   ```json
   {
     "jsonwebtoken": "^9.0.2",
     "bcryptjs": "^2.4.3"
   }
   ```

2. `feat(auth): create Admin model`
   - Create `server/src/models/Admin.js`
   - Schema: email, password (hashed), role, createdAt

3. `feat(auth): implement admin login endpoint`
   - POST `/api/auth/admin/login`
   - Validate email/password
   - Return JWT token

4. `feat(auth): create requireAdmin middleware`
   - Verify JWT token
   - Check admin role
   - Attach admin to request

5. `feat(auth): create admin seed script`
   - `server/scripts/seed-admin.js`
   - Create master admin user
   - Hash password with bcrypt

**Local Testing:**
```bash
# Seed admin user
npm run seed:admin

# Test login
curl -X POST http://localhost:3001/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'

# Test protected route
curl http://localhost:3001/api/admin/songs \
  -H "Authorization: Bearer <token>"
```

**Test Script:**
```javascript
// server/tests/auth/admin.test.js
describe('Admin Auth', () => {
  test('login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: 'admin@test.com', password: 'password' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });
});
```

---

#### 1.3 Spotify OAuth

**Commits:**
1. `chore(server): install Spotify OAuth dependencies`
   ```json
   {
     "axios": "^1.6.2"
   }
   ```

2. `feat(spotify): create Spotify service`
   - `server/src/services/spotify.service.js`
   - OAuth URL generation
   - Token exchange
   - Token refresh logic

3. `feat(spotify): implement login route`
   - GET `/api/auth/spotify/login`
   - Redirect to Spotify OAuth

4. `feat(spotify): implement callback route`
   - GET `/api/auth/spotify/callback`
   - Exchange code for tokens
   - Store tokens in session/DB
   - Redirect to client

5. `feat(spotify): create UserSession model`
   - Store Spotify tokens
   - Refresh token management
   - User metadata

**Local Testing:**
```bash
# Start server
npm run dev

# Navigate to login URL
# http://localhost:3001/api/auth/spotify/login

# Complete OAuth flow
# Verify tokens stored in DB

# Test token refresh
npm run test:spotify-refresh
```

**Test Script:**
```javascript
// server/tests/integration/spotify.test.js
describe('Spotify OAuth', () => {
  test('generates correct OAuth URL', () => {
    const url = spotifyService.getAuthUrl();
    expect(url).toContain('accounts.spotify.com');
  });
});
```

---

### PHASE 2 — Database Models & Caching

#### 2.1 Create Models

**Commits:**
1. `chore(server): install MongoDB dependencies`
   ```json
   {
     "mongoose": "^8.0.3"
   }
   ```

2. `feat(models): create Song model`
   - `server/src/models/Song.js`
   - All fields as specified
   - Indexes on spotifyId, fingerprintIds

3. `feat(models): create SeoPage model`
   - `server/src/models/SeoPage.js`
   - Slug, content sections, status

4. `feat(models): create UserSession model`
   - `server/src/models/UserSession.js`
   - Spotify tokens, user info

5. `feat(models): add model validation`
   - Mongoose validators
   - Custom validation for segments

**Local Testing:**
```bash
# Test model creation
npm run test:models

# Test in MongoDB shell
mongo
> use punjabiLyrics
> db.songs.find()
```

**Test Script:**
```javascript
// server/tests/models/song.test.js
describe('Song Model', () => {
  test('creates song with required fields', async () => {
    const song = new Song({
      spotifyId: 'test123',
      title: 'Test Song',
      artist: 'Test Artist'
    });
    await song.save();
    expect(song._id).toBeDefined();
  });
});
```

---

#### 2.2 Redis Cache

**Commits:**
1. `chore(server): install Redis client`
   ```json
   {
     "ioredis": "^5.3.2"
   }
   ```

2. `feat(cache): create Redis cache service`
   - `server/src/services/cache.service.js`
   - `setSongSegments(id, data, ttl)`
   - `getSongSegments(id)`
   - `deleteSongSegments(id)`

3. `feat(cache): implement TTL policies`
   - 7 days for segments
   - 30 days for song metadata
   - Configurable per cache key

**Local Testing:**
```bash
# Start Redis locally
redis-server

# Test cache operations
npm run test:cache

# Verify in Redis CLI
redis-cli
> KEYS *
> TTL song:segments:123
```

**Test Script:**
```javascript
// server/tests/services/cache.test.js
describe('Cache Service', () => {
  test('sets and gets song segments', async () => {
    const segments = [{ index: 0, text: 'test' }];
    await cacheService.setSongSegments('123', segments);
    const cached = await cacheService.getSongSegments('123');
    expect(cached).toEqual(segments);
  });
});
```

---

### PHASE 3 — Song Identification System

#### 3.1 Integrate Chromaprint/AcoustID

**Commits:**
1. `chore(server): install fingerprinting dependencies`
   ```json
   {
     "chromaprint": "^0.1.0",
     "fluent-ffmpeg": "^2.1.2"
   }
   ```

2. `feat(fingerprint): create fingerprint service`
   - `server/src/services/fingerprint.service.js`
   - `generateFingerprint(buffer)`
   - `lookupSong(fingerprintHash)`

3. `feat(fingerprint): integrate AcoustID API`
   - Query AcoustID database
   - Map to Song model
   - Handle no-match cases

**Local Testing:**
```bash
# Test with sample audio file
npm run test:fingerprint -- test-audio.mp3

# Verify fingerprint generation
# Should output hash string

# Test AcoustID lookup
# Should return song metadata or null
```

**Test Script:**
```javascript
// server/tests/services/fingerprint.test.js
describe('Fingerprint Service', () => {
  test('generates fingerprint from audio buffer', async () => {
    const buffer = fs.readFileSync('test-audio.mp3');
    const fingerprint = await fingerprintService.generateFingerprint(buffer);
    expect(fingerprint).toBeDefined();
    expect(typeof fingerprint).toBe('string');
  });
});
```

---

#### 3.2 Backend API

**Commits:**
1. `feat(api): create audio identification endpoint`
   - POST `/api/identify/audio`
   - Accept multipart/form-data
   - Generate fingerprint
   - Query AcoustID
   - Create/return Song record

2. `feat(api): add audio validation middleware`
   - File size limits (10MB)
   - Audio format validation
   - Duration limits (5-10 seconds)

**Local Testing:**
```bash
# Test with curl
curl -X POST http://localhost:3001/api/identify/audio \
  -F "audio=@test-song.mp3"

# Should return:
# {
#   "song": { ... },
#   "match": true
# }
```

**Test Script:**
```javascript
// server/tests/integration/identify.test.js
describe('Audio Identification', () => {
  test('identifies known song', async () => {
    const res = await request(app)
      .post('/api/identify/audio')
      .attach('audio', 'test-song.mp3');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('song');
  });
});
```

---

#### 3.3 Frontend Prototype

**Commits:**
1. `chore(client): initialize React/Next.js project`
   - Create Next.js app
   - Install dependencies

2. `feat(client): create audio capture component`
   - `client/src/components/AudioCapture.js`
   - Record 5-10 seconds
   - Upload to server

3. `feat(client): create identification UI`
   - Button to start recording
   - Display match result
   - Show loading state

**Local Testing:**
```bash
# Start client
cd client && npm run dev

# Navigate to http://localhost:3000
# Click "Identify Song"
# Record audio
# Verify match displayed
```

---

### PHASE 4 — Spotify Mode

#### 4.1 Track Metadata Retrieval

**Commits:**
1. `feat(spotify): implement track metadata endpoint`
   - GET `/api/song/:spotifyId`
   - Fetch from Spotify API
   - Return song metadata

2. `feat(spotify): implement segments endpoint`
   - GET `/api/song/:spotifyId/segments`
   - Check cache first
   - Return segments or 404

**Local Testing:**
```bash
# Test metadata endpoint
curl http://localhost:3001/api/song/4uLU6hMCjMI75M1A2tKUQC

# Test segments endpoint
curl http://localhost:3001/api/song/4uLU6hMCjMI75M1A2tKUQC/segments
```

---

#### 4.2 Lyrics Integration

**Commits:**
1. `feat(spotify): implement lyrics extraction`
   - Use Spotify Web API (if available)
   - Or client-side SDK
   - Parse lyric lines with timestamps

2. `feat(spotify): create lyrics-to-segments endpoint`
   - POST `/api/song/:spotifyId/generate-from-lyrics`
   - Accept lyric lines
   - Create segment records

**Local Testing:**
```bash
# Test lyrics endpoint
curl -X POST http://localhost:3001/api/song/123/generate-from-lyrics \
  -H "Content-Type: application/json" \
  -d '{"lines": [{"start_ms": 0, "end_ms": 3000, "text": "..."}]}'
```

---

#### 4.3 Translation Logic

**Commits:**
1. `chore(server): install OpenAI SDK`
   ```json
   {
     "openai": "^4.20.0"
   }
   ```

2. `feat(translation): create translation service`
   - `server/src/services/translation.service.js`
   - System prompt for meaning translation
   - Call OpenAI API
   - Parse response

3. `feat(translation): implement segment translation`
   - Translate each lyric line
   - Extract meaning, emotion, context
   - Store in segment model

**Local Testing:**
```bash
# Test translation
npm run test:translation

# Should translate Punjabi text to English meaning
```

**Test Script:**
```javascript
// server/tests/services/translation.test.js
describe('Translation Service', () => {
  test('translates Punjabi text to meaning', async () => {
    const result = await translationService.translateSegment(
      'ਮੈਂ ਤੇਰੇ ਨਾਲ ਹਾਂ'
    );
    expect(result.meaning).toBeDefined();
    expect(result.emotion).toBeDefined();
  });
});
```

---

#### 4.4 Caching

**Commits:**
1. `feat(cache): integrate segment caching`
   - Save to DB after translation
   - Save to Redis with TTL
   - Return cached on subsequent requests

**Local Testing:**
```bash
# First request (should translate)
curl http://localhost:3001/api/song/123/segments

# Second request (should return cached)
curl http://localhost:3001/api/song/123/segments

# Verify Redis has key
redis-cli
> GET song:segments:123
```

---

### PHASE 5 — Live Microphone Mode

#### 5.1 Frontend Mic Recorder

**Commits:**
1. `feat(client): create microphone recorder hook`
   - `client/src/hooks/useMicrophone.js`
   - Request permission
   - Capture PCM audio
   - Chunk into frames

2. `feat(client): integrate Socket.IO client`
   - Install socket.io-client
   - Connect to server
   - Emit audio chunks

**Local Testing:**
```bash
# Start both client and server
# Navigate to mic mode
# Grant microphone permission
# Speak Punjabi
# Verify chunks sent to server (check network tab)
```

---

#### 5.2 Socket.IO Backend

**Commits:**
1. `chore(server): install Socket.IO`
   ```json
   {
     "socket.io": "^4.5.4"
   }
   ```

2. `feat(socket): create socket service`
   - `server/src/services/socket.service.js`
   - Handle audio_chunk events
   - Buffer chunks
   - Send to Whisper

3. `feat(socket): emit translation results`
   - new_segment event
   - Real-time updates to client

**Local Testing:**
```bash
# Start server with Socket.IO
# Connect client
# Send audio chunks
# Verify events received
```

---

#### 5.3 Whisper ASR Pipeline

**Commits:**
1. `chore(server): install Whisper dependencies`
   - OpenAI Whisper API or local model

2. `feat(whisper): create Whisper service`
   - `server/src/services/whisper.service.js`
   - Accept audio chunks
   - Maintain streaming session
   - Return transcribed text with timestamps

**Local Testing:**
```bash
# Test with sample audio
npm run test:whisper -- test-audio.mp3

# Should return:
# {
#   start: 0,
#   end: 5000,
#   text: "transcribed text"
# }
```

**Test Script:**
```javascript
// server/tests/services/whisper.test.js
describe('Whisper Service', () => {
  test('transcribes audio to text', async () => {
    const buffer = fs.readFileSync('test-audio.mp3');
    const result = await whisperService.transcribe(buffer);
    expect(result).toHaveProperty('text');
    expect(result).toHaveProperty('start');
    expect(result).toHaveProperty('end');
  });
});
```

---

#### 5.4 Translation Pipeline

**Commits:**
1. `feat(translation): integrate with Whisper output`
   - Accept Whisper segments
   - Translate in real-time
   - Return meaning interpretation

**Local Testing:**
```bash
# Test full pipeline
# Mic → Whisper → Translation → Socket emit
# Verify client receives segments
```

---

#### 5.5 UI Integration

**Commits:**
1. `feat(client): create live translation UI`
   - Display incoming segments
   - Highlight current line
   - Smooth scroll animations
   - Progress indicator

**Local Testing:**
```bash
# Test UI responsiveness
# Verify smooth animations
# Test on different screen sizes
```

---

### PHASE 6 — Unified Orchestration

#### 6.1 Decision Engine

**Commits:**
1. `feat(orchestration): create decision engine`
   - `server/src/services/orchestration.service.js`
   - Implement decision logic
   - Route to appropriate mode

2. `feat(orchestration): implement fallback chain`
   - Spotify → Cache → Lyrics → Mic
   - Error handling at each step

**Local Testing:**
```bash
# Test each path:
# 1. Spotify + cached → should use cache
# 2. Spotify + no cache + lyrics → should translate
# 3. Spotify + no cache + no lyrics → should use mic
# 4. No Spotify → should identify + cache or mic
```

---

#### 6.2 Controller Routes

**Commits:**
1. `feat(api): create translation start endpoint`
   - POST `/api/start-translation`
   - Accept song ID or audio
   - Trigger orchestration

2. `feat(api): create generation status endpoint`
   - GET `/api/song/:id/status`
   - Return generation progress

**Local Testing:**
```bash
# Test orchestration
curl -X POST http://localhost:3001/api/start-translation \
  -H "Content-Type: application/json" \
  -d '{"spotifyId": "123"}'

# Check status
curl http://localhost:3001/api/song/123/status
```

---

#### 6.3 Worker Queue

**Commits:**
1. `chore(server): install BullMQ`
   ```json
   {
     "bullmq": "^5.0.0",
     "ioredis": "^5.3.2"
   }
   ```

2. `feat(workers): create translation worker`
   - Background job for heavy translation
   - Process queue items
   - Update status

3. `feat(workers): create SEO generation worker`
   - Generate draft pages
   - Queue for processing

**Local Testing:**
```bash
# Start worker process
npm run worker

# Queue translation job
# Verify processing
# Check status updates
```

---

### PHASE 7 — Frontend UI/UX

#### 7.1 Core Screens

**Commits:**
1. `feat(client): create home screen`
   - Connect Spotify button
   - Start Live Translation button
   - Identify Song button

2. `feat(client): create listening screen`
   - Shazam-style pulse animation
   - Visual feedback

3. `feat(client): create translation screen`
   - Current line highlight
   - Previous/next lines
   - Progress bar
   - Mode toggle

**Local Testing:**
```bash
# Test navigation between screens
# Verify all buttons work
# Test responsive design
```

---

#### 7.2 Animations

**Commits:**
1. `feat(client): add fade animations`
   - Fade in/out for lines
   - 200ms transitions

2. `feat(client): add pulse animation`
   - Recognition pulse effect
   - Smooth transitions

**Local Testing:**
```bash
# Test animations are smooth
# Verify no jank
# Test on lower-end devices
```

---

#### 7.3 Error States

**Commits:**
1. `feat(client): add error handling UI`
   - "Song not recognized" message
   - "Lyrics not available" fallback
   - "Microphone denied" error

**Local Testing:**
```bash
# Test each error state
# Verify user-friendly messages
# Test error recovery
```

---

### PHASE 8 — Admin Dashboard

#### 8.1 Admin Login

**Commits:**
1. `feat(client): create admin login page`
   - Login form
   - JWT storage
   - Protected route wrapper

**Local Testing:**
```bash
# Test login flow
# Verify JWT stored
# Test protected routes
```

---

#### 8.2 Song Editing UI

**Commits:**
1. `feat(admin): create song list page`
   - Display all songs
   - Search/filter

2. `feat(admin): create segment editor`
   - Edit meanings
   - Add context
   - Save changes

**Local Testing:**
```bash
# Test CRUD operations
# Verify changes persist
# Test validation
```

---

#### 8.3 SEO Page Creator

**Commits:**
1. `feat(admin): create page generator`
   - Generate draft from segments
   - Markdown/HTML editor
   - Preview mode

2. `feat(admin): implement publish functionality`
   - Publish to `/meaning/:slug`
   - Update status

**Local Testing:**
```bash
# Generate draft page
# Edit content
# Preview
# Publish
# Verify live page
```

---

#### 8.4 DMCA Tools

**Commits:**
1. `feat(admin): add DMCA removal`
   - Remove published page
   - Log DMCA request
   - Audit trail

**Local Testing:**
```bash
# Test page removal
# Verify logging
# Test audit trail
```

---

### PHASE 9 — SEO Page Rendering

#### 9.1 Rendering

**Commits:**
1. `feat(seo): create page template`
   - Title, overview, meanings
   - Cultural context
   - Vocabulary section
   - FAQs

2. `feat(seo): implement SSR rendering`
   - Server-side render pages
   - Dynamic content

**Local Testing:**
```bash
# Test page rendering
# Verify all sections display
# Test with different songs
```

---

#### 9.2 SEO Essentials

**Commits:**
1. `feat(seo): add JSON-LD structured data`
   - MusicRecording schema
   - Article schema
   - FAQ schema

2. `feat(seo): implement sitemap generation`
   - Generate sitemap.xml
   - Include all published pages

3. `feat(seo): add robots.txt`
   - Allow indexing
   - Sitemap reference

**Local Testing:**
```bash
# Test structured data
# Validate with Google Rich Results Test
# Verify sitemap
# Check robots.txt
```

---

### PHASE 10 — Testing & QA

#### 10.1 Automated Tests

**Commits:**
1. `test(unit): add service unit tests`
   - Translation service
   - Whisper service
   - Fingerprint service
   - Spotify service

2. `test(integration): add API integration tests`
   - Mic → Whisper → Translation flow
   - Spotify mode flow
   - Identify + mic fallback

**Local Testing:**
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Target 80%+ coverage
```

---

#### 10.2 Manual Tests

**Commits:**
1. `docs(testing): add manual testing checklist`
   - Device testing matrix
   - Browser compatibility
   - Performance benchmarks

**Local Testing:**
```bash
# Test on iOS Safari
# Test on Android Chrome
# Test on desktop browsers
# Test in noisy environments
```

---

### PHASE 11 — Deployment

#### 11.1 Deployment

**Commits:**
1. `chore(docker): create Dockerfiles`
   - Client Dockerfile
   - Server Dockerfile
   - docker-compose.yml

2. `chore(ci): add CI/CD pipeline`
   - GitHub Actions workflow
   - Build and test
   - Deploy to staging

**Local Testing:**
```bash
# Build Docker images
docker-compose build

# Run locally
docker-compose up

# Test all services
```

---

#### 11.2 Monitoring

**Commits:**
1. `feat(monitoring): integrate Sentry`
   - Error tracking
   - Performance monitoring

2. `feat(monitoring): add logging`
   - Structured logs
   - Log aggregation

**Local Testing:**
```bash
# Trigger errors
# Verify Sentry captures
# Check logs
```

---

#### 11.3 Scaling

**Commits:**
1. `feat(scaling): add rate limiting`
   - Per-user limits
   - API key limits

2. `feat(scaling): optimize Redis pooling`
   - Connection pooling
   - Cache warming

**Local Testing:**
```bash
# Load test
npm run load-test

# Verify rate limits
# Check Redis performance
```

---

### PHASE 12 — Future Enhancements

**Note:** These are post-MVP and can be planned separately.

---

## Local Testing Procedures

### Prerequisites Setup

```bash
# 1. Install Node.js (via nvm)
nvm install
nvm use

# 2. Install dependencies
cd server && npm install
cd ../client && npm install

# 3. Start MongoDB (local or Atlas)
# Local: mongod
# Or use MongoDB Atlas connection string

# 4. Start Redis
redis-server

# 5. Set up environment variables
cp server/.env.example server/.env
cp client/.env.example client/.env
# Edit .env files with your keys
```

### Running Tests

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Development Servers

```bash
# Terminal 1: Backend
cd server
npm run dev

# Terminal 2: Frontend
cd client
npm run dev

# Terminal 3: Worker (if needed)
cd server
npm run worker

# Terminal 4: Redis (if not running as service)
redis-server
```

### Testing Checklist by Phase

#### Phase 0-1: Foundation
- [ ] Server starts without errors
- [ ] Health endpoint returns 200
- [ ] MongoDB connection successful
- [ ] Redis connection successful
- [ ] Admin login works
- [ ] JWT tokens generated correctly

#### Phase 2: Models & Cache
- [ ] Can create Song records
- [ ] Can create SeoPage records
- [ ] Cache sets and retrieves data
- [ ] TTL works correctly

#### Phase 3: Identification
- [ ] Audio fingerprinting generates hash
- [ ] AcoustID lookup returns results
- [ ] Identification endpoint works
- [ ] Frontend can upload and identify

#### Phase 4: Spotify Mode
- [ ] OAuth flow completes
- [ ] Tokens stored correctly
- [ ] Track metadata retrieved
- [ ] Lyrics extracted (if available)
- [ ] Translation works
- [ ] Caching works

#### Phase 5: Mic Mode
- [ ] Microphone permission requested
- [ ] Audio chunks captured
- [ ] Socket.IO connection established
- [ ] Whisper transcribes correctly
- [ ] Translation happens in real-time
- [ ] UI updates smoothly

#### Phase 6: Orchestration
- [ ] Decision engine routes correctly
- [ ] Fallback chain works
- [ ] Worker queue processes jobs
- [ ] Status endpoints return correct state

#### Phase 7-9: UI & SEO
- [ ] All screens render correctly
- [ ] Animations are smooth
- [ ] Error states display properly
- [ ] SEO pages render with structured data
- [ ] Sitemap generates correctly

#### Phase 10-11: Testing & Deployment
- [ ] All tests pass
- [ ] Coverage meets threshold
- [ ] Docker builds successfully
- [ ] CI/CD pipeline works
- [ ] Monitoring captures errors

---

## Development Workflow

### Daily Workflow

1. **Pull latest changes**
   ```bash
   git checkout develop
   git pull origin develop
   ```

2. **Create feature branch**
   ```bash
   git checkout -b feature/phase-1-express-setup
   ```

3. **Make changes and commit**
   ```bash
   git add .
   git commit -m "feat(server): initialize Express application"
   ```

4. **Push and create PR**
   ```bash
   git push origin feature/phase-1-express-setup
   # Create PR on GitHub
   ```

5. **After review, merge to develop**
   ```bash
   git checkout develop
   git merge feature/phase-1-express-setup
   git push origin develop
   ```

### Commit Frequency

- **Small commits**: Commit after each logical unit (e.g., one endpoint, one service)
- **Meaningful commits**: Each commit should be independently testable
- **Atomic commits**: One feature/fix per commit

### Code Review Checklist

- [ ] Code follows style guide
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] No console.logs left
- [ ] Environment variables documented
- [ ] Error handling implemented
- [ ] Security considerations addressed

---

## Additional Resources

### Documentation Files to Create

1. `API_DOCUMENTATION.md` - API endpoints reference
2. `ARCHITECTURE.md` - System architecture overview
3. `DEPLOYMENT.md` - Deployment procedures
4. `TROUBLESHOOTING.md` - Common issues and solutions

### Useful Commands Reference

```bash
# Database
npm run db:seed          # Seed initial data
npm run db:migrate       # Run migrations
npm run db:reset         # Reset database

# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Testing
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report

# Linting
npm run lint             # Check code
npm run lint:fix         # Fix issues
npm run format           # Format code
```

---

## Notes

- **Always test locally before committing**
- **Keep commits small and focused**
- **Write tests alongside features**
- **Update documentation as you go**
- **Follow the commit message convention**
- **Review code before merging to develop**

This plan should be updated as the project evolves. Each phase should be completed and tested before moving to the next.

