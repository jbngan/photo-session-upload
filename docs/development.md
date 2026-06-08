# Development Guide

## Install

```powershell
npm install
```

## Run Dev Server

```powershell
npm run dev
```

The server listens on:

```txt
http://localhost:3000
```

If `HOST=0.0.0.0`, phones on the same LAN can access:

```txt
http://<dev-machine-ip>:3000/start/test-session-123
```

## VS Code

The repo includes `.vscode/launch.json`.

Use:

```txt
Ctrl+F5
```

and select `Run Capture`.

## Scripts

```powershell
npm run dev
npm run build
npm run start
npm run typecheck
npm test
npm run test:s3
```

## Testing

Unit tests cover:

- config bootstrap
- admin password hashing
- API key hashing and verification
- session JSON append/read behavior
- unsafe session id rejection
- expiration detection
- thumbnail filename generation

Run:

```powershell
npm test
```

## Manual Test Flow

1. Start the app.
2. Open `/admin`.
3. Login with default password `admin`.
4. Add an API key.
5. Open `/start/test-session-123` on phone or browser.
6. Select photos or take photos with the phone's native camera picker.
7. Confirm upload.
8. Check your storage bucket for original and thumbnail files.
9. Run the requests in `client.http`.

## Common Issues

Port already in use:

- Stop the old Node process or change `PORT`.

Phone cannot access dev machine:

- Use `HOST=0.0.0.0`.
- Make sure phone and PC are on the same network.
- Check Windows Firewall for port 3000.

R2 returns 401 or signature mismatch:

- Verify `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`.
- Do not use `cfat_...` tokens.
- Make sure `S3_ENDPOINT` does not include bucket path.
