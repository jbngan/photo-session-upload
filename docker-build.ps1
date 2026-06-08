param(
  [string]$ImageName = "photo-session-upload",
  [string]$Tag = "latest",
  [string]$OutputDir = "docker-output"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$outputPath = Join-Path $projectRoot $OutputDir
$imageRef = "${ImageName}:${Tag}"
$safeImageName = $ImageName.Replace("/", "-").Replace(":", "-")
$tarPath = Join-Path $outputPath "$safeImageName-$Tag.tar"

Set-Location $projectRoot
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null

Write-Host "Building Docker image $imageRef..."
docker build --pull -t $imageRef .

Write-Host "Saving Docker image to $tarPath..."
docker save -o $tarPath $imageRef

Write-Host "Docker image saved:"
Write-Host $tarPath
