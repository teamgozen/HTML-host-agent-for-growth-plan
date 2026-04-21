# Document Hub — API Documentation

**Base URL:** `https://your-domain.vercel.app` (or `http://localhost:3000` for local dev)

---

## Overview

Document Hub is a lead engagement platform that hosts personalized HTML growth plans at custom URLs, tracks visitor engagement in real-time, and provides CRM-like lead management. Submit a document via API and it becomes instantly accessible at `domain/<hostpath>`, wrapped in a branded template with invisible tracking.

---

## Table of Contents

1. [Documents](#1-documents)
2. [Analytics & Tracking](#2-analytics--tracking)
3. [Team Management](#3-team-management)
4. [Notes](#4-notes)
5. [Authentication](#5-authentication)
6. [Data Models](#6-data-models)
7. [Quick Start](#7-quick-start)

---

## 1. Documents

### Create / Update Document

**`POST /api/documents`**

Creates a new hosted document or updates an existing one if the `hostpath` already exists.

#### Request Body

```json
{
  "name": "Hasan Legal",
  "documentHtml": "<h1>Growth Plan</h1><p>Your personalized strategy...</p>",
  "hostpath": "hasan-legal",
  "email": "hasan@example.com",
  "linkedinUrl": "https://linkedin.com/in/hasan"
}
```

| Field          | Type   | Required | Description                                            |
|----------------|--------|----------|--------------------------------------------------------|
| `name`         | string | Yes      | Name of the person/company                             |
| `documentHtml` | string | Yes      | Raw HTML content of the document                       |
| `hostpath`     | string | Yes      | URL pathname where the doc will be hosted              |
| `email`        | string | No       | Contact email for the lead                             |
| `linkedinUrl`  | string | No       | LinkedIn profile URL                                   |

> **Hostpath rules:**
> - Auto-sanitized: lowercase, spaces to hyphens, special chars removed
> - Reserved paths (`api`, `dashboard`, `_next`) are blocked
> - If the hostpath already exists, the document is **updated** (not duplicated)

#### Success Response — `201`

```json
{
  "status": "success",
  "message": "Document hosted at /hasan-legal",
  "url": "https://your-domain.vercel.app/hasan-legal",
  "document": {
    "id": "8641e6e9-4c4e-4854-86a0-96e9993892af",
    "name": "Hasan Legal",
    "slug": "hasan-legal",
    "email": "hasan@example.com",
    "linkedinUrl": "https://linkedin.com/in/hasan",
    "createdAt": "2026-04-18T11:18:51.043Z",
    "updatedAt": "2026-04-18T11:18:51.043Z"
  }
}
```

#### Errors

| Status | Reason                                             |
|--------|----------------------------------------------------|
| `400`  | Missing required fields or invalid/reserved hostpath|
| `500`  | Internal server error                              |

#### cURL

```bash
curl -X POST https://your-domain.vercel.app/api/documents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hasan Legal",
    "documentHtml": "<h1>Growth Plan</h1><p>Details here...</p>",
    "hostpath": "hasan-legal",
    "email": "hasan@example.com",
    "linkedinUrl": "https://linkedin.com/in/hasan"
  }'
```

---

### List All Documents

**`GET /api/documents`**

Returns all hosted documents (HTML content excluded for performance).

#### Success Response — `200`

```json
{
  "status": "success",
  "documents": [
    {
      "id": "8641e6e9-...",
      "name": "Hasan Legal",
      "slug": "hasan-legal",
      "email": "hasan@example.com",
      "linkedinUrl": "https://linkedin.com/in/hasan",
      "assignedTo": "Sarah",
      "createdAt": "2026-04-18T11:18:51.043Z",
      "updatedAt": "2026-04-18T11:18:51.043Z"
    }
  ]
}
```

---

### Get Single Document

**`GET /api/documents/:id`**

Returns a single document by ID, including full HTML content.

| Param | Type   | Description          |
|-------|--------|----------------------|
| `id`  | string | UUID of the document |

#### Success Response — `200`

```json
{
  "status": "success",
  "document": {
    "id": "8641e6e9-...",
    "name": "Hasan Legal",
    "slug": "hasan-legal",
    "html": "<h1>Growth Plan</h1>...",
    "email": "hasan@example.com",
    "linkedinUrl": "https://linkedin.com/in/hasan",
    "assignedTo": "Sarah",
    "createdAt": "2026-04-18T11:18:51.043Z",
    "updatedAt": "2026-04-18T11:18:51.043Z"
  }
}
```

---

### Update Document

**`PATCH /api/documents/:id`**

Partially updates a document. All fields are optional — only provided fields are changed.

#### Request Body (all optional)

```json
{
  "name": "Updated Name",
  "html": "<div>Updated content</div>",
  "slug": "new-path",
  "email": "new@email.com",
  "linkedinUrl": "https://linkedin.com/in/new",
  "assignedTo": "John"
}
```

| Field         | Type   | Description                        |
|---------------|--------|------------------------------------|
| `name`        | string | Updated name                       |
| `html`        | string | Updated HTML content               |
| `slug`        | string | Updated URL path                   |
| `email`       | string | Updated contact email              |
| `linkedinUrl` | string | Updated LinkedIn URL               |
| `assignedTo`  | string | Team member assigned to this lead  |

#### Success Response — `200`

```json
{
  "status": "success",
  "document": { ... }
}
```

#### cURL

```bash
curl -X PATCH https://your-domain.vercel.app/api/documents/8641e6e9-... \
  -H "Content-Type: application/json" \
  -d '{"assignedTo": "Sarah", "email": "lead@company.com"}'
```

---

### Delete Document

**`DELETE /api/documents/:id`**

Permanently deletes a document.

#### Success Response — `200`

```json
{
  "status": "success",
  "message": "Document deleted"
}
```

| Status | Reason             |
|--------|--------------------|
| `404`  | Document not found |

---

## 2. Analytics & Tracking

Every hosted document at `/<slug>` is automatically tracked. The embedded tracker captures pageviews, reading time, scroll depth, IP address, browser, and device — all invisible to the viewer.

**Internal IPs** (`136.185.30.244`, `49.206.118.254`, `::1`, `127.0.0.1`) are excluded from all counts.

---

### Record Tracking Event

**`POST /api/track`**

Called automatically by the client-side tracker. You should not need to call this manually.

#### Request Body

```json
{
  "slug": "hasan-legal",
  "sessionId": "m1abc-xyz12345",
  "eventType": "pageview",
  "timeOnPage": 0,
  "scrollPercent": 0
}
```

| Field           | Type   | Required | Description                                        |
|-----------------|--------|----------|----------------------------------------------------|
| `slug`          | string | Yes      | Document slug being viewed                         |
| `sessionId`     | string | Yes      | Unique session ID (generated per visit)            |
| `eventType`     | string | Yes      | `pageview`, `heartbeat`, or `leave`                |
| `timeOnPage`    | number | No       | Seconds of active reading time                     |
| `scrollPercent` | number | No       | Maximum scroll depth reached (0-100)               |

> **How tracking works:**
> - `pageview` — fires on page load, creates a new view record
> - `heartbeat` — fires every 30 seconds while tab is active, updates time and scroll
> - `leave` — fires on tab close/navigation via `sendBeacon`, finalizes the session
> - Timer pauses when the tab is hidden (visibility API)

---

### Get Analytics Summary (All Documents)

**`GET /api/analytics`**

Returns aggregated analytics for every document. Internal IPs excluded.

#### Success Response — `200`

```json
{
  "status": "success",
  "analytics": [
    {
      "slug": "hasan-legal",
      "totalViews": 12,
      "uniqueVisitors": 4,
      "uniqueSessions": 8,
      "totalTimeOnPage": 3600,
      "avgTimeOnPage": 300,
      "maxScrollPercent": 95,
      "avgScrollPercent": 68,
      "lastViewedAt": "2026-04-18T14:30:00.000Z",
      "firstViewedAt": "2026-04-15T09:00:00.000Z"
    }
  ]
}
```

| Field              | Type   | Description                              |
|--------------------|--------|------------------------------------------|
| `slug`             | string | Document path                            |
| `totalViews`       | number | Total external pageviews                 |
| `uniqueVisitors`   | number | Distinct IP addresses                    |
| `uniqueSessions`   | number | Distinct browser sessions                |
| `totalTimeOnPage`  | number | Total reading time across all views (s)  |
| `avgTimeOnPage`    | number | Average reading time per view (s)        |
| `maxScrollPercent`  | number | Deepest scroll reached by any viewer     |
| `avgScrollPercent`  | number | Average scroll depth across all views    |
| `lastViewedAt`     | string | Most recent view timestamp               |
| `firstViewedAt`    | string | Earliest view timestamp                  |

---

### Get Analytics for a Document

**`GET /api/analytics/:slug`**

Returns detailed analytics for a specific document, including per-visitor breakdown.

| Param  | Type   | Description        |
|--------|--------|--------------------|
| `slug` | string | Document URL slug  |

#### Success Response — `200`

```json
{
  "status": "success",
  "slug": "hasan-legal",
  "summary": {
    "totalViews": 12,
    "uniqueVisitors": 4,
    "uniqueSessions": 8,
    "totalTimeOnPage": 3600,
    "avgTimeOnPage": 300,
    "maxScrollPercent": 95,
    "avgScrollPercent": 68,
    "lastViewedAt": "2026-04-18T14:30:00.000Z",
    "firstViewedAt": "2026-04-15T09:00:00.000Z"
  },
  "visitors": [
    {
      "ip": "203.0.113.45",
      "userAgent": "Mozilla/5.0 ...",
      "isInternal": false,
      "browser": "Chrome",
      "device": "Desktop",
      "totalTime": 450,
      "maxScroll": 92,
      "visitCount": 3,
      "visits": [
        {
          "sessionId": "m1abc-xyz12345",
          "startedAt": "2026-04-18T14:30:00.000Z",
          "endedAt": "2026-04-18T14:37:30.000Z",
          "lastHeartbeat": "2026-04-18T14:37:00.000Z",
          "timeOnPage": 450,
          "scrollPercent": 92,
          "referrer": "https://mail.google.com/",
          "isActive": false
        }
      ]
    }
  ]
}
```

> **Note:** Internal office visitors still appear in the `visitors` array (with `isInternal: true`) but are **excluded from the summary counts**.

#### cURL

```bash
curl https://your-domain.vercel.app/api/analytics/hasan-legal
```

---

## 3. Team Management

Manage team members who can be assigned to leads.

---

### List Team Members

**`GET /api/team`**

Returns all team members sorted by name.

#### Success Response — `200`

```json
{
  "status": "success",
  "members": [
    {
      "id": "a1b2c3d4-...",
      "name": "Sarah",
      "createdAt": "2026-04-18T10:00:00.000Z"
    }
  ]
}
```

---

### Add Team Member

**`POST /api/team`**

#### Request Body

```json
{
  "name": "Sarah"
}
```

| Field  | Type   | Required | Description              |
|--------|--------|----------|--------------------------|
| `name` | string | Yes      | Name of the team member  |

#### Success Response — `201`

```json
{
  "status": "success",
  "member": {
    "id": "a1b2c3d4-...",
    "name": "Sarah",
    "createdAt": "2026-04-18T10:00:00.000Z"
  }
}
```

| Status | Reason                          |
|--------|---------------------------------|
| `400`  | Name is required                |
| `409`  | Person already exists           |

---

### Remove Team Member

**`DELETE /api/team?id=<member_id>`**

| Query Param | Type   | Required | Description              |
|-------------|--------|----------|--------------------------|
| `id`        | string | Yes      | UUID of the team member  |

#### Success Response — `200`

```json
{
  "status": "success",
  "message": "Person removed"
}
```

---

## 4. Notes

Attach notes to any document/lead for internal follow-up tracking.

---

### Get Notes Previews (All Documents)

**`GET /api/notes`**

Returns the latest note and count for each document.

#### Success Response — `200`

```json
{
  "status": "success",
  "previews": [
    {
      "docId": "8641e6e9-...",
      "latestNote": "Followed up on email, waiting for response",
      "latestAt": "2026-04-18T15:00:00.000Z",
      "count": 3
    }
  ]
}
```

---

### Get Notes for a Document

**`GET /api/notes?docId=<document_id>`**

Returns all notes for a specific document, newest first.

| Query Param | Type   | Required | Description          |
|-------------|--------|----------|----------------------|
| `docId`     | string | Yes      | UUID of the document |

#### Success Response — `200`

```json
{
  "status": "success",
  "notes": [
    {
      "id": "n1b2c3d4-...",
      "docId": "8641e6e9-...",
      "text": "Followed up on email, waiting for response",
      "createdAt": "2026-04-18T15:00:00.000Z"
    }
  ]
}
```

---

### Add a Note

**`POST /api/notes`**

#### Request Body

```json
{
  "docId": "8641e6e9-...",
  "text": "Called the prospect, very interested in AI agents"
}
```

| Field   | Type   | Required | Description             |
|---------|--------|----------|-------------------------|
| `docId` | string | Yes      | UUID of the document    |
| `text`  | string | Yes      | Note content            |

#### Success Response — `201`

```json
{
  "status": "success",
  "note": {
    "id": "n1b2c3d4-...",
    "docId": "8641e6e9-...",
    "text": "Called the prospect, very interested in AI agents",
    "createdAt": "2026-04-18T15:30:00.000Z"
  }
}
```

---

### Delete a Note

**`DELETE /api/notes?id=<note_id>`**

| Query Param | Type   | Required | Description      |
|-------------|--------|----------|------------------|
| `id`        | string | Yes      | UUID of the note |

#### Success Response — `200`

```json
{
  "status": "success",
  "message": "Note deleted"
}
```

---

## 5. Authentication

The dashboard at `/` is password-protected.

### Login

**`POST /api/auth`**

```json
{
  "password": "your-password"
}
```

Sets a `dashboard_auth` cookie (7-day expiry).

### Logout

**`DELETE /api/auth`**

Clears the auth cookie.

### Check Status

**`GET /api/auth`**

Returns `{ "authenticated": true/false }`.

> Set `DASHBOARD_PASSWORD` env variable. Defaults to `admin` if not set.

---

## 6. Data Models

### Document

| Field         | Type   | Description                              |
|---------------|--------|------------------------------------------|
| `id`          | string | Auto-generated UUID                      |
| `name`        | string | Person/company name                      |
| `slug`        | string | URL-safe path (sanitized from hostpath)  |
| `html`        | string | Raw HTML content                         |
| `email`       | string | Contact email (optional)                 |
| `linkedinUrl` | string | LinkedIn URL (optional)                  |
| `assignedTo`  | string | Team member name (optional)              |
| `createdAt`   | string | ISO 8601 timestamp                       |
| `updatedAt`   | string | ISO 8601 timestamp                       |

### View (Tracking Record)

| Field           | Type    | Description                              |
|-----------------|---------|------------------------------------------|
| `slug`          | string  | Document slug                            |
| `sessionId`     | string  | Unique per-visit session                 |
| `ip`            | string  | Visitor IP address                       |
| `userAgent`     | string  | Browser user agent                       |
| `referrer`      | string  | HTTP referrer URL                        |
| `timeOnPage`    | number  | Active reading time in seconds           |
| `scrollPercent` | number  | Max scroll depth (0-100)                 |
| `isInternal`    | boolean | True if from office IP                   |
| `isActive`      | boolean | True if session is still open            |
| `startedAt`     | string  | Session start timestamp                  |
| `endedAt`       | string  | Session end timestamp (null if active)   |
| `lastHeartbeat` | string  | Last heartbeat timestamp                 |

### Team Member

| Field       | Type   | Description              |
|-------------|--------|--------------------------|
| `id`        | string | Auto-generated UUID      |
| `name`      | string | Team member name         |
| `createdAt` | string | ISO 8601 timestamp       |

### Note

| Field       | Type   | Description              |
|-------------|--------|--------------------------|
| `id`        | string | Auto-generated UUID      |
| `docId`     | string | Parent document ID       |
| `text`      | string | Note content             |
| `createdAt` | string | ISO 8601 timestamp       |

---

## Error Format

All errors follow a consistent format:

```json
{
  "status": "error",
  "message": "Description of what went wrong"
}
```

---

## 7. Quick Start

```bash
# Install & run
npm install
npm run dev

# Create a document with contact info
curl -X POST http://localhost:3000/api/documents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hasan Legal",
    "documentHtml": "<h1>AI Growth Plan</h1><p>Strategy details...</p>",
    "hostpath": "hasan-legal",
    "email": "hasan@example.com",
    "linkedinUrl": "https://linkedin.com/in/hasan"
  }'

# View the document (tracking starts automatically)
# http://localhost:3000/hasan-legal

# Check analytics
curl http://localhost:3000/api/analytics/hasan-legal

# Assign a team member
curl -X PATCH http://localhost:3000/api/documents/<id> \
  -H "Content-Type: application/json" \
  -d '{"assignedTo": "Sarah"}'

# Add a note
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"docId": "<id>", "text": "Sent follow-up email"}'
```

---

## Environment Variables

| Variable             | Required | Default | Description                    |
|----------------------|----------|---------|--------------------------------|
| `MONGO_URI`          | Yes      | —       | MongoDB connection string      |
| `DASHBOARD_PASSWORD` | No       | `admin` | Password for dashboard login   |
