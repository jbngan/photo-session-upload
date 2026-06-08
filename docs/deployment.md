# Deployment Guide

## Build Docker Image

Run:

```powershell
.\docker-build.ps1
```

Default image:

```txt
photo-session-upload:latest
```

Saved image tar:

```txt
docker-output/photo-session-upload-latest.tar
```

## Deploy To Server

Run:

```powershell
.\docker-deploy.ps1 -RemoteHost "example-server" -RemoteDir "/opt/photo-session-upload"
```

Defaults:

- Remote host: `example-server`
- Remote directory: `/opt/photo-session-upload`
- Container name: `photo-session-upload`
- Host port: `8011`
- Container port: `3000`

The script:

1. Builds the image tar if it does not exist.
2. Copies the tar with rclone.
3. SSHes into the remote host.
4. Stops and removes the old container.
5. Removes the old image tag.
6. Loads the new image tar.
7. Starts the new container.

## Server Files

The server must have:

```txt
/opt/photo-session-upload/.env
```

Runtime data is stored in:

```txt
/opt/photo-session-upload/data
```

The container mounts:

```txt
/opt/photo-session-upload/data:/app/data
```

## Network

The deployed container maps:

```txt
0.0.0.0:8011 -> 3000
```

Open:

```txt
http://<server-ip>:8011
http://<server-ip>:8011/admin
http://<server-ip>:8011/start/test-session-123
```

## Custom Deploy Parameters

Examples:

```powershell
.\docker-deploy.ps1 -Tag "2026-06-06"
```

```powershell
.\docker-deploy.ps1 -HostPort 8080
```

```powershell
.\docker-deploy.ps1 -RemoteHost "example-server" -RemoteDir "/opt/photo-session-upload"
```

## Loading Manually On Server

If needed:

```bash
cd /opt/photo-session-upload
docker load -i photo-session-upload-latest.tar
docker rm -f photo-session-upload || true
docker run -d \
  --name photo-session-upload \
  --restart unless-stopped \
  --env-file /opt/photo-session-upload/.env \
  -p 0.0.0.0:8011:3000 \
  -v /opt/photo-session-upload/data:/app/data \
  photo-session-upload:latest
```
