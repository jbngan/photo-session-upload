# API Documentation

## Authentication

Protected API endpoints require:

```http
X-API-Key: <api-key-secret>
```

API key secrets are configured in the Admin UI and stored hashed in `data/config.json`.

## Get Uploaded URLs

```http
GET /api/session/:sessionId
X-API-Key: <api-key-secret>
```

Response:

```json
{
  "sessionId": "test-session-123",
  "urls": [
    "https://cdn.example.com/sessions/test-session-123/photo.jpg"
  ],
  "thumbnails": [
    "https://cdn.example.com/sessions/test-session-123/photo_thumbnail.jpg"
  ]
}
```

If the session does not exist, the API returns empty arrays.

## Finalize Session And Keep Selected URLs

```http
POST /api/session/:sessionId/keep
Content-Type: application/json
X-API-Key: <api-key-secret>

{
  "keep_urls": [
    "https://cdn.example.com/sessions/test-session-123/photo.jpg"
  ]
}
```

Behavior:

- Deletes uploaded originals and thumbnails not listed in `keep_urls`.
- Deletes the local session JSON.
- Does not delete kept images.

Response:

```json
{
  "kept": 1,
  "deleted": 2
}
```

## Upload Photos

```http
POST /upload/:sessionId
Content-Type: multipart/form-data
```

Field:

```txt
photos
```

Rules:

- At least 1 image required.
- Maximum 10 images per upload.
- Only `image/*` files are accepted.
- Each file is limited to 25 MB.

Response:

```json
{
  "sessionId": "test-session-123",
  "urls": ["https://cdn.example.com/sessions/test-session-123/photo.jpg"],
  "thumbnails": ["https://cdn.example.com/sessions/test-session-123/photo_thumbnail.jpg"]
}
```

## Admin APIs

Admin APIs are used by the Admin UI and protected by an HTTP-only signed cookie.

- `POST /admin-api/login`
- `POST /admin-api/logout`
- `GET /admin-api/config`
- `PUT /admin-api/config/session-duration`
- `PUT /admin-api/password`
- `POST /admin-api/api-keys`
- `DELETE /admin-api/api-keys/:id`

Session duration is limited to 1-30 minutes.

## Health Check

```http
GET /health
```

Response:

```json
{
  "ok": true
}
```
