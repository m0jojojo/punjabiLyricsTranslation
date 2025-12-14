# Redis Setup Guide for Windows

## Option 1: Install Redis using WSL (Recommended)

If you have Windows Subsystem for Linux (WSL) installed:

```bash
# In WSL terminal
sudo apt update
sudo apt install redis-server
sudo service redis-server start
```

Then update your `.env` file:
```
REDIS_URL=redis://localhost:6379
```

## Option 2: Install Redis using Memurai (Windows Native)

Memurai is a Redis-compatible server for Windows:

1. **Download Memurai**:
   - Visit: https://www.memurai.com/get-memurai
   - Download the free developer edition

2. **Install Memurai**:
   - Run the installer
   - Follow the installation wizard
   - Memurai will run as a Windows service

3. **Verify Installation**:
   ```powershell
   # Check if Memurai service is running
   Get-Service Memurai
   ```

4. **Update .env file**:
   ```
   REDIS_URL=redis://localhost:6379
   ```

## Option 3: Use Docker (If Docker is installed)

```powershell
# Run Redis in Docker container
docker run -d -p 6379:6379 --name redis redis:latest

# Verify it's running
docker ps
```

## Option 4: Use Redis Cloud (Free Tier)

1. **Sign up for Redis Cloud**:
   - Visit: https://redis.com/try-free/
   - Create a free account
   - Create a new database

2. **Get connection URL**:
   - Copy the connection URL from Redis Cloud dashboard
   - Format: `redis://default:password@host:port`

3. **Update .env file**:
   ```
   REDIS_URL=redis://default:your_password@your_host:port
   ```

## Verify Redis Connection

After installation, test the connection:

```powershell
# Test using redis-cli (if installed)
redis-cli ping
# Should return: PONG

# Or test from Node.js
node -e "const Redis = require('ioredis'); const r = new Redis('redis://localhost:6379'); r.ping().then(console.log).catch(console.error);"
```

## Troubleshooting

### Redis connection errors:
1. **Check if Redis is running**:
   ```powershell
   # For Memurai
   Get-Service Memurai
   
   # For WSL
   wsl sudo service redis-server status
   
   # For Docker
   docker ps | findstr redis
   ```

2. **Check port 6379**:
   ```powershell
   netstat -an | findstr 6379
   ```

3. **Check firewall**:
   - Ensure port 6379 is not blocked by Windows Firewall

4. **Verify REDIS_URL in .env**:
   - Make sure `REDIS_URL` is set correctly
   - Default: `redis://localhost:6379`

## Note

The application will continue to work without Redis, but caching features will be disabled. You'll see warnings in the console, but the app won't crash.

