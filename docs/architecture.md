# Architecture

## Overview

Photo Session Upload is a single Node.js service that serves both the backend APIs and the React frontend.

- Backend: Express + TypeScript
- Frontend: React + Vite + TypeScript
- Storage: S3-compatible API through `@aws-sdk/client-s3`
- Image processing: `sharp`
- Persistence: local JSON files under `data/`

## Runtime Flow

1. An external system or operator provides a URL containing `/start/:sessionId`.
2. The user opens the URL on a phone, commonly through a QR code or shared link.
3. The app reads `sessionId` from the URL and stores it in browser local storage.
4. The user takes photos through the phone's native camera picker or selects up to 10 existing photos.
5. The browser posts the images to `POST /upload/:sessionId`.
6. The backend uploads originals to S3-compatible storage.
7. The backend creates 100x100 thumbnails and uploads them to S3-compatible storage.
8. The backend writes `data/sessions/:sessionId.json`.
9. The external system reads URLs from `GET /api/session/:sessionId`.
10. The external system calls `POST /api/session/:sessionId/keep` to finalize the session.

When the user resets the upload flow or returns home, the app clears the stored session and replaces the browser URL with `/` so refreshing does not reopen the previous `/start/:sessionId` URL.

## Important Files

- `server/app.ts`: Express routes and middleware.
- `server/storage.ts`: S3-compatible upload, delete, thumbnail naming.
- `server/sessionStore.ts`: local session JSON storage.
- `server/configStore.ts`: app config, admin password, API keys.
- `server/cleanup.ts`: expired session cleanup.
- `src/main.tsx`: Upload UI and Admin UI.
- `src/styles.css`: app styling.
- `server/checkS3.ts`: storage configuration test.

## Data Model

Config file:

```txt
data/config.json
```

Contains:

- `adminPasswordHash`
- `sessionDurationMinutes`
- `apiKeys`

Session files:

```txt
data/sessions/:sessionId.json
```

Each session contains:

- `sessionId`
- `createdAt`
- `updatedAt`
- uploaded image metadata
- original URL and thumbnail URL
- original storage key and thumbnail storage key

## Cleanup Behavior

The cleanup job runs every minute.

If a session is older than `sessionDurationMinutes`, the app deletes:

- session JSON file
- all originals and thumbnails referenced by that session

If `/api/session/:sessionId/keep` is called, the app deletes only non-kept images, removes the session JSON, and leaves kept images in storage for any long-term lifecycle policy you configure separately.
