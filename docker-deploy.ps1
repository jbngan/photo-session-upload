param(
  [string]$ImageName = "photo-session-upload",
  [string]$Tag = "latest",
  [string]$OutputDir = "docker-output",
  [string]$RemoteHost = "example-server",
  [string]$RemoteDir = "/opt/photo-session-upload",
  [string]$ContainerName = "photo-session-upload",
  [int]$HostPort = 8011,
  [int]$ContainerPort = 3000
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$safeImageName = $ImageName.Replace("/", "-").Replace(":", "-")
$tarPath = Join-Path (Join-Path $projectRoot $OutputDir) "$safeImageName-$Tag.tar"
$tarFile = Split-Path -Leaf $tarPath
$imageRef = "${ImageName}:${Tag}"
$remote = "${RemoteHost}:${RemoteDir}"

if (!(Test-Path $tarPath)) {
  Write-Host "Image tar not found. Building it first..."
  & (Join-Path $projectRoot "docker-build.ps1") -ImageName $ImageName -Tag $Tag -OutputDir $OutputDir
}

Write-Host "Copying $tarPath to $remote..."
rclone copy $tarPath $remote --progress

$remoteScript = @"
set -euo pipefail

cd "$RemoteDir"
mkdir -p data

echo "Stopping existing container, if any..."
docker rm -f "$ContainerName" 2>/dev/null || true

echo "Removing existing image tag, if any..."
docker image rm "$imageRef" 2>/dev/null || true

echo "Loading new image..."
docker load -i "$tarFile"

echo "Starting container..."
docker run -d \
  --name "$ContainerName" \
  --restart unless-stopped \
  --env-file "$RemoteDir/.env" \
  -p "0.0.0.0:${HostPort}:${ContainerPort}" \
  -v "$RemoteDir/data:/app/data" \
  "$imageRef"

docker ps --filter "name=^/${ContainerName}$"
"@

Write-Host "Deploying container on $RemoteHost..."
$remoteScript = $remoteScript -replace "`r`n", "`n"
$remoteScript | ssh $RemoteHost "bash -s"

Write-Host "Deploy complete."
