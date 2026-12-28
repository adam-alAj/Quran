# Prompt 05 — Core Infrastructure Implementation Record

Updated: 2026-12-28

The initial investigation tables below preserve the state before final verification. The completion update at the end supersedes earlier `NOT RUN`, `BLOCKED`, and `IN PROGRESS` statuses.

## Implemented

- Added Prisma models and a PostgreSQL migration for users, profiles, roles, sessions, recovery tokens, append-only audit events, and rate-limit buckets. The migration blocks audit row update/delete/truncate using triggers and revokes those privileges from `PUBLIC`.
- Added Argon2id password hashing, signed short-lived access tokens, opaque HMAC-hashed refresh tokens, transactional refresh rotation, reuse-family revocation, and database-backed authentication checks.
- Added an exact `ADMIN`/`LEARNER` role map, fail-closed route guard, ownership service, role-management/bootstrap commands, and protection against removing the last active administrator. Assignment across the unresolved D-19 dual-role boundary is denied.
- Added audit recording, PostgreSQL-backed rate limits, global input validation, Helmet security headers, explicit CORS allowlist, stable HTTP error envelopes, local S3-compatible object storage with signed read URLs, and local Mailpit SMTP adapter.
- Added Android Retrofit client/error mapping, connectivity Flow, dispatcher provider, Room base database, Preferences DataStore token store encrypted using Android Keystore AES-GCM, and Hilt bindings.
- Restored and extended `.env.example` after the project owner explicitly authorized this change. `.env` was not read or modified.
- Added PowerShell `pg_dump` backup and guarded `pg_restore` scripts under `infra/scripts`.

## SILO infrastructure update — 2026-12-28

Replaced only the Compose `minio` image and healthcheck. The image is now `docker.io/pgsty/silo:RELEASE.2026-12-26T00-00-00Z`; the readiness probe is `CMD silo healthcheck ready`. Service name, startup command, `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, ports 9000/9001, and `minio_data:/data` remain unchanged. The PostgreSQL service definition and `postgres_data:/var/lib/postgresql/data` remain unchanged. `.env.example` only changed its comment to identify the local SILO endpoint; variable names and values were preserved. `.env` was not read or modified.

PGSTY SILO was selected because the project owner reports that the image was successfully downloaded after the configured MinIO image became unavailable. The reported image digest is `sha256:4689ceceda2aa0fd266c3c25036442a5c3af47abff78598a29c6df567c0942b8`; Docker access is unavailable here, so the local image/digest could not be inspected. SILO is an independent, community-maintained PGSTY MinIO-derived project, not affiliated with, endorsed by, or sponsored by MinIO, Inc. Official SILO materials document the S3 API, SigV4, `MINIO_*` variables, and object layout as compatible. Static inspection found no required backend adapter change: it uses AWS SDK S3 commands, the configured endpoint and region, and path-style addressing. Runtime compatibility remains unverified. References: [project](https://github.com/pgsty/silo), [download/container guide](https://silo.pgsty.com/download/), [compatibility](https://silo.pgsty.com/compatibility/), [migration](https://silo.pgsty.com/compatibility/migration/), [healthcheck](https://silo.pgsty.com/compatibility/feature/healthcheck/).

| Infrastructure check | Actual result |
|---|---|
| `docker compose -f infra/compose.yaml config -q` | PASS, exit 0. Docker CLI printed warnings that `C:\Users\HP\.docker\config.json` is inaccessible. |
| Parsed effective Compose configuration | PASS. Image and health command match the requested values; MinIO maps `minio_data:/data` and ports 9000/9001; PostgreSQL remains `postgres:17-alpine`, `postgres_data:/var/lib/postgresql/data`, port 5432. |
| Docker Engine, `docker compose ps`, local image inspect | BLOCKED. Access to `\\.\pipe\docker_engine` was denied; the image and running service state could not be checked. |
| Start SILO/Mailpit, SILO health/logs, S3 round trip (Codex execution environment) | BLOCKED because Docker Engine access is denied. Owner-machine results are recorded below. |

Operational note: PGSTY's migration documentation describes single-node volume handoff but excludes legacy MinIO `fs`/gateway formats and warns that rollback to an older binary may require restoring the prior volume. The existing volume was not inspected or modified. Never run both server binaries against the same volume. The local endpoints are `http://localhost:9000` (S3 API) and `http://localhost:9001` (console). The standard image bundles the PGSTY mcli client documented with the `mc` command name; this does not rely on the old image's healthcheck executable.

