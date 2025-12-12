# Spotify Redirect URI Fix

## Important Update

According to [Spotify's official documentation](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri), **`localhost` is NOT allowed as a redirect URI**.

### Requirements from Spotify:

1. **Use HTTPS** for redirect URIs, unless using a loopback address
2. **For loopback addresses**, use explicit IPv4 or IPv6:
   - `http://127.0.0.1:PORT` ✅
   - `http://[::1]:PORT` ✅ (IPv6)
   - `http://localhost:PORT` ❌ **NOT ALLOWED**

### What Changed:

The default redirect URI has been updated from:
```
http://localhost:3001/api/auth/spotify/callback  ❌
```

To:
```
http://127.0.0.1:3001/api/auth/spotify/callback  ✅
```

### Action Required:

1. **Update Spotify Developer Dashboard:**
   - Go to: https://developer.spotify.com/dashboard
   - Select your app
   - Click "Edit Settings"
   - Remove any `localhost` redirect URIs
   - Add: `http://127.0.0.1:3001/api/auth/spotify/callback`
   - Click "Add" then "Save"

2. **Update your `.env` file (optional):**
   ```env
   SPOTIFY_REDIRECT_URI=http://127.0.0.1:3001/api/auth/spotify/callback
   ```
   If not set, the code will use `127.0.0.1` by default.

### Testing:

After updating the Spotify Dashboard, test the OAuth flow:
```
http://127.0.0.1:3001/api/auth/spotify/login
```

Or you can still use `localhost` in your browser - it will resolve to `127.0.0.1`:
```
http://localhost:3001/api/auth/spotify/login
```

The important part is that the **redirect URI registered in Spotify Dashboard** must use `127.0.0.1`, not `localhost`.

### References:

- [Spotify Redirect URI Documentation](https://developer.spotify.com/documentation/web-api/concepts/redirect_uri)
- Effective date: April 9, 2025 (new apps)
- Migration deadline: November 2025 (all apps)

