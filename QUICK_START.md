# Quick Start Guide

## Prerequisites

- Node.js 20.x (use `nvm install` if you have nvm)
- MongoDB (local or Atlas)
- Redis (local or cloud)
- Spotify Developer Account
- OpenAI API Key

## Initial Setup (5 minutes)

### 1. Clone and Install
```bash
# Clone repository
git clone <repo-url>
cd punjabiLyricsTranslation

# Install Node version (if using nvm)
nvm install
nvm use

# Install dependencies
cd server && npm install
cd ../client && npm install
```

### 2. Environment Setup
```bash
# Copy example files
cp server/.env.example server/.env
cp client/.env.example client/.env

# Edit server/.env with your keys:
# - OPENAI_API_KEY
# - SPOTIFY_CLIENT_ID
# - SPOTIFY_CLIENT_SECRET
# - JWT_SECRET (generate: openssl rand -hex 32)
# - MONGODB_URI
# - REDIS_URL

# Edit client/.env with:
# - NEXT_PUBLIC_API_URL=http://localhost:3001
# - NEXT_PUBLIC_SPOTIFY_CLIENT_ID
```

### 3. Start Services
```bash
# Terminal 1: MongoDB (if local)
mongod

# Terminal 2: Redis (if local)
redis-server

# Or use cloud services (MongoDB Atlas, Redis Cloud)
```

### 4. Seed Database
```bash
cd server
npm run seed:admin
# Creates admin user: admin@example.com / admin123
```

### 5. Start Development Servers
```bash
# Terminal 1: Backend
cd server
npm run dev
# Server runs on http://localhost:3001

# Terminal 2: Frontend
cd client
npm run dev
# Client runs on http://localhost:3000
```

## Verify Installation

### Backend Health Check
```bash
curl http://localhost:3001/health
# Should return: {"status":"ok"}
```

### Frontend Check
Open http://localhost:3000 in browser - should see home page

### Admin Login Test
```bash
curl -X POST http://localhost:3001/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
# Should return JWT token
```

## Development Workflow

### 1. Create Feature Branch
```bash
git checkout develop
git pull origin develop
git checkout -b feature/phase-1-express-setup
```

### 2. Make Changes
- Write code
- Write tests
- Update documentation

### 3. Test Locally
```bash
# Run tests
npm test

# Check linting
npm run lint

# Format code
npm run format
```

### 4. Commit Changes
```bash
git add .
git commit -m "feat(server): initialize Express application"
# Use conventional commit format
```

### 5. Push and Create PR
```bash
git push origin feature/phase-1-express-setup
# Create PR on GitHub
```

## Common Commands

### Server
```bash
npm run dev          # Start dev server
npm test             # Run tests
npm run lint         # Check code
npm run seed:admin   # Seed admin user
```

### Client
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm test             # Run tests
```

### Database
```bash
npm run db:seed      # Seed sample data
npm run db:reset     # Reset database (careful!)
```

## Troubleshooting

### Port Already in Use
```bash
# Find process
lsof -ti:3001
# Kill process
kill -9 <PID>
```

### MongoDB Connection Error
```bash
# Check MongoDB is running
mongosh
# Or verify connection string in .env
```

### Redis Connection Error
```bash
# Check Redis is running
redis-cli ping
# Should return: PONG
```

### Module Not Found
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### Environment Variables Not Loading
```bash
# Verify .env file exists
ls -la server/.env
# Check variables are loaded
node -e "require('dotenv').config(); console.log(process.env.NODE_ENV)"
```

## Next Steps

1. Follow the [Development Plan](./DEVELOPMENT_PLAN.md) phase by phase
2. Refer to [Testing Guide](./TESTING_GUIDE.md) for testing procedures
3. Check [API Documentation](./API_DOCUMENTATION.md) for endpoint details

## Getting Help

- Check existing issues on GitHub
- Review code comments
- Consult phase-specific documentation
- Ask in team chat/standup

## Project Structure Overview

```
punjabiLyricsTranslation/
├── client/          # React/Next.js frontend
├── server/          # Express backend
├── shared/          # Shared types/utilities
└── docs/            # Documentation
```

## Development Phases

Follow phases in order:
1. Phase 0: Project Setup ✅
2. Phase 1: Backend Foundation
3. Phase 2: Database Models
4. Phase 3: Song Identification
5. Phase 4: Spotify Mode
6. Phase 5: Mic Mode
7. Phase 6: Orchestration
8. Phase 7: Frontend UI
9. Phase 8: Admin Dashboard
10. Phase 9: SEO Pages
11. Phase 10: Testing
12. Phase 11: Deployment

See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for detailed steps.