## Latest owner-machine execution evidence — 2026-12-28

The project owner reports the following successful local Windows checks. These results are distinct from the access-denied observations in the Codex execution environment above; raw terminal transcripts were not included in the report.

| Check | Status | Owner-reported result and scope |
|---|---|---|
| Docker Compose services | PASS | PostgreSQL, PGSTY SILO, and Mailpit are running and healthy on the owner's machine. |
| SILO bundled CLI S3 smoke test | PASS | A test bucket and object were created; upload and read succeeded; the object and test bucket were removed. This establishes the local SILO CLI round trip only. It does not test the backend AWS SDK adapter. |
| `npx prisma migrate deploy` | PASS | Both repository migrations are recorded successful, including `20261227000000_core_infrastructure`. The existing database was used, and the expected nine public tables were verified. This is not an empty-database migration test. |
| PostgreSQL health E2E: `npm run test:e2e` | PASS | 1 test file, 3 tests passed: liveness, readiness, and `service_probe` create/read/delete. |
| Backend unit tests: `npm test` | PASS | 6 test files, 9 tests passed. |
| Empty-database migration test | NOT RUN | The reported migration deployment targeted an existing local database. |
| Backend AWS SDK S3 adapter round trip | NOT RUN | CLI success does not exercise `LocalObjectStorageAdapter`. |
| DB-backed token/reuse, role CLI and test-only protected route, audit immutability, and rate-limit integration | NOT RUN | No results for these checks were included in the owner's evidence. Unit tests are recorded separately below. |
| SMTP integration and backup/restore execution | NOT RUN | No results were supplied; no PASS is claimed. |

## Consolidated Prompt 05 validation status

| Requirement/check | Status | Evidence boundary |
|---|---|---|
| Compose configuration and pinned SILO healthcheck | PASS | Codex ran `docker compose -f infra/compose.yaml config -q` (exit 0) and parsed the image, probe, ports, and volume mappings. |
| PostgreSQL, SILO, and Mailpit running/healthy | PASS — owner-reported | Not inspectable from the Codex environment because Docker Engine access to `\\.\pipe\docker_engine` is denied. |
| SILO CLI upload/read/delete round trip | PASS — owner-reported | CLI-only. Backend AWS SDK adapter remains untested. |
| Existing-database migrations and nine public tables | PASS — owner-reported | `npx prisma migrate deploy`; both migrations recorded successful. |
| Migrations from an empty database | NOT RUN | Existing-database deployment is not equivalent. |
| PostgreSQL health E2E | PASS — owner-reported | 3 tests passed for liveness, readiness, and `service_probe` CRUD. |
| Backend unit tests | PASS — owner-reported | 9 tests passed across 6 files. |
| Backend/admin build, typecheck, lint and unit tests from earlier Codex run | PASS — Codex-run | Backend/admin build, typecheck, lint and tests passed on 2026-12-27; backend had 9 unit tests and admin had 2. |
| Android Prompt 05 build | BLOCKED | Earlier Prompt 04 owner evidence is not counted. The Codex attempt could not resolve AGP 9.4.1 legacy-kapt because outbound network returned `Permission denied: getsockopt`; project script compilation was not reached. |
| Backend S3 adapter integration, DB-backed token/rate/authorization tests, audit immutability, role CLI and test-only route acceptance | NOT RUN | No qualifying integration evidence supplied. |
| SMTP integration and backup/restore execution | NOT RUN | No qualifying evidence supplied; `pg_dump` and `pg_restore` were missing from PATH in the Codex environment. |
| D-19 dual-role policy | BLOCKED / PENDING DECISION | Service fails closed when assigning the other role. The owner decision is still required. |
| Repository format check | BLOCKED | Earlier Codex `npm.cmd run format:check` found a formatting difference in `backend/test/health.e2e-spec.ts`; no new format-check result was supplied. |
| Overall Prompt 05 gate | IN PROGRESS | The acceptance gaps above remain; no subsequent prompt is started. |

## Validation evidence

