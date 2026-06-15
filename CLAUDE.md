# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> A sibling `AGENTS.md` exists and overlaps with this file. Keep the two in sync when you change project structure, commands, or conventions.

## What this is

Next.js 16 App Router app ("doc-host-app") that hosts personalized HTML "growth plans" at `/<slug>`, invisibly tracks visitor engagement, and provides a password-protected dashboard for lead management. A document POSTed via `/api/documents` becomes instantly live at `domain/<hostpath>`. Plain JavaScript (no TypeScript), MongoDB for storage, deployed on Vercel.

## Commands

- `npm run dev` — dev server on port 3000
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run lint` — ESLint (next/core-web-vitals). No typecheck; no test framework exists.
- `npm run deploy` — `next build && vercel deploy --prebuilt --prod`
- `node scripts/seed.js` — seed MongoDB from `data/documents.json` (upserts by slug)

There are no tests and no CI. "Verifying" a change means running `npm run lint` and exercising the route/page in `npm run dev`.

## Environment

Set in `.env.local` (gitignored):
- `MONGO_URI` — **required**; the app throws on import without it (`lib/mongodb.js`).
- `DASHBOARD_PASSWORD` / `AUTH_SECRET` — dashboard password and HMAC signing secret. Both default to `admin` if unset, so auth is non-functional-but-permissive in a bare checkout.
- `GANDI_API_KEY` — required only for the Gandi mailbox agent (`/api/gandi/*`).

## Architecture

### Data layer
- MongoDB database name is hardcoded to `doc-host-app` in `lib/mongodb.js`. Collections: `documents`, `views`, `team`, `notes`, `prompts`, `users`.
- `lib/mongodb.js` exposes a `MongoClient` singleton (reused across hot reloads via `global._mongoClientPromise`), `getCollection(name)`, and `ensureIndexes()` (unique index on `documents.slug`, compound indexes on `views`).
- `lib/documents.js` holds document CRUD helpers; `lib/auth.js` holds HMAC token + password helpers.
- Path alias `@/*` → project root (`jsconfig.json`), e.g. `import { getCollection } from '@/lib/mongodb'`.

### Auth & middleware
- `middleware.js` matches `['/', '/documents', '/prompts', '/agents/:path*']` and gates them behind a `dashboard_auth` cookie.
- The cookie is `base64url(JSON payload) + '.' + HMAC-SHA256(payload, secret)`. Middleware uses the Web Crypto API (Edge runtime) to verify the signature, then forwards identity downstream via request headers: `x-user-role`, `x-user-name`, `x-team-member`.
- Authorization is role-based. `/prompts` and everything under `/agents` are **admin-only** — non-admins are redirected to `/documents`. Admin-only API routes (e.g. Gandi) re-check `user.role === 'admin'` server-side via `verifyAuthToken`; do not rely on middleware alone for API authorization.

### Public document pages
- `app/[slug]/page.js` renders a stored document's HTML wrapped in the branded template; `not-found.js` handles unknown slugs.
- `app/[slug]/tracker.js` is a client tracker that POSTs to `/api/track`: `pageview` on load, `heartbeat` every 30s, and `leave` via `navigator.sendBeacon`. Internal IPs are flagged `isInternal: true` and excluded from aggregate counts but retained in per-visitor data.

### Dashboard pages (`app/`)
- `documents/` — lead/document management. `login/` — auth. `prompts/` — admin-only Prompt Studio (CRUD over the `prompts` collection).
- `agents/` — "Agent Studio", an admin-only hub. Currently one category: `agents/mailbox/` → `agents/mailbox/gandi-net/`, a UI for bulk-managing email mailboxes through the Gandi API.

### API routes (`app/api/`)
Route handlers for `documents`, `analytics` (+ `[slug]`), `track`, `team`, `notes`, `auth`, `prompts` (+ `[name]`), `users`, `assign-leads`, and `gandi` (+ `domains`, `mailboxes/[domain]`). The Gandi routes proxy `https://api.gandi.net/v5` using `GANDI_API_KEY` and generate random mailbox passwords with `crypto.getRandomValues`.

## Conventions

- All API responses use the shape `{ status: "success" | "error", ... }`.
- `POST /api/documents` **upserts by slug** — re-POSTing the same hostpath updates rather than duplicates.
- Slugs/hostpaths are auto-sanitized (lowercase, spaces→hyphens, special chars stripped). Reserved paths `api`, `dashboard`, `_next` are rejected.
- No component library and no CSS-in-JS framework — UI is plain CSS (`globals.css`, `*.module.css`) and inline styles.
- Admin-gated UI pages fetch `/api/auth` on mount and `router.replace('/documents')` when `role !== 'admin'`, mirroring the middleware check.

See `README.md` for the full external API reference (request/response schemas, cURL examples, data models).
