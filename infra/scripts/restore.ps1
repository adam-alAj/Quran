param(
    [Parameter(Mandatory = $true)][string]$BackupFile,
    [string]$DatabaseUrl = $env:DATABASE_URL,
    [switch]$ConfirmRestore
)

$ErrorActionPreference = "Stop"
if (-not $ConfirmRestore) { throw "Restore is destructive. Review the destination and pass -ConfirmRestore to continue." }
if ([string]::IsNullOrWhiteSpace($DatabaseUrl)) { throw "Set DATABASE_URL or pass -DatabaseUrl. The URL is not printed." }
$resolvedBackup = (Resolve-Path -LiteralPath $BackupFile).Path
$pgRestore = Get-Command pg_restore -ErrorAction SilentlyContinue
if (-not $pgRestore) { throw "pg_restore is required and must be available on PATH." }
$confirmation = Read-Host "Type RESTORE to replace objects in the destination database"
if ($confirmation -cne "RESTORE") { throw "Restore cancelled." }
& $pgRestore.Source --dbname=$DatabaseUrl --clean --if-exists --no-owner --no-acl $resolvedBackup
if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE." }
Write-Output "Restore completed from: $resolvedBackup"
