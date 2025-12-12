# Punjabi Lyrics Translation System

A Shazam-style live translation system that translates Punjabi songs to English in real-time, supporting both Spotify integration and live microphone input.

## 🎯 Features

- **Song Identification**: Identify songs using acoustic fingerprinting
- **Spotify Integration**: Fast translation using Spotify lyrics (when available)
- **Live Microphone Mode**: Real-time ASR + translation using Whisper
- **Smart Caching**: Redis caching for instant repeated translations
- **Admin Dashboard**: Manage songs, edit translations, create SEO pages
- **SEO Optimized**: Server-rendered pages with structured data

## 🚀 Quick Start

See [QUICK_START.md](./QUICK_START.md) for detailed setup instructions.

```bash
# Install dependencies
npm install

# Set up environment variables
cp server/.env.example server/.env
cp client/.env.example client/.env

# Start services
npm run dev
```

## 📋 Development Plan

This project follows a phased development approach. See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for the complete development roadmap with:
- Phase-by-phase breakdown
- Git commit strategy
- Local testing procedures
- Detailed implementation steps

## 🧪 Testing

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for comprehensive testing procedures.

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage
```

## 📁 Project Structure

```
punjabiLyricsTranslation/
├── client/          # React/Next.js frontend
├── server/          # Express backend
├── shared/          # Shared types/utilities
└── docs/            # Documentation
```

## 🛠 Tech Stack

### Backend
- Node.js 20.x
- Express.js
- MongoDB (Mongoose)
- Redis
- Socket.IO
- OpenAI (Whisper + GPT)
- BullMQ (Job Queue)

### Frontend
- Next.js
- React
- Socket.IO Client
- Tailwind CSS (or similar)

### Services
- Spotify Web API
- AcoustID (Fingerprinting)
- OpenAI API

## 📝 Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`

## 🔐 Environment Variables

### Server (.env)
```env
OPENAI_API_KEY=your_key
SPOTIFY_CLIENT_ID=your_id
SPOTIFY_CLIENT_SECRET=your_secret
JWT_SECRET=your_secret
MONGODB_URI=mongodb://...
REDIS_URL=redis://localhost:6379
NODE_ENV=development
PORT=3001
```

### Client (.env)
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_id
```

## 📚 Documentation

- [Development Plan](./DEVELOPMENT_PLAN.md) - Complete development roadmap
- [Testing Guide](./TESTING_GUIDE.md) - Testing procedures
- [Quick Start](./QUICK_START.md) - Setup instructions
- [API Documentation](./API_DOCUMENTATION.md) - API endpoints (to be created)

## 🏗 Development Phases

1. ✅ Phase 0: Project Setup & Foundation
2. ⏳ Phase 1: Backend Foundation
3. ⏳ Phase 2: Database Models & Caching
4. ⏳ Phase 3: Song Identification System
5. ⏳ Phase 4: Spotify Mode
6. ⏳ Phase 5: Live Microphone Mode
7. ⏳ Phase 6: Unified Orchestration
8. ⏳ Phase 7: Frontend UI/UX
9. ⏳ Phase 8: Admin Dashboard
10. ⏳ Phase 9: SEO Page Rendering
11. ⏳ Phase 10: Testing & QA
12. ⏳ Phase 11: Deployment & Monitoring

## 🤝 Contributing

1. Create a feature branch from `develop`
2. Follow the commit convention
3. Write tests for new features
4. Update documentation
5. Create a pull request

## 📄 License

[Add your license here]

## 🙋 Support

For questions or issues, please open an issue on GitHub.

