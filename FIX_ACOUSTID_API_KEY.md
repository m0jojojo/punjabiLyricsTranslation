# Fixing Invalid AcoustID API Key Error

## Error Message
```
AcoustID API error: 400 { error: { code: 4, message: 'invalid API key' }, status: 'error' }
```

## What This Means
- The API key in your `.env` file is invalid
- The key might be incorrect, expired, or not properly formatted

## Solution

### Step 1: Get a Valid API Key

1. **Visit AcoustID API Key Registration:**
   - Go to: https://acoustid.org/api-key
   - Or: https://acoustid.org/webservice

2. **Register Your Application:**
   - Click "Register your application"
   - Fill in the form:
     - **Application name:** Punjabi Lyrics Translation
     - **Application version:** 1.0.0
     - **Website:** (your website or GitHub repo URL)
   - Accept the terms of service
   - Click "Submit"

3. **Get Your API Key:**
   - After registration, you'll receive an API key
   - It should be a long alphanumeric string (typically 32+ characters)
   - Copy the ENTIRE key

### Step 2: Update .env File

1. **Open the .env file:**
   ```
   C:\Users\m0j0\Documents\punjabiLyricsTranslation\server\.env
   ```

2. **Find the line:**
   ```
   ACOUSTID_API_KEY=old_key_here
   ```

3. **Replace with your new key:**
   ```
   ACOUSTID_API_KEY=your_new_api_key_here
   ```

4. **Important formatting:**
   - No spaces around the `=` sign
   - No quotes around the key
   - Each variable on its own line
   - No trailing spaces

### Step 3: Restart Server

After updating the key:
```bash
# Stop the current server (Ctrl+C in the PowerShell window)
# Then restart:
cd server
npm run dev
```

### Step 4: Verify

Test again:
```bash
node scripts/test-identify-api.js path/to/audio.mp3
```

You should NOT see:
- `invalid API key` error
- `ACOUSTID_API_KEY not set` warning

## Common Mistakes

### ❌ Wrong Format
```env
# WRONG - with spaces
ACOUSTID_API_KEY = your_key_here

# WRONG - with quotes
ACOUSTID_API_KEY="your_key_here"

# WRONG - incomplete key
ACOUSTID_API_KEY=abc123  # (too short, incomplete)
```

### ✅ Correct Format
```env
# CORRECT
ACOUSTID_API_KEY=your_complete_api_key_here
```

## Verification

To check if your key is valid:

1. **Check key length:**
   - Valid keys are usually 32+ characters
   - Very short keys (10 characters) are likely incomplete

2. **Test the key:**
   ```bash
   # Check if key loads
   node -e "require('dotenv').config(); console.log('Key length:', process.env.ACOUSTID_API_KEY?.length || 0)"
   ```

3. **Check server logs:**
   - If you see `invalid API key` → key is wrong
   - If you see `ACOUSTID_API_KEY not set` → key not loaded
   - If no errors → key is working!

## Still Having Issues?

1. **Double-check the key:**
   - Make sure you copied the entire key
   - No extra spaces or characters
   - Key is from https://acoustid.org/api-key

2. **Try registering again:**
   - Sometimes keys need email verification
   - Check your email after registration

3. **Check AcoustID status:**
   - Visit: https://acoustid.org/
   - Make sure the service is operational

## Links

- AcoustID API Key: https://acoustid.org/api-key
- AcoustID Web Service: https://acoustid.org/webservice
- API Documentation: https://acoustid.org/webservice#lookup

