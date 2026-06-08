# Configuration And Storage

## Environment Variables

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

## S3-Compatible Storage

The app uses the S3 API and works with S3-compatible providers such as AWS S3, Cloudflare R2, MinIO, and compatible object storage services.

Required settings:

- `S3_ENDPOINT`: Provider endpoint. For AWS S3, use the endpoint format required by your deployment.
- `S3_REGION`: Storage region. Cloudflare R2 commonly uses `auto`.
- `S3_BUCKET`: Bucket name.
- `S3_ACCESS_KEY_ID`: S3 access key ID.
- `S3_SECRET_ACCESS_KEY`: S3 secret access key.
- `S3_PUBLIC_BASE_URL`: Public CDN, bucket, or custom-domain base URL used to build returned image URLs.

For Cloudflare R2:

- `S3_REGION=auto`
- `S3_ENDPOINT` must not include the bucket path.
- `S3_BUCKET` is the bucket name.
- Do not use a `cfat_...` Cloudflare API token as the S3 key or secret.
- Use R2 S3 credentials: Access Key ID and Secret Access Key.

Correct:

```env
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=photo-session-upload
```

Incorrect:

```env
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com/photo-session-upload
```

## Public URLs

The app builds public URLs like this:

```txt
S3_PUBLIC_BASE_URL/sessions/:sessionId/:filename
```

Example:

```txt
https://cdn.example.com/sessions/test-session-123/photo.jpg
```

`S3_PUBLIC_BASE_URL` must point to a public CDN, custom domain, or public bucket URL.

## Object Naming

Original:

```txt
sessions/:sessionId/:uuid.:ext
```

Thumbnail:

```txt
sessions/:sessionId/:uuid_thumbnail.:ext
```

Example:

```txt
sessions/123/abc.jpg
sessions/123/abc_thumbnail.jpg
```

## Test Storage

Run:

```powershell
npm run test:s3
```

The script will:

- check bucket access
- upload a small test object
- check object metadata
- delete the test object

If `HeadBucket` fails but upload succeeds, the app can still work. Some providers do not support every S3 bucket-level operation.