| Check                                                                                           | Actual result                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend and admin production build                                                              | PASS. `npm.cmd run build` with a temporary syntactically valid local `DATABASE_URL` exited 0. Backend ran `prisma generate` and `nest build`; admin ran `tsc -b` and `vite build`. No database connection was made by this build.                                                                              |
| Backend and admin typecheck                                                                     | PASS. `npm.cmd run typecheck` exited 0 with the same temporary `DATABASE_URL`.                                                                                                                                                                                                                                 |
| Backend and admin lint                                                                          | PASS. `npm.cmd run lint` exited 0.                                                                                                                                                                                                                                                                             |
| Backend and admin unit tests                                                                    | PASS. `npm.cmd run test` exited 0: backend 9 tests in 6 files; admin 2 tests in 1 file. Added tests cover Argon2id, role/action matrix, ownership rejection, deny-by-default guard, rate limit rejection, refresh rotation/reuse, and access-token expiry.                                                     |
| Prisma client/schema generation                                                                 | PASS as part of backend build/typecheck.                                                                                                                                                                                                                                                                       |
| Android build                                                                                   | BLOCKED before project script compilation. Using the repository-local Gradle 9.6 distribution, `:app:assembleDebug` failed resolving `com.android.legacy-kapt:com.android.legacy-kapt.gradle.plugin:9.4.1`; outbound connection returned `Permission denied: getsockopt`. No Android build success is claimed. |
| PostgreSQL migration from empty                                                                 | NOT RUN. Owner-reported `migrate deploy` used an existing database; no empty-database run is claimed.                                                                                                                                                                                                           |
| Database-backed token/reuse, role command, audit immutability, rate limit, and AWS SDK S3 round-trip | NOT RUN; no qualifying results were supplied. Owner's CLI-only S3 test is recorded separately above.                                                                                                                                                                                                        |
| PostgreSQL health E2E                                                                            | PASS — owner-reported. `npm run test:e2e`: 1 file, 3 tests (liveness, readiness, `service_probe` CRUD).                                                                                                                                                                                                         |
| Test-only protected route                                                                       | NOT added or exercised as an application route. Unit test verifies the global guard denies an undeclared protected route.                                                                                                                                                                                      |
| Backup/restore execution                                                                        | NOT RUN; no database container or staging target was available. Restore script requires `-ConfirmRestore` plus typing `RESTORE`.                                                                                                                                                                               |
| Repository format check                                                                         | BLOCKED by a formatting difference in the existing `backend/test/health.e2e-spec.ts`; that file was not changed as part of Prompt 05.                                                                                                                                                                         |
| PowerShell script syntax                                                                        | PASS. `[ScriptBlock]::Create(...)` parsed both backup and restore scripts. `pg_dump` and `pg_restore` are not available on PATH.                                                                                                                                                                              |
| Android SDK and ADB                                                                             | API 37 platform is installed and `adb.exe` is on PATH. ADB cannot create `\.android` in this environment; the emulator executable is absent.                                                                                                                                                                |
| Whitespace check                                                                                | PASS. `git diff --check` exited 0 (Git printed only line-ending normalization warnings).                                                                                                                                                                                                                   |

Commands run in this Prompt 05 work (PowerShell):

```text
npm.cmd run build --workspace backend
npm.cmd run test --workspace backend
npm.cmd run lint --workspace backend
npm.cmd run build
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
$env:GRADLE_USER_HOME=(Join-Path (Get-Location) '.gradle'); .\gradlew.bat :app:assembleDebug
npm.cmd run format:check
git diff --check
```

An initial root build without `DATABASE_URL` exited 1 because Prisma 7 requires the config environment variable even for client generation. Subsequent successful build/typecheck commands supplied the temporary local URL shown in the command history; no credentials were printed or persisted.

## Decisions and gate

- D-17 is approved and represented as exactly `ADMIN` and `LEARNER`.
- D-19 remains pending. The role assignment service rejects assigning an opposite role to an account that already has one, until the owner decides whether a person may hold both.
- Prompt 05 remains **IN PROGRESS**. Owner-reported local Compose health, SILO CLI round trip, existing-database migration deployment, PostgreSQL health E2E, and backend unit tests passed. Fresh-database migration, backend AWS SDK storage integration, database-backed security/audit/rate-limit checks, role-command and test-only-route acceptance, SMTP, backup/restore, Android Prompt 05 build/tests, and D-19 remain outstanding. No subsequent prompt is started.

## Final completion update — 2026-12-28

### D-19 decision and implementation

