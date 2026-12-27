param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot "../../backups"),
    [string]$DatabaseUrl = $env:DATABASE_URL
)

$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) {
    throw "Set DATABASE_URL or pass -DatabaseUrl. The URL is not printed."
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) { throw "pg_dump is required and must be available on PATH." }
$resolvedOutput = [System.IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Path $resolvedOutput -Force | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$destination = Join-Path $resolvedOutput "qrl-$stamp.dump"
& $pgDump.Source --dbname=$DatabaseUrl --format=custom --no-owner --no-acl --file=$destination
if ($LASTEXITCODE -ne 0) { Remove-Item -LiteralPath $destination -Force -ErrorAction SilentlyContinue; throw "pg_dump failed with exit code $LASTEXITCODE." }
Write-Output "Backup created: $destination"
