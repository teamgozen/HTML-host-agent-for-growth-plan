# Document Hub — API Documentation

**Base URL:** `https://your-domain.vercel.app` (or `http://localhost:3000` for local dev)

---

## Overview

Document Hub hosts personalized HTML documents at custom URL paths. Submit a document via API and it becomes instantly accessible at `domain/<hostpath>`, wrapped in a beautiful branded template.

---

## Endpoints

### 1. Create / Update Document

**`POST /api/documents`**

Creates a new hosted document or updates an existing one if the `hostpath` already exists.

#### Request Body

```json
{
  "name": "Hasan Legal",
  "documentHtml": "<div>...your HTML content...</div>",
  "hostpath": "hasan-legal"
}
```

| Field          | Type   | Required | Description                                              |
|----------------|--------|----------|----------------------------------------------------------|
| `name`         | string | ✅       | Name of the person/company the document is for            |
| `documentHtml` | string | ✅       | Raw HTML content of the document                          |
| `hostpath`     | string | ✅       | URL pathname where the doc will be hosted (e.g. `doc1`)   |

> **Hostpath rules:**
> - Auto-sanitized to lowercase, spaces → hyphens, special chars removed
> - Reserved paths (`api`, `dashboard`, `_next`) are blocked
> - If the `hostpath` already exists, the document is **updated** (not duplicated)

#### Success Response — `201 Created`

```json
{
  "status": "success",
  "message": "Document hosted at /hasan-legal",
  "url": "https://your-domain.vercel.app/hasan-legal",
  "document": {
    "id": "8641e6e9-4c4e-4854-86a0-96e9993892af",
    "name": "Hasan Legal",
    "slug": "hasan-legal",
    "createdAt": "2026-03-04T11:18:51.043Z",
    "updatedAt": "2026-03-04T11:18:51.043Z"
  }
}
```

#### Error Responses

| Status | Reason                                        |
|--------|-----------------------------------------------|
| `400`  | Missing required fields or invalid/reserved hostpath |
| `500`  | Internal server error                         |

#### cURL Example

```bash
curl -X POST https://your-domain.vercel.app/api/documents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hasan Legal",
    "documentHtml": "<h1>Growth Plan</h1><p>Your personalized AI strategy...</p>",
    "hostpath": "hasan-legal"
  }'
```

---

### 2. List All Documents

**`GET /api/documents`**

Returns all hosted documents.

#### Success Response — `200 OK`

```json
{
  "status": "success",
  "documents": [
    {
      "id": "8641e6e9-4c4e-4854-86a0-96e9993892af",
      "name": "Hasan Legal",
      "slug": "hasan-legal",
      "html": "<div>...full HTML...</div>",
      "createdAt": "2026-03-04T11:18:51.043Z",
      "updatedAt": "2026-03-04T11:18:51.043Z"
    }
  ]
}
```

#### cURL Example

```bash
curl https://your-domain.vercel.app/api/documents
```

---

### 3. Get Single Document

**`GET /api/documents/:id`**

Returns a single document by its ID.

#### URL Parameters

| Param | Type   | Description          |
|-------|--------|----------------------|
| `id`  | string | UUID of the document |

#### Success Response — `200 OK`

```json
{
  "status": "success",
  "document": {
    "id": "8641e6e9-4c4e-4854-86a0-96e9993892af",
    "name": "Hasan Legal",
    "slug": "hasan-legal",
    "html": "<div>...full HTML...</div>",
    "createdAt": "2026-03-04T11:18:51.043Z",
    "updatedAt": "2026-03-04T11:18:51.043Z"
  }
}
```

#### Error Responses

| Status | Reason             |
|--------|--------------------|
| `404`  | Document not found |
| `500`  | Internal error     |

#### cURL Example

```bash
curl https://your-domain.vercel.app/api/documents/8641e6e9-4c4e-4854-86a0-96e9993892af
```

---

### 4. Update Document

**`PATCH /api/documents/:id`**

Partially updates a document by its ID. All fields are optional — only provided fields are updated.

#### URL Parameters

| Param | Type   | Description          |
|-------|--------|----------------------|
| `id`  | string | UUID of the document |

#### Request Body (all fields optional)

```json
{
  "name": "Updated Name",
  "html": "<div>Updated HTML content</div>",
  "slug": "new-path"
}
```

| Field  | Type   | Description                       |
|--------|--------|-----------------------------------|
| `name` | string | Updated name                      |
| `html` | string | Updated HTML content              |
| `slug` | string | Updated URL path for the document |

#### Success Response — `200 OK`

```json
{
  "status": "success",
  "document": {
    "id": "8641e6e9-4c4e-4854-86a0-96e9993892af",
    "name": "Updated Name",
    "slug": "new-path",
    "html": "<div>Updated HTML content</div>",
    "createdAt": "2026-03-04T11:18:51.043Z",
    "updatedAt": "2026-03-04T15:30:00.000Z"
  }
}
```

#### cURL Example

```bash
curl -X PATCH https://your-domain.vercel.app/api/documents/8641e6e9-4c4e-4854-86a0-96e9993892af \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Name"}'
```

---

### 5. Delete Document

**`DELETE /api/documents/:id`**

Permanently deletes a document and removes it from the hosted path.

#### URL Parameters

| Param | Type   | Description          |
|-------|--------|----------------------|
| `id`  | string | UUID of the document |

#### Success Response — `200 OK`

```json
{
  "status": "success",
  "message": "Document deleted"
}
```

#### Error Responses

| Status | Reason             |
|--------|--------------------|
| `404`  | Document not found |
| `500`  | Internal error     |

#### cURL Example

```bash
curl -X DELETE https://your-domain.vercel.app/api/documents/8641e6e9-4c4e-4854-86a0-96e9993892af
```

---

## Viewing Hosted Documents

Once a document is created, it is immediately viewable at:

```
https://your-domain.vercel.app/<hostpath>
```

For example, a document with `hostpath: "hasan-legal"` is accessible at:

```
https://your-domain.vercel.app/hasan-legal
```

The document is rendered inside a branded template with:
- Gradient header bar with the person's name
- "Personalized Growth Plan" badge
- White paper container with metadata (prepared for, generated date)
- Gozen.io footer branding
- Print-friendly layout (header/footer hidden on print)
- Fully responsive design

---

## Dashboard

**`GET /`** — The root URL serves a management dashboard where you can:

- View all documents with stats (total, today, last 7 days)
- Search & filter documents
- Create new documents via a form modal
- Preview document content inline
- Copy shareable links
- Open documents in a new tab
- Delete documents

---

## Data Model

| Field       | Type   | Description                                |
|-------------|--------|--------------------------------------------|
| `id`        | string | Auto-generated UUID                        |
| `name`      | string | Name of the person/company                 |
| `slug`      | string | URL-safe pathname (sanitized from hostpath)|
| `html`      | string | Raw HTML content                           |
| `createdAt` | string | ISO 8601 timestamp                         |
| `updatedAt` | string | ISO 8601 timestamp                         |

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

## Quick Start

```bash
# Install & run locally
cd doc-host-app
npm install
npm run dev

# Create a document
curl -X POST http://localhost:3000/api/documents \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hasan Legal",
    "documentHtml": "<h1>AI Growth Plan</h1><p>Details here...</p>",
    "hostpath": "hasan-legal"
  }'

# View it at http://localhost:3000/hasan-legal
```
