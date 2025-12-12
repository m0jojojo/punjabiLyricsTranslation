# Testing Guide

## Quick Start Testing

### Prerequisites
```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your keys

# Start services
redis-server  # In separate terminal
mongod        # Or use MongoDB Atlas
```

### Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## Test Structure

```
server/
├── tests/
│   ├── unit/           # Unit tests for services
│   ├── integration/    # API endpoint tests
│   ├── models/         # Model tests
│   └── fixtures/       # Test data
```

## Testing by Phase

### Phase 0-1: Foundation Tests

**Test Files:**
- `tests/integration/app.test.js` - Express app setup
- `tests/auth/admin.test.js` - Admin authentication
- `tests/integration/spotify.test.js` - Spotify OAuth

**Run:**
```bash
npm run test:phase-1
```

**Manual Checks:**
- [ ] Server starts on port 3001
- [ ] Health endpoint: `curl http://localhost:3001/health`
- [ ] Admin login works
- [ ] Spotify OAuth redirects correctly

---

### Phase 2: Models & Cache Tests

**Test Files:**
- `tests/models/song.test.js` - Song model
- `tests/models/seoPage.test.js` - SEO page model
- `tests/services/cache.test.js` - Redis caching

**Run:**
```bash
npm run test:phase-2
```

**Manual Checks:**
- [ ] Can create Song in MongoDB
- [ ] Cache sets/gets work
- [ ] TTL expires correctly

---

### Phase 3: Identification Tests

**Test Files:**
- `tests/services/fingerprint.test.js` - Fingerprinting
- `tests/integration/identify.test.js` - Audio identification API

**Run:**
```bash
npm run test:phase-3
```

**Manual Checks:**
- [ ] Upload audio file via API
- [ ] Fingerprint generated
- [ ] Song identified correctly

---

### Phase 4: Spotify Mode Tests

**Test Files:**
- `tests/services/spotify.test.js` - Spotify service
- `tests/services/translation.test.js` - Translation service
- `tests/integration/spotify-mode.test.js` - Full flow

**Run:**
```bash
npm run test:phase-4
```

**Manual Checks:**
- [ ] Connect Spotify account
- [ ] Fetch track metadata
- [ ] Translate lyrics
- [ ] Cache segments

---

### Phase 5: Mic Mode Tests

**Test Files:**
- `tests/services/whisper.test.js` - Whisper ASR
- `tests/integration/socket.test.js` - Socket.IO
- `tests/integration/mic-mode.test.js` - Full mic flow

**Run:**
```bash
npm run test:phase-5
```

**Manual Checks:**
- [ ] Microphone permission granted
- [ ] Audio chunks sent via Socket.IO
- [ ] Real-time transcription works
- [ ] Translation updates in UI

---

### Phase 6: Orchestration Tests

**Test Files:**
- `tests/services/orchestration.test.js` - Decision engine
- `tests/integration/orchestration.test.js` - Full orchestration

**Run:**
```bash
npm run test:phase-6
```

**Manual Checks:**
- [ ] Spotify + cached → uses cache
- [ ] Spotify + no cache + lyrics → translates
- [ ] Spotify + no cache + no lyrics → mic mode
- [ ] No Spotify → identifies or mic mode

---

## Test Data

### Sample Audio Files
Place test audio files in `server/tests/fixtures/audio/`:
- `test-song.mp3` - Known Punjabi song (5-10 seconds)
- `noise-sample.mp3` - Background noise test
- `silence.mp3` - Empty audio test

### Mock Data
Use fixtures in `server/tests/fixtures/`:
- `songs.json` - Sample song data
- `segments.json` - Sample segment data
- `spotify-responses.json` - Mock Spotify API responses

## Continuous Testing

### Pre-commit Hooks
```bash
# Install husky
npm install --save-dev husky

# Add pre-commit hook
npx husky add .husky/pre-commit "npm test"
```

### CI/CD Testing
Tests run automatically on:
- Pull requests
- Pushes to `develop` branch
- Before deployment

## Performance Testing

### Load Testing
```bash
# Install artillery
npm install -g artillery

# Run load test
artillery run tests/load/identify-api.yml
```

### Stress Testing
```bash
# Test concurrent requests
npm run test:stress

# Test memory leaks
npm run test:memory
```

## Debugging Failed Tests

### Common Issues

1. **Database connection errors**
   ```bash
   # Check MongoDB is running
   mongosh
   ```

2. **Redis connection errors**
   ```bash
   # Check Redis is running
   redis-cli ping
   ```

3. **Port already in use**
   ```bash
   # Kill process on port 3001
   lsof -ti:3001 | xargs kill
   ```

4. **Environment variables missing**
   ```bash
   # Verify .env file exists
   cat .env
   ```

### Verbose Test Output
```bash
# Run with verbose output
npm test -- --verbose

# Run specific test file
npm test -- tests/services/translation.test.js

# Run with debugger
node --inspect-brk node_modules/.bin/jest tests/services/translation.test.js
```

## Test Coverage Goals

- **Minimum**: 70% overall coverage
- **Target**: 80% overall coverage
- **Critical paths**: 90%+ coverage
  - Authentication
  - Translation service
  - Payment processing (if applicable)
  - Error handling

## Writing Good Tests

### Unit Test Example
```javascript
describe('TranslationService', () => {
  beforeEach(() => {
    // Setup
  });

  afterEach(() => {
    // Cleanup
  });

  test('translates Punjabi text correctly', async () => {
    const result = await translationService.translate('ਮੈਂ ਤੇਰੇ ਨਾਲ ਹਾਂ');
    expect(result.meaning).toBe('I am with you');
    expect(result.emotion).toBe('affectionate');
  });

  test('handles empty input gracefully', async () => {
    await expect(
      translationService.translate('')
    ).rejects.toThrow('Empty input');
  });
});
```

### Integration Test Example
```javascript
describe('POST /api/identify/audio', () => {
  test('identifies known song', async () => {
    const res = await request(app)
      .post('/api/identify/audio')
      .attach('audio', 'tests/fixtures/audio/test-song.mp3')
      .expect(200);

    expect(res.body).toHaveProperty('song');
    expect(res.body.song.title).toBeDefined();
  });
});
```

## Test Maintenance

### Regular Tasks
- [ ] Update test data monthly
- [ ] Review and update mocks when APIs change
- [ ] Remove obsolete tests
- [ ] Update coverage thresholds
- [ ] Review flaky tests

### Test Review Checklist
- [ ] Tests are independent (no shared state)
- [ ] Tests are fast (< 100ms per test)
- [ ] Tests are deterministic
- [ ] Tests cover edge cases
- [ ] Tests have clear names
- [ ] Tests include cleanup

