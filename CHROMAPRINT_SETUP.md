# Chromaprint (fpcalc) Setup Guide

## Overview

Chromaprint is required for audio fingerprinting in the song identification system. This guide helps you install and configure it on Windows.

## Installation Options

### Option 1: Manual Download (Recommended - No Admin Rights Needed)

1. **Download fpcalc.exe:**
   - Visit: https://github.com/acoustid/chromaprint/releases/latest
   - Download: `chromaprint-fpcalc-1.5.1-windows-x86_64.zip` (or latest version)
   - Extract `fpcalc.exe` from the zip file

2. **Place in Directory:**
   ```powershell
   # Create directory (if not exists)
   mkdir C:\chromaprint
   
   # Copy fpcalc.exe to C:\chromaprint\
   ```

3. **Configure Environment Variable:**
   
   Add to your `server/.env` file:
   ```env
   FPCALC_PATH=C:\chromaprint\fpcalc.exe
   ```
   
   Or set system environment variable:
   - Open System Properties > Environment Variables
   - Add new variable: `FPCALC_PATH=C:\chromaprint\fpcalc.exe`
   - Restart terminal/server

### Option 2: Add to PATH

1. Download and extract fpcalc.exe to `C:\chromaprint\`

2. Add to PATH:
   - Open System Properties > Environment Variables
   - Edit PATH variable
   - Add: `C:\chromaprint`
   - Restart terminal

3. Verify:
   ```powershell
   fpcalc -version
   ```

### Option 3: Chocolatey (Requires Admin Rights)

```powershell
# Run PowerShell as Administrator
choco install chromaprint -y
```

After installation, verify:
```powershell
fpcalc -version
```

## Verification

Test that fpcalc is working:

```powershell
# If using FPCALC_PATH env var
$env:FPCALC_PATH = "C:\chromaprint\fpcalc.exe"
& $env:FPCALC_PATH -version

# Or if in PATH
fpcalc -version
```

## Testing with API

Once installed, test the audio identification:

```bash
# Using the test script
node server/scripts/test-identify-api.js path/to/audio.mp3

# Or with curl
curl -X POST http://localhost:3001/api/identify/audio -F "audio=@path/to/audio.mp3"
```

## Troubleshooting

### Error: "fpcalc not found"

**Solution 1:** Set FPCALC_PATH in `.env`:
```env
FPCALC_PATH=C:\chromaprint\fpcalc.exe
```

**Solution 2:** Add to PATH and restart terminal

**Solution 3:** Use full path in code (already supported via FPCALC_PATH)

### Error: "Service Unavailable" (503)

This means fpcalc is not accessible. Check:
1. Is fpcalc.exe in the specified location?
2. Is FPCALC_PATH set correctly in `.env`?
3. Did you restart the server after setting the env var?

### Error: "Access Denied"

If using Chocolatey, run PowerShell as Administrator.

## Quick Setup (Recommended)

1. Download: https://github.com/acoustid/chromaprint/releases/latest
2. Extract `fpcalc.exe` to `C:\chromaprint\`
3. Add to `server/.env`:
   ```
   FPCALC_PATH=C:\chromaprint\fpcalc.exe
   ```
4. Restart server
5. Done! ✅

## Links

- Chromaprint GitHub: https://github.com/acoustid/chromaprint
- AcoustID Website: https://acoustid.org/chromaprint
- Releases: https://github.com/acoustid/chromaprint/releases