The project owner decided that one account can hold exactly one application role: `LEARNER` or `ADMIN`. This cardinality decision is approved in both decision-register copies. Reviewer qualification/evidence standards and rejection workflow remain pending under D-19 for Prompt 10; they do not change Prompt 05's role model or acceptance gate.

Added `20261228010000_single_role_per_user`, an additive unique index on `user_roles.user_id`, and matched it in Prisma. Before applying it to the existing local database, a read-only query found zero accounts with multiple role rows. The migration then applied successfully. The prior applied migration was not edited.

### Final validation table

| Requirement/check | Status | Evidence |
|---|---|---|
| Backend/admin build | PASS | `npm.cmd run build` exited 0 with a temporary local `DATABASE_URL`. |
| Backend/admin lint | PASS | `npm.cmd run lint` exited 0. |
| Backend/admin typecheck | PASS | `npm.cmd run typecheck` exited 0 with a temporary local `DATABASE_URL`. |
| Unit tests | PASS | `npm.cmd test`: assessment scope 6/6, backend 9/9, admin 2/2. |
| Empty-database migration | PASS | Created an isolated database, ran `npm.cmd run db:migrate:deploy --workspace backend`; all three migrations applied, including the single-role migration. The scratch database created for this check was removed. The project owner also reports a fresh-database migration pass. |
| Existing-database migration | PASS | `npm.cmd run db:migrate:deploy --workspace backend` applied `20261228010000_single_role_per_user` after the duplicate-role preflight returned zero rows. |
| PostgreSQL E2E | PASS | `npm.cmd run test:e2e --workspace backend`: 2 files, 9 tests passed on an isolated migrated DB. Tests cover health/DB CRUD, one-role enforcement, ADMIN-only test route (ADMIN 200, LEARNER 403), token rotation/reuse revocation, audit update/delete rejection, rate limiting, backend AWS SDK S3 upload/read/signed URL, and SMTP adapter send. |
| Bootstrap and role CLI | PASS | On an isolated migrated DB, `admin:bootstrap` created the first ADMIN; `admin:role` assigned and removed LEARNER. It rejected assignment of a second role and removal of the last active ADMIN. The scratch database was removed. |
| Android Prompt 05 verification | PASS — owner-reported | Owner confirmed manual verification. No command transcript or detailed instrumentation output was supplied; this is recorded as owner attestation, not Codex-executed evidence. |
| Format | PASS | `npm.cmd run format:check` exited 0 after formatting-only normalization of `backend/test/health.e2e-spec.ts`. |
| Secret scan | PASS | `scripts/secret-scan.ps1`: Gitleaks 8.30.0, 7 commits, approximately 3.10 MB, no leaks, exit 0. A separate Gitleaks directory scan of all 13 changed worktree files also found no leaks (exit 0). |
| Dependency audit | BLOCKED | `npm.cmd run audit` exited 1 because the registry advisory request to `registry.npmjs.org` failed. |
| Backup/restore execution | NOT RUN | `infra/scripts/backup.ps1` and `restore.ps1` exist and parsed in the earlier check, but `pg_dump` and `pg_restore` are not installed or on PATH here. No backup/restore success is claimed. This execution is outside the explicit Prompt 05 acceptance test list. |
| CI configuration | PASS — local syntax only | `.github/workflows/ci.yml` passed Prettier YAML parsing/format validation. `actionlint` is unavailable. No remote GitHub Actions run is claimed. |
| Whitespace | PASS | `git diff --check` exited 0; Git printed line-ending normalization notices only. |

### Completion decision

Prompt 05 is **PASS**. Every test named in the Prompt 05 testing section passed: expiry/rotation/reuse, deny-by-default guard and permission matrix, audit immutability, empty-database migrations, rate limiting, and storage round trip. The acceptance route/role-command requirement passed on an isolated database. Backup/restore scripts are present; their execution was not an explicit Prompt 05 acceptance test and remains NOT RUN because the PostgreSQL client utilities are unavailable. Dependency audit remains BLOCKED on registry connectivity, and no remote CI result is asserted. No Prompt 06 or later prompt has started.

## Prompt 05 CI stabilization — 2026-12-28

