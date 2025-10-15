# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**rehab** is a real estate investment tools platform targeting Portuguese investors and agencies. It provides calculators and analysis tools for property investment decisions, including IMT (property transfer tax), LTV, ROI, market analysis, costs, and scenario planning.

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express (ES modules)
- **Data Storage**: File-based JSON store (server/data/)
- **Session Management**: express-session with optional Redis
- **Security**: Helmet, CSRF protection, rate limiting, bcrypt password hashing
- **Testing**: Vitest + Testing Library + MSW
- **Authentication**: Session-based with email verification

## Common Commands

### Development
```bash
npm run dev              # Start Vite dev server (port 5173)
npm run dev:api          # Start Express API server (port 3001)
npm run build            # TypeScript build + Vite production build
npm run preview          # Preview production build
```

### User Management
```bash
npm run user:add         # Create new user via CLI (runs server/createUser.js)
```

### Testing & Quality
```bash
npm test                 # Run all tests once
npm run test:watch       # Run tests in watch mode
npm run lint             # Run ESLint on .ts, .tsx, .js files
```

## Architecture

### Frontend Structure

- **src/main.tsx**: Entry point, router configuration with lazy loading for heavy pages
- **src/pages/**: Top-level page components
  - **tools/**: Real estate calculation tools (7 tools: IMT, LTV, ROI, Market, Costs, Scenarios, Euribor)
  - **Account.tsx**: Large file (67KB) - user account management
  - **Plans.tsx**: Subscription plan management
- **src/components/**: Reusable components
  - **AuthProvider.tsx**: Authentication context
  - **RequireAuth.tsx**: Protected route wrapper
  - **PlanGate.tsx**: Plan-based access control
  - **ToolLayout.tsx**: Consistent layout for tool pages
- **src/sections/**: Landing page sections (Hero, Pricing, FAQ, etc.)
- **src/lib/**: Utility libraries
  - **http.ts**: API client with CSRF token management
  - **auth.ts**: Authentication helpers
  - **pricing.ts**: Price calculation utilities

### Backend Structure

- **server/index.js**: Entry point, loads env and starts server
- **server/app.js**: Express app factory with security middleware
- **server/routes/**: API route handlers
  - **auth.js**: Checkout, login, logout, /me endpoint
  - **subscription.js**: Subscription management
  - **verification.js**: Email verification flow
  - **password.js**: Password reset flow
  - **profile.js**: User profile updates
  - **account.js**: Account deletion
  - **support.js**: Support tickets
- **server/services/**: Business logic
  - **userStore.js**: File-based user data management with normalization and legacy migration
  - **planService.js**: Plan pricing and features
  - **subscriptionService.js**: Subscription logic
- **server/config/**: Configuration
  - **appConfig.js**: Reads env vars and creates config object
  - **session.js**: Session middleware setup with optional Redis
  - **env.js**: Environment file loader
- **server/data/**: JSON file storage (gitignored)
- **server/seeds/**: Demo user creation

### Shared Data

- **shared/plans.json**: Plan definitions (starter, pro, agencias)
- **shared/plans.d.ts**: TypeScript types for plans

## Key Patterns

### Authentication Flow
1. User signs up via `/api/checkout` with plan selection
2. Creates user record with `verification.tokenHash` and sends email (dev mode logs token)
3. User clicks link to `/verificar?token=...` which calls `/api/verify`
4. After verification, user can login via `/api/login`
5. Session stored in cookie, backend checks `req.session.userEmail`

### CSRF Protection
- All non-safe methods (POST, PUT, DELETE) require CSRF token
- Frontend fetches token from `/api/csrf-token` on first mutating request
- Token cached in `src/lib/http.ts` and attached as `X-CSRF-Token` header
- On EBADCSRFTOKEN error, token is invalidated and retried once

### Plan-Based Access Control
- `PlanGate` component wraps protected features
- Checks user's `subscription.planId` against required plan
- Plans hierarchy: starter < pro < agencias

### Data Normalization
- `userStore.js` normalizes data on read to handle legacy formats
- Supports both array and object-based user storage
- Purges cancelled users (where `subscription.cancelAt <= Date.now()`)

## Environment Variables

Required:
- `SESSION_SECRET`: Session encryption key
- `OPENAI_API_KEY`: For AI features (market analysis)

Optional:
- `PORT`: API port (default 3001)
- `FRONT_ORIGIN`: CORS origin (default http://localhost:5173)
- `REDIS_URL`: Redis connection for sessions (falls back to MemoryStore)
- `COOKIE_SECRET`: Cookie signing key (defaults to SESSION_SECRET)
- `CSRF_COOKIE_NAME`: CSRF cookie name (default rehab.csrf)
- `OPENAI_MODEL`: Model to use (default gpt-4o-mini)
- `EXPOSE_DEMO_USERS`: Whether to create demo users (default true in dev)
- `API_RATE_LIMIT_MAX`: Max requests per 15min window

## Testing

- Frontend tests use vitest + jsdom
- Backend tests use vitest + node environment (configured via environmentMatchGlobs)
- MSW for API mocking in frontend tests
- Test file example: `src/pages/Login.test.tsx`, `server/app.test.js`

## Important Notes

### Security Considerations
- Passwords must meet policy in `server/utils/passwordPolicy.js`
- Rate limiting on `/api` (configurable, default 1000/15min) and `/login` (5/15min)
- Helmet configured with CSP disabled in dev for HMR
- Sessions use httpOnly, secure (prod), sameSite cookies
- CSRF tokens signed and httpOnly

### File-Based Storage
- User data stored in `server/data/users.json`
- `writeUsers()` always writes formatted JSON with trailing newline
- Legacy migration from `server/data/users_old.json` on first read
- No database - suitable for MVP/small scale

### Path Aliases
- `@/` resolves to `src/` in both Vite and TypeScript config
- Used extensively in imports: `@/pages/Home`, `@/components/Navbar`

### Tool Pages
All tool pages (in `src/pages/tools/`) follow similar structure:
- Wrapped in `ToolLayout` for consistent navigation
- Use plan gating to restrict access by subscription level
- Contain complex calculation logic and interactive forms
- Some integrate with OpenAI API for analysis (e.g., MercadoTool)

## Git Workflow

Main branch: `main`
Current status: Clean working tree
Recent focus: Tools development, security implementations, landing page updates
