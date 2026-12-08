# AlgoLog 🧠⚡

> **A DSA practice platform that remembers.** Master algorithms through deliberate practice, mistake journaling, blind retries, and spaced repetition.

[![CI](https://github.com/sourodeepsaha2/CodeVita/actions/workflows/ci.yml/badge.svg)](https://github.com/sourodeepsaha2/CodeVita/actions/workflows/ci.yml)
[![Node.js Version](https://img.shields.io/badge/Node.js-v20%2B%20%7C%20v22%2B-green.svg)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-19.x-blue.svg)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Supported-2496ED.svg?logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-ISC-brightgreen.svg)](LICENSE)

---

## 🌟 Why AlgoLog?

Most competitive programming and DSA platforms focus only on the green checkmark: solve a problem once, move on, and forget the underlying patterns a week later.

**AlgoLog introduces mistake memory to algorithm practice:**
- 📝 **Reflection Journal**: Capture *why* an attempt failed, what you learned, and the breakthrough idea behind accepted solutions.
- 🙈 **Blind Retry Mode**: Revisit problem statements with past attempts hidden until you submit a fresh solution from active recall.
- ⏳ **Spaced Repetition Queue**: Automatically schedules reviews (intervals of 1, 2, 4, 7, and 14 days) based on your confidence rating.
- 🎯 **Next-Session Recommendations**: Dynamically guides your next session based on due reviews, weak topic clusters, and curated unsolved problems.

---

## 🏗️ Architecture & Tech Stack

```
AlgoLog/
├── backend/            # Express 5 REST API, Mongoose & Redis services
├── frontend/           # React 19 SPA powered by Vite & TailwindCSS
├── deployment/         # Production Nginx reverse proxy & automated deploy scripts
├── docs/               # Architecture scope & full REST API reference
└── docker-compose.yml  # Multi-container local orchestration
```

- **Frontend**: React 19, Vite 8, React Router 7, TailwindCSS 4, daisyUI 5, Zod
- **Backend**: Node.js 22, Express 5, Mongoose 9, Redis 6/7, Judge0 CE (RapidAPI)
- **Databases**: MongoDB (data persistence) & Redis (token blocklist, rate limiting)
- **DevOps**: Docker, Docker Compose, GitHub Actions CI, Nginx, PM2

---

## 🚀 Quick Start with Docker (Recommended)

Start the full stack (Frontend, Backend, MongoDB, Redis) with a single command:

```bash
docker compose up --build
```

- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:3000](http://localhost:3000)
- **Health Check**: [http://localhost:3000/health](http://localhost:3000/health)

---

## 💻 Manual Local Setup

### 1. Prerequisites
- Node.js `v20+` or `v22+`
- MongoDB running locally or a [MongoDB Atlas](https://www.mongodb.com/atlas) connection URI
- Redis instance (local or [Redis Cloud](https://redis.io/cloud))

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your DB_CONNECT_STRING and Redis credentials

npm install
npm run seed     # Seeds starter practice problems and admin account
npm start        # Starts Express server on http://localhost:3000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev      # Starts Vite dev server on http://localhost:5173
```

---

## 🧪 Testing

Run automated unit tests for reflection scheduling, registration validation, and recommendation algorithms:

```bash
cd backend
npm test
```

---

## 📖 Documentation

- [API Reference](docs/API_REFERENCE.md) — Complete endpoint documentation and request/response schemas.
- [MVP Launch Scope](docs/MVP_SCOPE.md) — Product specifications and learning loop design.
- [Production Nginx Config](deployment/nginx.conf) & [Deployment Script](deployment/deploy.sh) — Guide for AWS EC2 and Linux VPS hosting.
