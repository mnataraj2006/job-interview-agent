# CareerPilot — Backend Authentication Module

Production-grade authentication system built with **Node.js + Express + TypeScript + MongoDB**.

---

## Features

| Feature | Implementation |
|---------|---------------|
| User Registration | Email + bcrypt password + JWT |
| User Login | Credential verification + JWT pair |
| Token Refresh | Refresh token rotation + reuse detection |
| Logout | Token invalidation from DB |
| Google OAuth 2.0 | Passport.js + JWT issuance |
| Protected Routes | JWT middleware (`authenticateUser`) |
| Rate Limiting | Tiered per-route rate limits |
| Input Validation | Zod schemas on all endpoints |
| Error Handling | Global centralized error handler |
| Logging | Winston (file + console) |
| API Documentation | Swagger UI |

---

## Project Structure

```
src/
├── app.ts                     # Express bootstrap + middleware chain
├── config/
│   ├── env.config.ts          # Zod-validated environment variables
│   ├── database.config.ts     # MongoDB connection manager
│   ├── passport.config.ts     # Google OAuth strategy
│   └── swagger.config.ts      # OpenAPI spec
├── controllers/
│   └── auth.controller.ts     # HTTP layer (thin)
├── services/
│   └── auth.service.ts        # Business logic
├── repositories/
│   ├── IUserRepository.ts     # Repository interface (contract)
│   └── user.repository.ts     # MongoDB implementation
├── models/
│   └── user.model.ts          # Mongoose schema + document interface
├── middleware/
│   ├── auth.middleware.ts     # JWT authentication guard
│   ├── validate.middleware.ts # Zod validation runner
│   ├── rateLimit.middleware.ts# Tiered rate limiters
│   └── errorHandler.middleware.ts # Global error handler
├── routes/
│   ├── auth.routes.ts         # Auth endpoints
│   └── index.ts               # Route aggregator
├── dto/
│   └── auth.dto.ts            # Data Transfer Objects
├── validators/
│   └── auth.validator.ts      # Zod schemas
├── utils/
│   ├── jwt.util.ts            # Token generation/verification
│   ├── password.util.ts       # bcrypt helpers
│   ├── logger.ts              # Winston logger
│   └── response.util.ts       # Standardized response helpers
└── types/
    ├── errors.types.ts        # Error classes + error codes
    └── global.types.ts        # Express augmentation + shared types
```

---

## API Endpoints

```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Login with email + password
POST   /api/auth/refresh           Rotate refresh token → new access token
POST   /api/auth/logout            Invalidate refresh token  [Protected]
GET    /api/auth/profile           Get current user profile  [Protected]
GET    /api/auth/google            Initiate Google OAuth
GET    /api/auth/google/callback   Google OAuth callback
GET    /health                     Health check
GET    /api/docs                   Swagger UI (dev only)
```

---

## Request / Response Format

**Success:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { "id": "...", "name": "...", "email": "..." },
    "accessToken": "eyJhbGci...",
    "refreshToken": "eyJhbGci..."
  }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Invalid email or password",
  "errorCode": "INVALID_CREDENTIALS"
}
```

**Validation Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errorCode": "VALIDATION_ERROR",
  "details": {
    "email": ["Please provide a valid email address"],
    "password": ["Password must be at least 8 characters"]
  }
}
```

---

## Quick Start

### 1. Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Google Cloud Console project with OAuth 2.0 credentials

### 2. Install Dependencies

```bash
cd backend
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your real values
```

### 4. Generate JWT Secrets

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Run twice — use one for JWT_ACCESS_SECRET, one for JWT_REFRESH_SECRET
```

### 5. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project → APIs & Services → Credentials
3. Create **OAuth 2.0 Client ID** (Web application)
4. Add authorized redirect URI: `http://localhost:5000/api/auth/google/callback`
5. Copy Client ID and Secret to `.env`

### 6. Run Development Server

```bash
npm run dev
```

Server starts at: `http://localhost:5000`  
Swagger UI at: `http://localhost:5000/api/docs`

### 7. Run Tests

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
```

### 8. Build for Production

```bash
npm run build         # Compile TypeScript to dist/
npm start             # Run compiled output
```

---

## Security Design

| Threat | Mitigation |
|--------|------------|
| Brute force login | Rate limiter (10 req/15min on /auth/*) |
| Password exposure | bcrypt hash (12 rounds), `select: false` in model |
| JWT theft (XSS) | Refresh token in HttpOnly Secure cookie |
| CSRF | SameSite=Strict cookie + Bearer token required |
| Token reuse attack | Refresh token family detection → revoke all tokens |
| Injection | Mongoose ODM + Zod validation |
| Large payloads | Body parser limit: 10kb |
| Info disclosure | Generic error messages in production |
| Clickjacking | Helmet X-Frame-Options: DENY |

---

## Token Flow

```
Registration/Login
  → Generate AccessToken (15min) + RefreshToken (7 days)
  → Store RefreshToken hash in MongoDB
  → Set RefreshToken as HttpOnly cookie
  → Return AccessToken in response body

Protected Request
  → Client sends: Authorization: Bearer <accessToken>
  → Middleware verifies JWT signature + expiry
  → req.user is populated with { userId, email, name }

Token Refresh (access token expired)
  → Client sends: POST /api/auth/refresh (cookie auto-sent)
  → Verify refresh token signature
  → Check token exists in DB (not revoked)
  → Rotate: delete old token, issue new pair
  
Token Reuse Detected
  → Old refresh token presented again
  → ALL tokens for that user revoked immediately
  → User must login again (security incident response)
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | No | `development` \| `production` \| `test` |
| `PORT` | No | Server port (default: 5000) |
| `MONGODB_URI` | **Yes** | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | **Yes** | Min 32 chars, cryptographically random |
| `JWT_REFRESH_SECRET` | **Yes** | Min 32 chars, different from access secret |
| `JWT_ACCESS_EXPIRES_IN` | No | Default: `15m` |
| `JWT_REFRESH_EXPIRES_IN` | No | Default: `7d` |
| `GOOGLE_CLIENT_ID` | **Yes** | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | **Yes** | From Google Cloud Console |
| `GOOGLE_CALLBACK_URL` | **Yes** | Must match Console exactly |
| `FRONTEND_URL` | No | Default: `http://localhost:3000` |
| `COOKIE_SECRET` | **Yes** | For signing cookies |
| `BCRYPT_SALT_ROUNDS` | No | Default: 12 |
