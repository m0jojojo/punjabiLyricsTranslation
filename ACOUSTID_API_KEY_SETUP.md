# AcoustID API Key Setup

## Why You Need an API Key

AcoustID requires an API key to perform song lookups. Without it:
- ✅ Fingerprint generation still works (using fpcalc)
- ❌ Song lookup is skipped (returns null)
- ❌ API returns 404 (song not found)

## How to Get an API Key

1. **Visit AcoustID Website:**
   - Go to: https://acoustid.org/api-key
   - Or: https://acoustid.org/webservice

2. **Register Your Application:**
   - Click "Register your application"
   - Fill in application details:
     - Application name: "Punjabi Lyrics Translation"
     - Application version: "1.0.0"
     - Website: (your website or GitHub repo)
   - Accept terms of service

3. **Get Your API Key:**
   - After registration, you'll receive an API key
   - Format: Usually a long alphanumeric string
   - Example: `abc123def456ghi789...`

4. **Add to Environment:**
   ```env
   # In server/.env file
   ACOUSTID_API_KEY=your_api_key_here
   ```

5. **Restart Server:**
   ```bash
   # Stop and restart your server to load the new env var
   npm run dev
   ```

## Free Tier Limits

AcoustID offers a free tier with:
- **Rate Limits:** ~200 requests per day (varies)
- **No Credit Card Required**
- **Suitable for:** Development and testing
- **For Production:** Consider upgrading if you need higher limits

## Verification

After adding the API key, test it:

```bash
# Check if key is loaded
node -e "require('dotenv').config(); console.log('API Key:', process.env.ACOUSTID_API_KEY ? 'Set' : 'Not set');"

# Test identification
node server/scripts/test-identify-api.js path/to/audio.mp3
```

If the API key is working, you should see:
- ✅ Fingerprint generated
- ✅ AcoustID lookup attempted
- ✅ Song information returned (if found in database)

## Troubleshooting

### "ACOUSTID_API_KEY not set" Warning

**Solution:** Add the key to `server/.env` and restart server

### "AcoustID API error" in Logs

**Possible causes:**
- Invalid API key
- Rate limit exceeded
- Network issues
- API temporarily unavailable

**Solution:** 
- Verify API key is correct
- Check AcoustID status
- Wait and retry if rate limited

### Still Getting 404 After Adding Key

**This is normal if:**
- Song is not in AcoustID database
- Audio quality is too low
- Audio clip is too short

**Solution:** Try with a well-known commercial song

## Code Behavior

The fingerprint service checks for the API key:

```javascript
async lookupSong(fingerprint, duration) {
  if (!this.acoustidApiKey) {
    console.warn('⚠️  ACOUSTID_API_KEY not set. Skipping AcoustID lookup.');
    return null;  // Returns null, no API call made
  }
  // ... makes API call if key exists
}
```

Without the key:
- Fingerprint is still generated ✅
- Lookup is skipped ❌
- Returns 404 (not found) ❌

With the key:
- Fingerprint is generated ✅
- Lookup is attempted ✅
- Returns song info if found ✅

## Links

- AcoustID API Key Registration: https://acoustid.org/api-key
- AcoustID Web Service Docs: https://acoustid.org/webservice
- API Documentation: https://acoustid.org/webservice#lookup

