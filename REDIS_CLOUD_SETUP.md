# Redis Cloud Setup Guide

## Getting Your Redis Cloud Connection URL

1. **Log in to Redis Cloud**:
   - Go to: https://redis.com/cloud/console/
   - Sign in to your account

2. **Find Your Database**:
   - Click on your database/subscription
   - Go to the "Configuration" or "Connect" section

3. **Get Connection Details**:
   - Look for "Public endpoint" or "Connection string"
   - You'll see something like:
     ```
     redis-17326.crce182.ap-south-1-1.ec2.cloud.redislabs.com:17326
     ```

4. **Get Your Password**:
   - Look for "Default user password" or "Access Control & Security"
   - Copy the password (it might be hidden, click "Show" to reveal it)

5. **Format the Full URL**:
   ```
   redis://default:YOUR_PASSWORD@redis-17326.crce182.ap-south-1-1.ec2.cloud.redislabs.com:17326
   ```
   
   Replace:
   - `YOUR_PASSWORD` with your actual password
   - The host and port with your actual values

## Update .env File

In `server/.env`, update the `REDIS_URL` line:

```env
REDIS_URL=redis://default:your_password@redis-17326.crce182.ap-south-1-1.ec2.cloud.redislabs.com:17326
```

**Important**: 
- Don't include spaces around the `=`
- Don't use quotes around the URL
- Make sure the password is correct (case-sensitive)

## Test the Connection

After updating, test the connection:

```powershell
cd server
node -e "require('dotenv').config(); const Redis = require('ioredis'); const r = new Redis(process.env.REDIS_URL); r.ping().then(() => { console.log('✅ Connected!'); process.exit(0); }).catch((err) => { console.log('❌ Error:', err.message); process.exit(1); });"
```

## Restart Server

After updating the `.env` file, restart your server:

```powershell
# Stop the server (Ctrl+C)
# Then restart:
npm run dev
```

You should see:
```
✅ Redis Connected
```

Instead of:
```
❌ Redis connection error
```

## Troubleshooting

### "NOAUTH Authentication required"
- **Cause**: Missing or incorrect password in URL
- **Fix**: Check your password in Redis Cloud dashboard and update the URL

### "Connection refused"
- **Cause**: Wrong host/port or database is not active
- **Fix**: Verify the host and port in Redis Cloud dashboard

### "ENOTFOUND" or "getaddrinfo ENOTFOUND"
- **Cause**: Incorrect hostname
- **Fix**: Double-check the hostname in your Redis Cloud dashboard

### URL Format Issues
Make sure your URL follows this exact format:
```
redis://default:password@host:port
```

No spaces, no quotes, password must be URL-encoded if it contains special characters.

