# Secret scanning

## Local Windows scan

From PowerShell at the repository root, run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\secret-scan.ps1
```

The script uses Gitleaks 8.30.0, downloads the official Windows x64 archive only when the ignored `.tools/gitleaks-8.30.0/gitleaks.exe` is absent, verifies SHA-256 `54fe94f644b832dd08e8c3a5915efb3bfa862386d59fb27ca0792cb687a83573`, then scans Git history with redaction enabled. The JSON report is written to ignored `.tools/gitleaks-report.json`.

## GitHub Actions

The `secret-scan` job checks out full history and runs `gitleaks/gitleaks-action@v3` with `GITLEAKS_VERSION: 8.30.0`. Gitleaks Action v3 uses the Node 24 runtime. Organization-owned repositories need a `GITLEAKS_LICENSE` Actions secret; personal repositories do not.

## Verification recorded

On 2026-12-27, Gitleaks 8.30.0 scanned 5 commits and approximately 2.95 MB of Git history. It reported `no leaks found` and exited 0. This is local evidence only; no remote GitHub Actions run is claimed.
