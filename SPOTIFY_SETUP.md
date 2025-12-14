# Spotify OAuth Setup Guide

## Important: Redirect URI Configuration

Spotify **DOES allow localhost** redirect URIs, but they must be configured correctly in the Spotify Developer Dashboard.

## Step 1: Configure Redirect URI in Spotify Dashboard

1. Go to https://developer.spotify.com/dashboard
2. Select your app
3. Click "Edit Settings"
4. Under "Redirect URIs", add:
   ```
   http://localhost:3001/api/auth/spotify/callback
   ```
5. **Important**: The URI must match EXACTLY (including http://, port, and path)
6. Click "Add" and then "Save"

## Step 2: Environment Variables

Add to `server/.env`:
```env
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
SPOTIFY_REDIRECT_URI=http://localhost:3001/api/auth/spotify/callback
CLIENT_URL=http://localhost:3000
```

## Alternative Solutions

### Option 1: Use ngrok for Public URL (Recommended for Testing)

If you're having issues with localhost, use ngrok to create a public tunnel:

1. **Install ngrok:**
   ```bash
   # Download from https://ngrok.com/download
   # Or using chocolatey (Windows)
   choco install ngrok
   ```

2. **Start ngrok:**
   ```bash
   ngrok http 3001
   ```

3. **Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

4. **Update Spotify Redirect URI:**
   - In Spotify Dashboard, add: `https://abc123.ngrok.io/api/auth/spotify/callback`

5. **Update environment variables:**
   ```env
   SPOTIFY_REDIRECT_URI=https://abc123.ngrok.io/api/auth/spotify/callback
   CLIENT_URL=https://abc123.ngrok.io
   ```

**Note:** ngrok URLs change each time you restart (unless you have a paid plan). You'll need to update Spotify settings each time.

### Option 2: Use a Development Domain

If you have a domain, you can:
1. Point a subdomain to your local IP (e.g., `dev.yourdomain.com`)
2. Use that in the redirect URI
3. Update your hosts file to point to localhost

### Option 3: Use Production-like Environment

Deploy to a staging environment (Heroku, Railway, Render, etc.) and use that URL.

## Common Issues

### Issue: "Invalid redirect URI"
- **Solution**: Make sure the redirect URI in your code matches EXACTLY what's in Spotify Dashboard
- Check for trailing slashes, http vs https, port numbers

### Issue: "redirect_uri_mismatch"
- **Solution**: The redirect URI in the authorization request doesn't match what's registered
- Verify `SPOTIFY_REDIRECT_URI` in `.env` matches Spotify Dashboard

### Issue: Localhost not working
- **Solution 1**: Make sure you're using `http://` not `https://` for localhost
- **Solution 2**: Try using `127.0.0.1` instead of `localhost`
- **Solution 3**: Use ngrok (Option 1 above)

## Testing the OAuth Flow

1. **Start your server:**
   ```bash
   cd server
   npm run dev
   ```

2. **Navigate to login URL:**
   ```
   http://localhost:3001/api/auth/spotify/login
   ```

3. **You should be redirected to Spotify** to authorize the app

4. **After authorization**, Spotify redirects back to your callback URL

5. **Check the callback** - it should redirect to your client with success

## Verification Checklist

- [ ] Spotify app created in Developer Dashboard
- [ ] Redirect URI added to Spotify Dashboard (exact match)
- [ ] `SPOTIFY_CLIENT_ID` in `.env`
- [ ] `SPOTIFY_CLIENT_SECRET` in `.env`
- [ ] `SPOTIFY_REDIRECT_URI` in `.env` (matches Dashboard)
- [ ] `CLIENT_URL` in `.env` (for redirect after auth)
- [ ] Server running on correct port
- [ ] MongoDB connected (for storing sessions)

## Code Configuration

The redirect URI is configured in:
- `server/src/services/spotify.service.js` - Uses `SPOTIFY_REDIRECT_URI` from env
- `server/src/controllers/spotifyController.js` - Uses `CLIENT_URL` for post-auth redirect

Make sure both match your Spotify Dashboard settings!

