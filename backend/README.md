# QR Wave Backend API

Production-ready Node.js + Express REST API for the QR Wave SaaS platform.

## Quick Start

```bash
cd backend
npm install
cp .env.example .env        # edit if needed
npm run db:seed             # seed plans + demo user
npm run dev                 # start with hot reload
```

Server runs at **http://localhost:5000**

## Demo Credentials

| Email | Password | Plan |
|-------|----------|------|
| demo@qrwave.app | Demo@1234 | Pro |

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start production server |
| `npm run dev` | Start with `--watch` (auto-reload) |
| `npm run db:seed` | Seed plans + demo user + sample data |

## API Endpoints

All routes are prefixed with `/api`.

### Public
- `GET /health` — health check + DB stats
- `GET /plans` — list active plans
- `POST /auth/signup` — create account
- `POST /auth/signin` — login
- `POST /auth/google` — Google OAuth
- `POST /auth/refresh` — refresh JWT
- `POST /qr/generate/png` — generate PNG without saving
- `GET /r/:slug` — QR redirect handler

### Protected (Bearer token required)
- `GET /auth/me` — current user + plan + settings
- `POST /qr` — create QR code
- `GET /qr` — list user's QR codes (paginated)
- `GET /analytics/dashboard` — dashboard stats
- `GET /billing/subscription` — subscription info
- `POST /links` — create short link (Pro+)
- `POST /qr/bulk` — bulk generate (Business)

## Response Format

```json
{ "success": true, "data": { ... } }
{ "success": false, "message": "Error message", "code": "ERROR_CODE" }
```

## Database

JSON file at `data/db.json` — auto-created on first run. No native modules required.

## Environment Variables

See `.env.example` for all options. Critical vars:

- `JWT_SECRET` — access token signing key
- `JWT_REFRESH_SECRET` — refresh token signing key
- `FRONTEND_URL` — CORS origin (default: http://localhost:3000)
- `PORT` — server port (default: 5000)

## Tech Stack

Express · JWT · bcryptjs · qrcode · express-validator · express-rate-limit · helmet · cors · multer · nodemailer · ua-parser-js