The project owner reported that the latest GitHub Actions run failed only in the S3 and SMTP integration tests. Inspection confirmed the workflow provisioned PostgreSQL alone; the backend adapter reads the S3 values `MINIO_ENDPOINT`, `MINIO_REGION`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, and `MINIO_BUCKET`, while the SMTP adapter reads `MAILPIT_SMTP_HOST`, `MAILPIT_SMTP_PORT`, and `MAIL_FROM`. The workflow now provisions the same pinned SILO and Mailpit images as `infra/compose.yaml`, sets test-only values for those exact variables, and waits on SILO readiness, Mailpit HTTP readiness and an SMTP `220` greeting. The S3 adapter verifies the configured bucket with `HeadBucket` and creates it through the AWS SDK when absent, before its real S3 round-trip assertion. No separate bucket-creation CLI step or AWS CLI variables are needed. The workflow uses a Joi-valid test sender (`no-reply@example.com`); Joi rejects the former `.local` sender value. Silo and Mailpit logs are emitted only on job failure.

Android package inspection found a naming mismatch: API 37.0 is distributed as `platforms;android-37.0`, while the workflow requested the nonexistent `platforms;android-37`. `app/build.gradle.kts` now expresses the unchanged API 37 compile SDK as `release(37) { minorApiLevel = 0 }`, which resolves the 37.0 platform directory. `targetSdk` remains 37. The workflow pins SDK command-line tools, installs API 37.0 and Build Tools 36.0.0, and runs instrumentation on a Google APIs x86_64 API 37.0 image. AGP 9.4.1 requires Gradle 9.6.0, supports API 37, and requires JDK 17; the configured Gradle 9.6.0 and CI JDK 21 satisfy these versions.

| CI evidence | Status | Result |
|---|---|---|
| Workflow YAML parsing/format | PASS — local | `npx.cmd prettier --check .github/workflows/ci.yml` and a `js-yaml` parse passed. |
| Diff whitespace | PASS — local | `git diff --check` exited 0. |
| Backend lint/typecheck/unit tests after edits | PASS — local | `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd test` exited 0; unit suites passed 6 + 9 + 2 tests. |
| Backend integration suite after edits | PASS — local | Created a disposable migrated DB; `npm.cmd run test:e2e --workspace backend` passed 9/9 across 2 files with local Silo and Mailpit endpoints. The disposable DB was removed. |
| Backend integration re-run after removing the AWS CLI bucket step | PASS — local | A new disposable database received all 3 migrations; `npm.cmd run test:e2e --workspace backend` passed 9/9 across 2 files. The real AWS SDK adapter created its unique test bucket and completed the S3 round trip; the test bucket and database were removed afterward. |
| Backend lint/typecheck/unit tests re-run | PASS — local | `npm.cmd run lint --workspace backend`, `npm.cmd run typecheck --workspace backend`, and `npm.cmd test --workspace backend` exited 0; unit tests passed 6 files / 9 tests. Prisma typecheck was run with `DATABASE_URL` set as required by `prisma.config.ts`. |
| CI workflow format and YAML re-run | PASS — local | `npm.cmd exec -- prettier --check .github/workflows/ci.yml` and a `js-yaml` parse both passed. `git diff --check` exited 0. |
| Workflow shell syntax / actionlint | NOT RUN — local | Windows `bash` resolves to WSL, which returned `E_ACCESSDENIED`; `actionlint` is not installed. YAML syntax and Prettier checks passed, but GitHub-specific validation remains unverified. |
| Android SDK package inventory | BLOCKED — local | The installed SDK at `C:\platform-tools` contains API 36 and Build Tools 36.0.0, but no API 37 platform or emulator. Its SDK CLI attempted to download Android CLI from `dl.google.com` and the environment rejected the socket. No SDK packages were installed or changed. The API 37.0 package and emulator image were checked against Android/AGP release documentation and emulator-runner support. |
| Android Gradle checks | NOT RUN — local | API 37.0 is absent locally and outbound SDK/Gradle downloads are blocked. JDK 21 is present. No Android check is claimed from this turn. |
| GitHub Actions after workflow edit | NOT RUN | The workflow edits are not yet confirmed by a remote run. |

The exact reported CI failure causes are missing Silo/Mailpit services in the backend job and the API package identifier mismatch. The API 37 emulator image is kept at 37.0; compile SDK and target SDK remain API 37. The existing `testDebugUnitTest`, `assembleDebug`, `ktlintCheck`, `detekt`, and `connectedDebugAndroidTest` commands remain enabled.
