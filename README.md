# Photo Session Upload

Mobile-first photo upload service for short-lived, session-based workflows.

Photo Session Upload lets another system create or display a session URL, such as `/start/:sessionId`, so a user can open it on a phone, take or select photos, upload them, and expose the resulting image URLs through a small authenticated REST API.

## Features

- Session-based mobile upload flow at `/start/:sessionId`
- Take photos with the phone's native camera picker or select existing photos
- Maximum 10 photos per upload
- S3-compatible storage support, including Cloudflare R2
- Automatic 100x100 thumbnails with `_thumbnail` filename suffix
- Local JSON session/config storage
- Admin page for password, session duration, and API keys
- Authenticated API using `X-API-Key`
- Docker build and deploy scripts

## Quick Start

Install dependencies:

```powershell
npm install
```

Create `.env`:

```powershell
Copy-Item .env.example .env
```

Fill in storage and app settings:

```env
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_REGION=auto
S3_BUCKET=photo-session-upload
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PUBLIC_BASE_URL=https://cdn.example.com
COOKIE_SECRET=change-this
PORT=3000
HOST=0.0.0.0
DATA_DIR=./data
```

Run the app:

```powershell
npm run dev
```

Open:

```txt
http://localhost:3000/start/test-session-123
http://localhost:3000/admin
```

Default admin password:

```txt
admin
```

Change the admin password before exposing the app outside local development.

## Development

Typecheck:

```powershell
npm run typecheck
```

Run tests:

```powershell
npm test
```

Check S3-compatible storage configuration:

```powershell
npm run test:s3
```

Build frontend and backend:

```powershell
npm run build
```

Run built app:

```powershell
npm start
```

## API

Get uploaded URLs for a session:

```http
GET /api/session/:sessionId
X-API-Key: <api-key-secret>
```

Finalize a session and keep selected images:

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

Sample requests are available in `client.http`.

## Docker

Build and save the Docker image:

```powershell
.\docker-build.ps1
```

Deploy to a configured server:

```powershell
.\docker-deploy.ps1 -RemoteHost "example-server" -RemoteDir "/opt/photo-session-upload"
```

Default deployment values:

- image: `photo-session-upload:latest`
- container: `photo-session-upload`
- remote folder: `/opt/photo-session-upload`
- port: `0.0.0.0:8011 -> 3000`
- env file: `/opt/photo-session-upload/.env`
- data volume: `/opt/photo-session-upload/data:/app/data`

## Documentation

More detailed docs:

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Config and Storage](docs/config-and-storage.md)
- [Development](docs/development.md)
- [Deployment](docs/deployment.md)
