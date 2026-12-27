$ErrorActionPreference = 'Stop'

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$toolsRoot = Join-Path $repositoryRoot '.tools'
$version = '8.30.0'
$binaryDirectory = Join-Path $toolsRoot "gitleaks-$version"
$binaryPath = Join-Path $binaryDirectory 'gitleaks.exe'
$archivePath = Join-Path $toolsRoot "gitleaks_$version`_windows_x64.zip"
$downloadUrl = "https://github.com/gitleaks/gitleaks/releases/download/v$version/gitleaks_$($version)_windows_x64.zip"
$expectedSha256 = '54fe94f644b832dd08e8c3a5915efb3bfa862386d59fb27ca0792cb687a83573'
$reportPath = Join-Path $toolsRoot 'gitleaks-report.json'

if (-not (Test-Path -LiteralPath $binaryPath)) {
  New-Item -ItemType Directory -Force -Path $toolsRoot | Out-Null
  Invoke-WebRequest -Uri $downloadUrl -OutFile $archivePath
  $actualSha256 = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actualSha256 -ne $expectedSha256) {
    throw "Gitleaks archive SHA-256 mismatch: expected $expectedSha256, got $actualSha256"
  }

  New-Item -ItemType Directory -Force -Path $binaryDirectory | Out-Null
  Expand-Archive -LiteralPath $archivePath -DestinationPath $binaryDirectory -Force
}

$installedVersion = (& $binaryPath version).Trim()
if ($installedVersion -ne $version) {
  throw "Expected Gitleaks $version, found $installedVersion"
}

& $binaryPath git --no-banner --redact --report-format json --report-path $reportPath $repositoryRoot
exit $LASTEXITCODE
