# AGENTS.md

## Project

Next.js 16 App Router app ("doc-host-app") — hosts personalized HTML growth plans at `/<slug>`, tracks visitor engagement, and provides a dashboard for lead management. Deployed on Vercel.

## Commands

- `npm run dev` — dev server (port 3000)
- `npm run build` — production build
- `npm run lint` — ESLint (no typecheck; project is plain JS)
- `npm run deploy` — `next build && vercel deploy --prebuilt --prod`
- `node scripts/seed.js` — seed MongoDB from `data/documents.json` (upserts by slug)

## Environment

- `MONGO_URI` — **required**. MongoDB connection string.
- `DASHBOARD_PASSWORD` / `AUTH_SECRET` — dashboard login password. Defaults to `admin` if unset.
- Stored in `.env.local` (gitignored).

## Architecture

- **MongoDB** database name: `doc-host-app`. Collections: `documents`, `views`, `team`, `notes`, `prompts`, `users`.
- **Path alias**: `@/*` → project root (configured in `jsconfig.json`).
- **No TypeScript**, no test framework, no CI.

### Key directories

| Path | Purpose |
|---|---|
| `app/api/` | API route handlers (documents, analytics, track, team, notes, auth, prompts, users, assign-leads) |
| `app/[slug]/` | Dynamic document page + client-side tracker (`tracker.js`) |
| `app/documents/` | Document management dashboard page |
| `app/login/` | Login page |
| `app/prompts/` | Prompt Studio (admin-only, enforced by middleware) |
| `lib/mongodb.js` | MongoClient singleton, `getCollection()`, `ensureIndexes()` |
| `lib/auth.js` | HMAC token creation/verification, password hashing |
| `lib/documents.js` | Document CRUD helpers |

### Auth & middleware

- `middleware.js` protects routes `/`, `/documents`, `/prompts`.
- Auth token is a base64url-encoded JSON payload + HMAC-SHA256 signature stored in `dashboard_auth` cookie.
- `/prompts` is admin-only; non-admins are redirected to `/documents`.
- User role is passed downstream via `x-user-role` request header.

### Analytics tracking

- Client-side tracker in `app/[slug]/tracker.js` sends `pageview`, `heartbeat` (every 30s), and `leave` (via `sendBeacon`) events to `POST /api/track`.
- Internal IPs are excluded from aggregate counts but still appear in per-visitor data with `isInternal: true`.

## Conventions

- All API responses use `{ status: "success" | "error", ... }` shape.
- Document slugs are auto-sanitized (lowercase, hyphens, no special chars). Reserved paths (`api`, `dashboard`, `_next`) are blocked.
- `POST /api/documents` upserts by slug — same hostpath = update, not duplicate.
- No component library; UI is plain CSS modules and inline styles.
