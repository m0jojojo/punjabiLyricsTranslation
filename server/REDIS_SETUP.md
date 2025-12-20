# Redis Setup Guide for Windows

## Quick Options

### Option 1: Use WSL (Recommended for Development)

If you have WSL installed:

```bash
# In WSL terminal
sudo apt update
sudo apt install redis-server
sudo service redis-server start

# Verify it's running
redis-cli ping
# Should return: PONG
```

Then Redis will be accessible from Windows at `localhost:6379`.

---

### Option 2: Use Memurai (Windows Native)

1. Download Memurai from: https://www.memurai.com/get-memurai
2. Install it (it's Redis-compatible)
3. It will run as a Windows service automatically
4. Verify: `redis-cli ping` (if redis-cli is installed) or check Windows Services

---

### Option 3: Use Cloud Redis (Easiest for Testing)

#### Upstash (Free Tier Available)
1. Sign up at: https://upstash.com/
2. Create a Redis database
3. Copy the Redis URL
4. Add to `server/.env`:
   ```
   REDIS_URL=redis://your-upstash-url:6379
   REDIS_HOST=your-upstash-host
   REDIS_PORT=6379
   ```

#### Redis Cloud (Free Tier Available)
1. Sign up at: https://redis.com/try-free/
2. Create a database
3. Copy connection details
4. Add to `server/.env`:
   ```
   REDIS_URL=redis://username:password@host:port
   ```

---

### Option 4: Docker (If Docker Desktop is Installed)

```powershell
# Pull and run Redis
docker run -d -p 6379:6379 --name redis redis:latest

# Verify
docker ps
```

---

## Verify Redis is Running

After installation, test the connection:

```powershell
# If redis-cli is available
redis-cli ping
# Should return: PONG

# Or test from Node.js
cd server
node -e "const Redis = require('ioredis'); const r = new Redis(); r.ping().then(res => { console.log('Redis:', res === 'PONG' ? '✅ Running' : '❌ Not responding'); r.quit(); });"
```

---

## Configuration

Redis connection is configured in:
- `server/src/services/cache.service.js` - Uses `REDIS_URL` or defaults to `redis://localhost:6379`
- `server/src/workers/queues.js` - Uses `REDIS_HOST` and `REDIS_PORT` or defaults to `localhost:6379`

Add to `server/.env`:
```
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## Troubleshooting

### Connection Refused Error
- **Cause**: Redis is not running
- **Fix**: Start Redis using one of the methods above

### Port Already in Use
- **Cause**: Another Redis instance is running
- **Fix**: Stop the other instance or change the port in `.env`

### Authentication Required
- **Cause**: Redis is password-protected
- **Fix**: Add password to connection string: `redis://:password@host:port`

---

## For Development/Testing

If you just want to test the workers without installing Redis locally, **Option 3 (Cloud Redis)** is the fastest:
1. Sign up for free Upstash account (takes 2 minutes)
2. Create Redis database
3. Copy the connection URL
4. Add to `.env` file
5. Restart servers and workers

