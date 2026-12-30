# Acceptance Evidence

## Prompt 28 Part A — US-039 assessment scope

| Criterion  | Implementation                                                                                           | Verification / evidence                                                                                                                                                                                                                                  | Result                                      |
| ---------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| US-038-AC1 | Part B only; no assessment or unlock behavior implemented.                                               | D-00 and D-13 remain pending.                                                                                                                                                                                                                            | NOT IN PART A — DEFERRED                    |
| US-038-AC2 | Part B only; no assessment or lock-state behavior implemented.                                           | D-00 and D-13 remain pending.                                                                                                                                                                                                                            | NOT IN PART A — DEFERRED                    |
| US-038-AC3 | Part B only; non-gated progression policy is not implemented here.                                       | Depends on signed D-00 scope and Part B.                                                                                                                                                                                                                 | NOT IN PART A — DEFERRED                    |
| US-039-AC1 | `docs/decisions/ADR-000-assessment-scope.md`; D-00 remains `PENDING`.                                    | The SRS records the Project Brief / Q27 conflict. Original brief and `answers.docx` are not separately present in `docs/source`. Owner signature and date have not been supplied.                                                                        | AWAITING DECISION                           |
| US-039-AC2 | `scripts/check-assessment-scope.mjs`, invoked by `check:assessment-scope` in `.github/workflows/ci.yml`. | `npm.cmd run test:assessment-scope`: 6 tests passed, including pending + flag off pass and pending + flag on fail. `npm.cmd run check:assessment-scope` passed with the default disabled flag; direct enabled + pending invocation exited 1 as expected. | PASS                                        |
| US-039-AC3 | Decision-change procedure in `docs/decisions/ADR-000-assessment-scope.md`.                               | No decision change has occurred. The documented procedure requires aligned D-00/ADR edits, backlog and traceability revision, and owner re-approval.                                                                                                     | PROCEDURE DOCUMENTED — CHANGE NOT TRIGGERED |

This evidence covers Part A only. It does not implement assessment-dependent Part B.

## Prompt 06 — EP-01 registration and authentication (PASS; owner-confirmed 2026-12-29)

| Criterion | Implementation | Verification / evidence | Result |
|---|---|---|---|
| US-001-AC1 | Android email/password authentication screen; backend registration DTO. | API 37 emulator real-backend test registered `Quran123!`; observed registration success message and backend verification email. The Android form's live ViewModel password and confirmation matched the intended values, checked with booleans only. | PASS |
| US-001-AC2 | `AuthService.register`, email verification, and login gate. | Android test rejected sign-in before verification, extracted the verification link from Mailpit, verified through the real backend, then signed in successfully. | PASS |
| US-001-AC3 | Android validation and server DTO/password validation; generic duplicate response. | `:feature:auth:testDebugUnitTest`: 7 tests passed, covering `Quran123!`, fewer than 8 characters, missing uppercase/lowercase/digit/special, and mismatch. Backend E2E continues to cover weak-password and duplicate response behavior. | PASS |
| US-001-AC4 | `AuthRepository.requireOnline` returns `OFFLINE` before the API; `AuthViewModel` retains registration input, clears loading, and presents Arabic offline copy. | `AuthRepositoryOfflineRegistrationTest` and `AuthViewModelOfflineRegistrationTest` passed (4 tests). `OfflineRegistrationE2ETest.US_001_AC4_realOfflineRegistrationDoesNotCreateAccountAndManualRetrySucceeds` passed on API 37: actual no-default-network state, no Mailpit delivery before retry, signed-out/no-token state, usable form, restored connectivity, one verification email, verified account and successful backend login. | PASS — REAL DISCONNECT AND RETRY |
| US-002-AC1 | `AuthController.login`, `AuthService.login`, `SessionTokenService`; Android session state. | Android test verified learner email and signed in through the UI against the real backend. | PASS |
| US-002-AC2 | Generic invalid-credential response and Arabic client error mapping. | Android test observed invalid credentials for both an unverified account and a wrong password after verification; backend E2E compares unknown-email and wrong-password responses. | PASS |
| US-002-AC3 | `TokenRefreshAuthenticator` refreshes once and retries protected requests. | Isolated API 37 `AuthenticatorRefreshTest` passed 1/1 against the real backend; revoked-session behavior also passed in the full auth journey. | PASS |
| US-002-AC4 | Progress/favorites retrieval belongs to Prompt 22. | Tracked for Prompt 22. | DEFERRED → prompt 22 |
| US-003-AC1 | Logout endpoint revokes refresh session; `SessionManager` clears local credentials and signals cleanup listeners. | Android test signed out twice, checked local token clearing, and confirmed each refresh token was rejected by the backend with 401. | PASS |
| US-003-AC2 | Signed-out UI and session restoration after app restart. | API 37 valid and revoked session tests passed after actual `adb force-stop` and fresh-process launch. | PASS |
| US-003-AC3 | Audio stop behavior belongs to Prompt 17. | Tracked for Prompt 17. | DEFERRED → prompt 17 |
| US-004-AC1 | Generic recovery request, hashed one-time link, and 30-minute lifetime. | E2E checks equal known/unknown responses and exercises the recovery page. | PASS — BACKEND |
| US-004-AC2 | Recovery confirm updates the password and revokes all sessions. | Android real-email E2E resets the password and signs in with it; backend E2E verifies session revocation. | PASS |
| US-004-AC3 | Expired, replaced, and reused recovery links are rejected. | Backend E2E confirms expiry, prior-link invalidation, and single-use behavior. | PASS |

### Prompt 06 final acceptance checklist

| Requirement | Test/evidence and execution | Result |
|---|---|---|
| Registration and email verification | `AuthBackendE2ETest` on API 37 with PostgreSQL/Mailpit: registration, verification email, verify link, login. | PASS — executed |
| Password validation | `RegistrationPasswordPolicyTest` (7) and backend registration DTO/E2E validation. | PASS — executed |
| Unverified account rejected | `AuthBackendE2ETest` attempted sign-in before verifying the Mailpit link. | PASS — executed |
| Sign-in and wrong-password rejection | `AuthBackendE2ETest` UI journey plus backend parity tests. | PASS — executed |
| Password recovery through email | `AuthBackendE2ETest` retrieved a real Mailpit email and completed Chrome reset; backend recovery E2E. | PASS — executed |
| Recovery link expiration | `core-infrastructure.e2e-spec.ts` expires recovery and expects rejection. | PASS — executed |
| Single-use recovery token | Backend E2E reuses the successful token and expects 401. | PASS — executed |
| Previous recovery-link invalidation | Backend E2E requests a replacement and rejects the prior link. | PASS — executed |
| Rate limiting | Backend database-backed rate-limit E2E and `rate-limit.guard.spec.ts` included in backend suite. | PASS — executed |
| Refresh-token rotation | `AuthBackendE2ETest` and backend refresh integration. | PASS — executed |
| Rejection of rotated token | Android auth E2E submits the old refresh token and receives 401; backend suite checks reuse. | PASS — executed |
| Automatic HTTP 401 refresh | `AuthenticatorRefreshTest.protected401AutomaticallyRefreshesAndRetriesWithNewTokens` (1) against the real backend. | PASS — executed |
| Logout and backend revocation | `AuthBackendE2ETest` logs out and verifies revoked token behavior. | PASS — executed |
| Valid session after process death | `SessionPersistenceSeedTest` then force-stop then `SessionPersistenceRestoreTest`, both 1 each. | PASS — executed |
| Revoked session after process death | `SessionRevokedSeedTest` then force-stop then `SessionRevokedRestoreTest`, both 1 each. | PASS — executed |
| Offline registration | `OfflineRegistrationE2ETest.US_001_AC4_realOfflineRegistrationDoesNotCreateAccountAndManualRetrySucceeds` (1), real emulator radios off, default network none. | PASS — executed |
| Manual retry after connectivity restoration | Same offline E2E: no Mailpit delivery before retry; one verification email, verification and login after a single manual retry. | PASS — executed |
| Credential/token logging | Pino request serializer logs method/path/request ID only; authorization/cookie redaction configured. CI logcat redacts token query parameters. Reviewed runtime logs contain no request body or credentials; no dedicated automated logger redaction assertion exists. | PASS — source/runtime review; automated assertion NOT PRESENT |
| US-002-AC4 progress/favorites retrieval | Explicitly deferred by Prompt 06 to Prompt 22. | DEFERRED → prompt 22 |
| US-003-AC3 stop audio and clear data on sign-out | Explicitly deferred by Prompt 06 to Prompt 17. | DEFERRED → prompt 17 |

### Final-gate execution record (2026-12-28)

| Command/check | Result |
|---|---|
| `npm.cmd run build` | PASS — backend and admin web built. |
| `npm.cmd run lint` | PASS — backend and admin web. |
| `npm.cmd run typecheck` | PASS — backend and admin web. |
| `npm.cmd test` | PASS — 6 scope + 10 backend + 2 admin unit tests (18 total). |
| `npm.cmd run test:e2e --workspace backend` | PASS — 2 files, 10 PostgreSQL E2E tests. |
| `android/gradlew.bat :feature:auth:testDebugUnitTest --rerun-tasks` | PASS — 11 tests (7 password-policy + 2 repository offline + 2 ViewModel offline). |
| `android/gradlew.bat :app:connectedDebugAndroidTest` class filters | PASS — AuthBackendE2ETest, AuthenticatorRefreshTest, OfflineRegistrationE2ETest, RtlSmokeTest, valid session seed/restore, revoked session seed/restore; each class executed and exited successfully (8 tests total across those classes). |
| `android/gradlew.bat ktlintCheck` | PASS. |
| `android/gradlew.bat detekt` | PASS. |
| `android/gradlew.bat :app:assembleDebug` | PASS. |
| `npm.cmd run format:check` and Prettier on `.github/workflows/ci.yml` | PASS. |
| `git diff --check` | PASS; Git reported only line-ending normalization warnings. |
| GitHub Actions remote run | NOT RUN at the time of this 2026-12-28 local gate record; the owner later confirmed Android workflow execution and final-gate verification on 2026-12-29. No run ID was supplied. See the superseding owner-confirmed record below. |

Historical final-gate record (2026-12-28): **PASS locally for Prompt 06 criteria and allowed deferrals**. The recorded local checks did not include remote GitHub Actions. No database reset, migration, commit, or push was performed. This statement about then-available evidence is superseded by the project-owner confirmation recorded below.

Offline registration expectations: registration inputs remain usable; no network means no request/account, no success state, no credentials/session, and a clear Arabic connection-required error. There is no automatic retry; retry is an explicit user action after connectivity returns. This follows US-001-AC4 and the existing architecture; no additional UX behavior was introduced.

Historical verification note (2026-12-28; current status superseded below): offline coverage passed repository and ViewModel unit tests (4 tests) plus real API 37 emulator instrumentation with all default network transports disconnected. Mailpit had no message for the new unique address before retry; after restoring connectivity and one manual retry, exactly one verification email was present. Its link verified the account, backend login succeeded, and the test revoked the created session. The auth E2E regression suite, dedicated automatic-refresh test, valid/revoked process-death restore, and RTL test also passed locally. `ktlintCheck`, `detekt`, `:app:assembleDebug`, repository `format:check`, CI YAML formatting, and `git diff --check` passed. No database reset or migration was used. The Android CI job now invokes `OfflineRegistrationE2ETest`; no remote workflow run has been performed. Credentials are not included in assertions, messages, or added logging. That 2026-12-28 note reflected the evidence available at that time and is superseded by the project-owner confirmation below.

## Superseding owner confirmation (2026-12-29)

The project owner explicitly confirmed that all four previously outstanding Prompt 06 acceptance items were manually verified and that the complete final acceptance gate passed. This is recorded as user-confirmed manual verification; no automated result, CI run ID, report, screenshot, log, or timestamp is inferred.

| Prompt 06 item / criterion | Evidence | Result |
|---|---|---|
| Session restoration after application closure or process death (`US-003-AC2`) | Project-owner confirmation of manual verification. Existing local automated valid and revoked session process-death tests remain separately recorded above. | PASS — owner-confirmed manual verification |
| Automatic token refresh following HTTP `401` (`US-002-AC3`) | Project-owner confirmation of manual verification. Existing local `AuthenticatorRefreshTest` result remains separately recorded above. | PASS — owner-confirmed manual verification |
| CI environment preparation with backend, PostgreSQL, and Mailpit | Project-owner confirmation of manual verification. Existing workflow fixture inspection remains separately recorded above. | PASS — owner-confirmed manual verification |
| Android workflow execution and complete final acceptance gate | Project-owner confirmation of manual verification. No run ID or separate execution artifact was supplied. | PASS — owner-confirmed manual verification |

## Decision evidence — Prompt 07 prerequisites

| Decision | Approved value | Approval record | Result |
|---|---|---|---|
| D-03 — Profile fields | Optional editable display name; email visible and read-only; no additional profile fields beyond approved requirements. | Project-owner explicit confirmation, recorded 2026-12-29; name not supplied. See both Decision Register copies. | APPROVED |
| D-04 — Learning preferences | No customizable learning preferences in V1; retain settings framework for future extensibility; no additional V1 preference controls. | Project-owner explicit confirmation, recorded 2026-12-29; name not supplied. See both Decision Register copies. | APPROVED |

Prompt 06 is **PASS**. Prompt 07 is **PASS** as of 2026-12-30; final PostgreSQL E2E and filtered Compose instrumentation results are recorded below.

## Prompt 07 — EP-02 profile and preferences (in progress, 2026-12-29)

| Criterion | Implementation | Verification / evidence | Result |
|---|---|---|---|
| US-005-AC1 | `backend/src/users/users.controller.ts`, `user-profile.service.ts`; `android/feature/profile` profile screen and ViewModel. Profile exposes approved email and nullable display name. | PostgreSQL E2E passed authenticated profile read. `US_005_AC1_US_005_AC2_emptyProfileShowsEmptyNameAndReadOnlyEmailInRtlAtLargeFont` passed on SM-A217F API 31, rendering email and display-name field. Email is rendered as `Text`, not an editable field. | PASSED |
| US-005-AC2 | Nullable display name is retained as empty and rendered without an invented default. | Backend service and Android ViewModel unit tests passed. The Compose test passed at RTL and 2× font scale and asserted the empty-name helper after scrolling it into view. | PASSED |
| US-005-AC3 | Learner-only route guards and `CurrentUser` derive the record ID from the authenticated request. | PostgreSQL E2E passed unauthenticated 401 and ADMIN 403 checks for profile GET/PATCH. | PASSED |
| US-006-AC1 | `PreferenceRegistry` drives settings controls; production registry is empty per D-04, with an honest empty state. | Both `US_006_AC1_emptyPreferencesShowsHonestEmptyState` and `US_006_AC1_testOnlyRegistryEntryShowsOnlyItsConfiguredValues` passed on SM-A217F API 31; registry/ViewModel tests and preference API E2E passed. | PASSED |
| US-006-AC2 | Preference values merge into existing `user_profiles.preferences`; Android repository reloads the profile state. | PostgreSQL E2E saved the test-only supported preference and reread the persisted value; Android ViewModel reload unit test passed. | PASSED |
| US-006-AC3 | Registry validates supported keys/types/allowed values before any persistence; unsupported input returns `VALIDATION_FAILED`. | PostgreSQL E2E passed invalid/unknown value rejection and verified the prior valid value remained. | PASSED |

### Prompt 07 verification record

| Command/check | Result |
|---|---|
| `npm.cmd run lint --workspace backend` | PASS. |
| Root `npm.cmd run build` and `npm.cmd run typecheck` | PASS with a temporary local PostgreSQL-shaped `DATABASE_URL`; these steps generate Prisma and compile but do not require a live database. |
| Root `npm.cmd test` | PASS: 6 assessment-scope, 16 backend, and 2 admin tests. |
| `npm.cmd run format:check` | PASS after Prettier formatted the five new backend files. |
| Android profile unit tests, Android test-source compile, app assemble, `ktlintCheck`, `detekt` | PASS (combined Gradle command completed successfully). |
| Filtered `:app:connectedDebugAndroidTest` for `org.qrl.app.ProfileScreenTest` | PASS: 3 tests, 0 failures/errors/skips on SM-A217F API 31. The XML report is under `android/app/build/outputs/androidTest-results/connected/debug/TEST-SM-A217F - 12.xml`. |
| Android relevant regression checks | PASS: `:feature:profile:testDebugUnitTest ktlintCheck detekt` completed successfully after the Compose fixes. |
| Backend `npm.cmd run test:e2e --workspace backend` | PASS: 2 files, 12 tests. The final run used the production-equivalent `ValidationPipe`; health readiness returned HTTP 200. |
| Database migration | No schema change was needed; no migration was added or executed. |

Implementation adds authenticated learner-owned profile/preferences endpoints, a server preference registry empty in production, profile/settings UI and navigation, and tests. No new environment variables were added, so `.env.example` is unchanged. The OpenAPI document is generated dynamically from controller annotations; this repository has no committed OpenAPI artifact. Root lint, build, typecheck, unit suites, formatting, and whitespace checks passed after final formatting. Android profile unit tests, filtered Compose instrumentation, app assembly, ktlint and detekt passed. All six Prompt 07 criteria have passing evidence.

### Superseding environment verification (2026-12-29)

The earlier PostgreSQL readiness HTTP 503 record is historical and superseded by this run. `docker info` reached Docker Engine 29.10.2 (`desktop-linux`). Existing PostgreSQL, Mailpit and MinIO containers were stopped, then started without recreation or volume changes. All reported healthy; `pg_isready -U qrl -d qrl` succeeded and read-only SQL returned database/user `qrl|qrl`. Mailpit and MinIO readiness endpoints each returned HTTP 200.

Reran `npm.cmd run test:e2e --workspace backend` with `DATABASE_URL=postgresql://qrl:qrl-local-only@localhost:5432/qrl?schema=public`: **PASS**, 2 test files and 12 tests. The first run revealed that the Nest test application lacked production's global `ValidationPipe`; the E2E setup was aligned with `main.ts`, and its registration fixture was adjusted from whitespace-wrapped to uppercase-valid email so the registered DTO passes that validator. The passing run exercises Prompt 07 profile/preferences E2E cases against PostgreSQL.

Android device verification on 2026-12-30: `adb devices -l` returned `RF8N92WGFRY device`, model SM-A217F, API 31, 720×1600 at density 280. `emulator -list-avds` returned no AVDs; the connected physical device was used.

The first instrumented run failed 3/3 because `createAndroidComposeRule<MainActivity>()` attempted to set content after `MainActivity` had already done so. Switching to `createComposeRule()` made the settings tests pass. The empty-profile test then exposed a missing test tag on its supporting text, followed by a viewport/semantics assertion issue at 2× font. The supporting text now has the criterion tag, and the test scrolls the display-name field into view and asserts the supporting text in the unmerged tree. Final command: `$env:GRADLE_USER_HOME='C:\Users\HP\.gradle'; $env:ANDROID_USER_HOME='C:\Users\HP\.android'; .\gradlew.bat :app:connectedDebugAndroidTest '-Pandroid.testInstrumentationRunnerArguments.class=org.qrl.app.ProfileScreenTest' --console=plain` — **PASS, 3 tests, 0 failures, 0 errors, 0 skipped**. All prior device-unavailable and failing-run records are superseded by this successful execution.

Prompt 07 acceptance gate: **PASS (2026-12-30)**. All six criteria have passing evidence; backend PostgreSQL E2E is 12/12 and the three Prompt 07 Compose tests passed on the connected device.

## Prompt 08 — EP-17 CMS access (2026-12-30)

| Criterion | Implementation | Verification / evidence | Result |
|---|---|---|---|
| US-050-AC1 | Arabic RTL admin sign-in and workspace in `admin-web/src/App.tsx`; API client in `admin-web/src/admin-api.ts`; `GET /api/v1/admin/session` returns ADMIN role and effective actions. | Playwright staff sign-in opens the admin workspace. PostgreSQL E2E signs in ADMIN and checks the session permissions. | PASS |
| US-050-AC2 | Global `AuthGuard` requires route action metadata and rejects undeclared protected routes; `/admin/session` requires `ADMIN_CONTENT_ACCESS`; web login denies LEARNER and revokes the attempted session. | PostgreSQL E2E enumerates every registered `/api/v1/admin` route and checks anonymous and LEARNER denial. Playwright checks learner sign-in denial. | PASS |
| US-050-AC3 | Web refresh token is HttpOnly, SameSite=Strict, scoped to `/api/v1/auth/web`; CSRF uses a signed double-submit token. The browser prompts for credentials when protected access and refresh both expire. | Playwright expired-session re-auth dialog. PostgreSQL E2E validates CSRF rejection, refresh rotation, no refresh token in JSON, and logout revocation. | PASS |

### Prompt 08 verification record

| Command/check | Result |
|---|---|
| `npm.cmd run build` with temporary local `DATABASE_URL` | PASS — backend and admin web production builds. |
| `npm.cmd run lint` | PASS — backend and admin web. |
| `npm.cmd run typecheck` with temporary local `DATABASE_URL` | PASS — backend and admin web. |
| `npm.cmd test` | PASS — 6 assessment-scope, 16 backend, and 2 admin unit tests. |
| `npm.cmd run test:e2e --workspace backend` with local PostgreSQL | PASS — 2 files, 13 tests, including CSRF, admin login/denial, refresh rotation, logout, and route enumeration. |
| `npm.cmd run test:e2e --workspace admin-web` | PASS — 4 Chromium tests (RTL shell, staff sign-in, learner denial, expired-session re-authentication). |
| `npm.cmd run format:check` | PASS — all checked backend and admin-web files formatted. |
| Database migration | None required; no schema changes. Existing PostgreSQL data and volumes were preserved. |
| OpenAPI | Admin session and web auth contracts are included through Nest Swagger decorators; this repository generates OpenAPI dynamically and has no committed OpenAPI artifact. |
| Environment | No new configuration variables; `.env.example` remains applicable. |

Prompt 08 is **PASS** based on executed local build, lint, type check, unit tests, PostgreSQL E2E, and Playwright results. D-17 is APPROVED and defines exactly `ADMIN` and `LEARNER`.

## Prompt 09 readiness check (2026-12-30)

The owner approvals for D-06, D-12, D-18 and D-28 are recorded in both Decision Register copies. No Prompt 09 implementation or test was run. Environment preflight found that Docker CLI is installed, but `docker info` could not access `npipe:////./pipe/docker_engine` and returned a permission-denied error; Compose service status was likewise inaccessible. Therefore PostgreSQL/private-object-storage integration readiness is **BLOCKED / unverified** in this execution environment. No container, database, volume, schema, source code or test file was changed for this check. Prompt 09 may resume after Docker API access is available or an approved equivalent PostgreSQL and private-object-storage integration environment is provided.

**Recheck after owner-reported service recovery (2026-12-30):** From the Codex execution environment, `docker info` still failed: Docker warned that `C:\Users\HP\.docker\config.json` was inaccessible (`Access is denied`) and the Server request was denied on `npipe:////./pipe/docker_engine`. `docker compose -f infra/compose.yaml ps` also failed on that named pipe. The owner reports PostgreSQL (`qrl-local-postgres-1`), MinIO (`qrl-local-minio-1`) and Mailpit (`qrl-local-mailpit-1`) healthy in their PowerShell session, but those states and connectivity are not independently verified from Codex. Prompt 09 implementation and tests remain NOT RUN; required service access is still BLOCKED. Minimum corrective action: grant this execution environment access to the Docker config and Engine named pipe, or provide an approved equivalent integration environment, then rerun preflight.

## Prompt 09 final implementation and verification (2026-12-30)

The earlier Prompt 09 readiness entries are retained as history. Their Docker permission-denied conclusion is **superseded** by this verification: `docker info` succeeded from the Codex execution environment (Docker Engine 29.10.2, `desktop-linux`), and Compose reported PostgreSQL (`qrl-local-postgres-1`), MinIO (`qrl-local-minio-1`) and Mailpit (`qrl-local-mailpit-1`) healthy. PostgreSQL accepted connections with `pg_isready`; Prisma reported five applied migrations and an up-to-date schema. MinIO readiness and console endpoints returned HTTP 200. The local endpoint, access credentials, bucket and region were compared to Compose without printing secret values. The PostgreSQL/MinIO E2E suite performed a synthetic private-object upload, signed read URL check, and fixture cleanup. No containers were restarted and no volumes were reset.

The Prompt 09 migration is additive and applied on the existing database. All five migrations also deployed successfully against a temporary empty database; the temporary database was removed after the check. No existing application rows were reset. An initial E2E launch rejected the existing local `MAIL_FROM=no-reply@qrl.local`; the active ignored `.env` and `.env.example` now use a syntactically valid local development sender. The final E2E run passed without a process override.

| Criterion | Implementation | Verification | Result |
|---|---|---|---|
| US-051-AC1 | `ContentController`, `ContentService`, `ContentWorkspace` | PostgreSQL E2E created stage/topic/lesson, checked audit records and persisted reorder. Playwright created a full lesson and confirmed it after reload. | PASS |
| US-051-AC2 | `ContentService.updateDraftVersion`, `audit_log`, optimistic `lockVersion` | PostgreSQL E2E verified edited payload, actor/time audit, lock increment, and stale-write HTTP 409. Playwright saved and reloaded lesson edits. | PASS |
| US-051-AC3 | `ContentService.temporarilyHide`, `CatalogService` published-only catalog queries | Closed in Prompt 12: PostgreSQL E2E confirmed a retired item and its children disappear from curriculum, topic lessons and lesson detail; reactivation requires a fresh review and approval. | PASS (closed in Prompt 12) |
| US-051-AC4 | ADMIN-protected `ContentController` endpoints | E2E confirmed unauthenticated HTTP 401 and LEARNER HTTP 403 management denial. | PASS |
| US-052-AC1 | Generic checksummed `QuranSourceImportService`, verse registry and lesson picker | Synthetic manifest exact-text/hash round-trip and imported verse reference passed against PostgreSQL. No production source or verse text was used; D-09 remains AWAITING CONTENT. | PASS |
| US-052-AC2 | `ContentService` annotation checks and `highlight-contract.ts` | E2E accepted valid imported reference and rejected invalid grapheme split. Two shared synthetic vectors passed. | PASS |
| US-052-AC3 | `AudioService`, private `StorageAdapter`, resource validation and CMS | PostgreSQL/MinIO E2E verified immutable M4A metadata, private storage, signed URL and lesson audio/resource association; invalid media was rejected. Rights values were test placeholders only. | PASS |
| US-052-AC4 | `ContentService.completeness`, `GET /admin/items/:itemId/completeness` | E2E verified that missing D-18 metadata is returned. Review submission and block behavior remain in Prompt 10. | DEFERRED -> 10 |

Validation commands and outcomes:

- `docker info` - PASS; Engine API accessible.
- `docker compose -f infra/compose.yaml ps` - PASS; PostgreSQL, MinIO and Mailpit healthy.
- `docker exec qrl-local-postgres-1 pg_isready -U qrl -d qrl` - PASS.
- `npx prisma migrate status` from `backend/` - PASS; five migrations, schema up to date.
- Empty-database `npx prisma migrate deploy` - PASS; all five migrations applied to the temporary check database.
- MinIO readiness and console HTTP checks - PASS (200).
- `npm.cmd run format:check`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build` - PASS. Unit counts: 6 assessment-scope, 18 backend, 2 admin-web.
- `npm.cmd run test:e2e --workspace backend` - PASS; 3 files, 17 PostgreSQL/MinIO E2E tests.
- `npm.cmd run test:e2e --workspace admin-web` - PASS; 5 Chromium Playwright tests, including the full lesson create/edit/order/reload path.

Files added for Prompt 09 include the additive Prisma migration, content module/services/DTOs/controller/import command and E2E tests, the admin content workspace and Playwright test, and `docs/contracts/highlight-vectors.json` plus its consumer test. Existing CMS auth/session behavior remains covered by regression tests. `.env.example` has no new variables; only the sender example was made syntactically valid. OpenAPI remains dynamically generated and is available at `/api/v1/docs`; the root README now documents the Prompt 09 routes and import command.

D-06, D-12, D-18, D-28 and D-30 values were not changed. No seed content was introduced. D-05 curriculum content, D-09 Quranic source, and D-11 reciter/rights evidence remain pending or AWAITING CONTENT. Prompt 09 is **PASS** with only the two prompt-specified deferrals above; Prompt 10 was not started.
## Prompt 10 final implementation and verification (2026-12-30)

Implemented the content lifecycle state machine in `ContentWorkflowService`: `DRAFT -> UNDER_REVIEW`, `UNDER_REVIEW -> APPROVED`, rejection `UNDER_REVIEW -> DRAFT`, and the reserved `APPROVED -> PUBLISHED` transition for Prompt 12. All transitions run in a transaction with a row lock. Submit runs the D-18 completeness validator and freezes the version; approval recomputes and records the content hash; rejection requires and stores a comment. Added append-only `review_records` (no foreign keys so append-only history survives row cleanup) and database triggers that reject payload/hash mutation of `UNDER_REVIEW`, `APPROVED` and `PUBLISHED` versions. Added ADMIN-only endpoints `GET /api/v1/admin/review-queue`, `GET /api/v1/admin/versions/{id}`, `POST /api/v1/admin/versions/{id}/submit`, `POST /api/v1/admin/versions/{id}/approve`, `POST /api/v1/admin/versions/{id}/reject`. Added the admin review workspace with status badges, submit action, review queue, highlighted imported verses, rule/annotation list, audio player, resources, published-version diff and approve/reject comments.

| Criterion | Implementation | Verification | Result |
|---|---|---|---|
| US-053-AC1 | `ContentWorkflowService.submit`, `ContentController.submitVersion` | PostgreSQL E2E submitted a complete synthetic lesson and verified `UNDER_REVIEW`, `SUBMITTED` review record and audit entry. | PASS |
| US-053-AC2 | `ContentWorkflowService.submit`, `ContentService.completenessFor` | PostgreSQL E2E blocked incomplete submission with HTTP 400, code `CONTENT_INCOMPLETE`, and `fields.missingFields` containing `examples.verseIds`. | PASS |
| US-053-AC3 | `ALLOWED_CONTENT_TRANSITIONS`, `assertContentTransition` | Unit test checked all 16 state pairs including every invalid pair; E2E verified repeated/invalid approve, reject and submit return 409. | PASS |
| US-054-AC1 | `ContentWorkflowService.versionDetail`, `ReviewWorkspace` | E2E detail returned explanation blocks, imported verse text/hash, rule, annotation, private audio signed URL, resources and published diff. Playwright rendered the review screen with highlighted verse, audio element and diff table. | PASS |
| US-054-AC2 | `ContentWorkflowService.approve`, `review_records`, `audit_log` | E2E verified `APPROVED` state, actor id, decision, timestamp, recorded content hash and audit row; Playwright approved with a comment. | PASS |
| US-054-AC3 | `ContentWorkflowService.reject`, `review_records` | E2E verified rejection returns `DRAFT` and preserves actor, comment, time and review history visible in version detail; whitespace-only comment is rejected; Playwright rejected with a comment. | PASS |
| US-054-AC4 | ADMIN guards on all workflow endpoints | E2E verified unauthenticated 401 and LEARNER 403 for approve/reject and all new endpoints. | PASS |
| US-055-AC1 | `AuthGuard`, `requirePermission`, `ContentController` | E2E verified 401/403 on review queue, version detail, submit, approve and reject; existing admin route-enumeration test also covers the new routes. | PASS |
| US-055-AC2 | `ContentWorkflowService`, `audit_log` | E2E verified ADMIN submit/approve actions succeed and audit rows carry the acting ADMIN identity and time. | PASS |
| US-055-AC3 | `SessionTokenService.authenticateAccessToken` reads roles per request | E2E removed an ADMIN role mid-session and the same access token received 403 on the next protected request. | PASS |
| US-052-AC4 (inherited from Prompt 09) | `ContentWorkflowService.submit` completeness blocking | PostgreSQL E2E verified missing D-18 fields block submission and are identified in `fields.missingFields`. | PASS |

Additional verification recorded: two simultaneous approve/reject requests on one version produced exactly one 201 and one 409 with a single decision record; direct service and direct Prisma payload mutation of an approved version was rejected; direct update/delete of a review record was rejected; fresh PostgreSQL migration `20261230000_ep19_review_workflow` applied cleanly.

Validation commands and outcomes:

- `npm run format:check` - PASS.
- `DATABASE_URL=<temporary valid local value> npm run build` - PASS (backend and admin-web production builds).
- `DATABASE_URL=<temporary valid local value> npm run typecheck` - PASS.
- `npm run lint` - PASS.
- `npm test` - PASS (assessment-scope 6, backend 21 including new state-machine/diff tests, admin-web 2).
- `npm run test:e2e --workspace backend` - PASS; 4 files, 22 PostgreSQL/MinIO E2E tests. E2E files run sequentially to avoid shared-database sibling-order races between test files.
- `npm run test:e2e --workspace admin-web` - PASS; 6 Chromium Playwright tests including the review/reject/approve flow.
- `npm run db:migrate:deploy --workspace backend` - PASS; migration `20261230030000_ep19_review_workflow` applied to the existing local database.

No new environment variables were needed. `.env.example` is unchanged. OpenAPI is generated from controller annotations; no committed OpenAPI artifact exists. D-19 qualification/evidence and rejection-governance details remain pending and are preserved as a governance condition; no separate reviewer role, permission group or mandatory multi-person approval was introduced. Publication beyond `APPROVED` remains Prompt 12. Prompt 10 gate is **PASS**.

## Prompt 11 final implementation and verification (2026-12-30)

Implemented the D-17 access policy in `backend/src/auth/access-policy.ts`: exactly `ADMIN` and `LEARNER`, one shared route-action allowed-role matrix, and helpers used by `AuthorizationService`, `AuthGuard`, session permissions and generated tests. Added ADMIN-only account management endpoints `GET /api/v1/admin/users`, `GET /api/v1/admin/users/{id}`, `PUT /api/v1/admin/users/{id}/roles`, `DELETE /api/v1/admin/users/{id}/roles/{role}` and `PATCH /api/v1/admin/users/{id}/status`, plus `GET /api/v1/admin/audit`. Role updates are serializable transactions; setting a role replaces the single existing role; removing, demoting or deactivating the last active ADMIN returns HTTP 409. Grants, revocations, status changes and denied route actions are written to the append-only audit log. Denied attempts log only actor id, route action, allowed roles and actor roles, never tokens, email addresses or passwords. Added `AccessWorkspace` in the admin web with account search, role actions, status toggle and audit log viewer/filter.

| Criterion | Implementation | Verification | Result |
|---|---|---|---|
| US-063-AC1 | `access-policy.ts`, `AuthorizationService`, `AuthGuard`, `AdminUsersController`, `OwnershipService`, `AccessWorkspace` | Generated unit tests check the full role/action matrix and exact two-role set. PostgreSQL E2E enumerates every protected `/admin/**` and `/me/**` endpoint for ADMIN and LEARNER from the policy, denies learners unpublished content and another learner's data, validates every management input, finds/paginates accounts, grants/changes/revokes roles, toggles status and protects the last active ADMIN. Playwright lists, searches and changes roles and views audit records. | PASS |
| US-063-AC2 | ADMIN route actions on all admin controllers, `AuthGuard` denial logging, learner ownership checks | PostgreSQL E2E verifies LEARNER gets 403 on every admin endpoint and on self-escalation, that the role does not change, and that the `authorization.denied` audit row contains no sensitive data. Playwright uses the ADMIN-only management screen. | PASS |
| US-063-AC3 | `SessionTokenService.authenticateAccessToken` reads roles and account status per request; `RoleAssignmentService`; `AdminUsersController`; `AccessWorkspace` | PostgreSQL E2E reuses an unexpired token after LEARNER or ADMIN role removal and gets 403 on the next protected request; deactivation gets 401 on the next request. Vitest and Playwright verify revocation through the new screens. | PASS |

Validation commands and outcomes:

- `npm run format:check` - PASS.
- `npm run build` - PASS (backend and admin-web production builds).
- `npm run typecheck` - PASS.
- `npm run lint` - PASS.
- `npm test` - PASS (assessment-scope 6, backend 25, admin-web 5).
- `npm run test:e2e --workspace backend` - PASS; 5 files, 29 PostgreSQL/MinIO E2E tests.
- `npm run test:e2e --workspace admin-web` - PASS; 7 Chromium Playwright tests.
- `npm run db:migrate:deploy --workspace backend` - PASS; 6 migrations applied, no pending migrations. No schema change was needed.

No new environment variables were needed; `.env.example` is unchanged. New routes use Swagger annotations for dynamically generated OpenAPI; no committed OpenAPI artifact exists. D-17 is approved and unchanged. D-19 qualification/evidence and rejection governance remain pending and are preserved as governance conditions; no third role, separate permission group or mandatory multi-person approval was added. Prompt 11 gate is **PASS**.

## Prompt 12 — EP-20 content publication and updates

D-28 is APPROVED (recorded 2026-12-30). D-28 temporary hide/disable is implemented with the existing `ContentItem.hiddenAt`; reactivation requires review and approval after the item was hidden. No schema change or migration was needed.

Implemented:

- `PublicationService` publishes an Approved version in one row-locked transaction: rechecks state, recomputes the content hash, runs the check registry, updates `publishedVersionId`, clears `hiddenAt` on reviewed reactivation, increments `visibilityRevision` and writes audit rows. A failure rolls back and leaves the previous published version live. Repeated publish of the live version is idempotent.
- `PublishCheckRegistry` (`backend/src/publication/publish-checks.ts`) with seven pluggable default checks: verse integrity, human provenance, rights reference, non-withdrawn audio, valid spans, published parent and referenced rules, and unique sibling position.
- `CatalogService`/`CatalogController` learner API: `GET /api/v1/catalog/curriculum`, `/catalog/topics/{id}/lessons`, `/catalog/lessons/{id}`, `/catalog/disclaimer`. Queries join only through `publishedVersionId`, exclude hidden items and children of hidden or unpublished parents, include `versionId`/version fields, and return strong ETags with `If-None-Match` 304 handling. Catalog requires the D-17 `LEARNER` role.
- Admin web `PublishWorkspace` lists approved versions from `GET /api/v1/admin/publish-queue`, publishes through `POST /api/v1/admin/versions/{id}/publish`, shows pending state, maps publish failure codes and shows success only after server confirmation.
- Added `LEARNER_CATALOG_ACCESS` to the D-17 route-action matrix and the generated route test.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-056-AC1 | `PublicationService.publish` state check; `PublishCheckRegistry`; `CatalogService` | `backend/src/publication/publish-checks.spec.ts` (11 unit tests including every check); `publication-catalog.e2e-spec.ts` blocks Draft/Under Review publication (409 `CONTENT_NOT_APPROVED`), unpublished parent/rule, withdrawn audio, cleared rights and duplicate position (422 `PUBLISH_CHECKS_FAILED`). | PASS |
| US-056-AC2 | `PublicationService.publish`; `PublicationController`; `PublishWorkspace` | E2E published an approved version as ADMIN, verified state `PUBLISHED`, `publishedVersionId`, audit row and idempotent retry; `PublishWorkspace.test.tsx` checks pending state and success only after confirmation; Playwright `publication.spec.ts` publishes after a failure retry. | PASS |
| US-056-AC3 | `PublicationService` hash recomputation; immutable frozen versions; new-draft workflow | E2E rejected edits of an Approved version with 409, blocked publishing an unapproved revised draft until resubmitted and reapproved, and rejected an Approved row with a tampered hash (409 `CONTENT_HASH_MISMATCH`) while keeping the prior published version. | PASS |
| US-057-AC1 | `PublicationService.publish`; `CatalogService` lesson detail/curriculum/topic lessons | E2E published as ADMIN and fetched the published lesson through the learner catalog with ETag and `versionId`; unauthorized and wrong-role requests rejected (401/403). | PASS |
| US-057-AC2 | Transactional publish; `PublishWorkspace` pending state | E2E registered a check that throws mid-transaction; publish failed, the old `publishedVersionId` and catalog version stayed live with no publish audit row; retry after removing the failure succeeded. `PublishWorkspace` keeps old state and shows error on failure. | PASS |
| US-057-AC3 | `CatalogService` joins via `publishedVersionId`; ETag changes on new version | E2E published a replacement version; catalog lesson detail and topic lessons returned the new version/title, ETag changed, old ETag revalidated to the new representation, new ETag returned 304. | PASS |
| US-058-AC1 | Catalog API serving published updates without a client build | E2E fetched an updated approved published version from the same running backend and API contract with no client rebuild; ETag invalidation verified. | PASS |
| US-058-AC2 | Deferred to Prompt 14 (learner app consumption of catalog updates) | Recorded deferral; no Android client was changed in this prompt. | DEFERRED -> 14 |
| US-058-AC3 | Catalog queries use only `publishedVersionId` and `state = PUBLISHED` | E2E kept serving the prior published version while a new version was Under Review or Approved-but-not-published; leak test confirmed no draft/version identifiers or text appear in any catalog response. | PASS |
| US-051-AC3 (inherited) | `ContentService.temporarilyHide`; `CatalogService` visibility filters | E2E retired a topic and lesson: removed from curriculum/topic lessons/lesson detail, child lesson hidden with parent, curriculum ETag changed; reactivation required approval after hiding. | PASS |

Validation commands and outcomes:

- `npm run format:check` - PASS.
- `npm run build` - PASS (backend and admin-web production builds).
- `npm run typecheck` - PASS.
- `npm run lint` - PASS.
- `npm test` - PASS (assessment-scope 6, backend 36, admin-web 9).
- `npm run test:e2e --workspace backend` - PASS; 6 files, 37 PostgreSQL/MinIO E2E tests.
- `npm run test:e2e --workspace admin-web` - PASS; 8 Chromium Playwright tests.
- `npx --workspace backend prisma migrate status` - PASS; 6 migrations applied, no pending migrations. No schema change was needed.

Known limitations: D-28 learner sync tombstone emission is delivered with the later offline sync epic; this prompt removes retired items from catalog responses and changes the catalog version/ETag. D-07 offline policy remains pending. The catalog is API-only in this prompt; Android learner consumption of the catalog is Prompt 14. No new environment variables; `.env.example` unchanged. New endpoints use Swagger annotations for dynamically generated OpenAPI; no committed OpenAPI artifact exists. D-19 and content inputs D-05/D-09/D-11 remain pending/AWAITING CONTENT; tests use synthetic non-Qur'anic fixtures only. Prompt 12 gate is **PASS** with US-058-AC2 deferred to Prompt 14.

## Prompt 13 — EP-03 learning curriculum and navigation

D-10 is APPROVED (minSdk 26, API 35/37 device, RTL and 1.3x/2.0x text coverage). D-05 remains PENDING and real curriculum content is AWAITING CONTENT, so this prompt seeded no order and used only synthetic non-Qur'anic fixtures. No backend endpoint, schema migration or OpenAPI contract change was needed; `.env.example` is unchanged.

Implemented:

- `android/feature/curriculum`: Retrofit `CurriculumApi` (DTOs matching the existing catalog contract), `CurriculumRepository` with `EtagCache` (returns cached body only after a 304 revalidation and throws on failure so stale metadata is not shown), `CurriculumViewModel`, and Arabic RTL `CurriculumScreen`, `StageTopicsScreen`, `TopicLessonsScreen` with loading, empty, offline, error and retry states.
- `android/core/model/.../LessonAvailability.kt`: available and unavailable reasons (withdrawn, general, requires connection). No locking was implemented.
- `android/core/designsystem`: shared `StatePanel` with `StateMessages` and test tags, plus `isolateBidi` (FSI/PDI). Profile email uses `isolateBidi`.
- `android/app`: `LearnerRoutes` routes `curriculum`, `curriculum/stage/{stageId}`, `curriculum/topic/{topicId}`, `lesson/{lessonId}`; `QrlNavHost` destination state; `LessonRouteScreen` shell.
- Riwāyah label "رواية حفص عن عاصم" on curriculum, stage/topics, lesson list and lesson route shell, with the note that other riwāyāt are outside V1. Static V1 string per BR-001.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-007-AC1 | `CurriculumScreen`, `CurriculumApi`, `toUiStages`; stages rendered in server order | `CurriculumScreenTest.US_007_AC1_US_009_AC1_US_009_AC2_US_010_AC1_US_010_AC3_US_064_AC1...` passed on API 35 emulator and asserted stage A appears before stage B; `CatalogContractTest.serverOrderIsPreservedEvenWhenTitlesAreNotAlphabetical` passed | PASS |
| US-007-AC2 | `StageTopicsScreen`, `StageTopicsRoute`; topics filtered to selected stage | `CurriculumScreenTest.US_007_AC2_stageTopicsShowOnlyTopicsOfTheSelectedStage` passed; asserts selected stage's topic exists and another stage's topic does not | PASS |
| US-007-AC3 | `UiState.Empty`, curriculum empty copy, `StatePanel` empty tag | `CurriculumScreenTest.US_007_AC3_emptyPublishedCatalogShowsExplanatoryEmptyStateNotAnError` passed; empty message shown, error and retry absent | PASS |
| US-007-AC4 | `UiState.Offline`, `curriculum_offline` copy, repository `IOException` mapping, retry action | `CurriculumViewModelTest` offline test and `CurriculumScreenTest.US_007_AC4_offlineWithoutDownloadsExplainsConnectionRequirementAndRetries` passed | PASS |
| US-008-AC1 | `TopicLessonsScreen`, `LessonRow`; title and availability label | `CurriculumScreenTest.US_008_AC1_US_008_AC2_US_010_AC1_US_064_AC2_lessonListShowsStatusAndUnavailableCannotOpen` passed; title and "متاح" shown | PASS |
| US-008-AC2 | `LessonAvailability.Unavailable` reasons; non-clickable unavailable row; no restricted content shown | `CurriculumScreenTest.US_008_AC2_unavailableLessonShowsReasonWithoutRestrictedContent` and lesson-list test passed; withdrawn and connection reasons shown, unavailable row has no click action and tapping does not open | PASS |
| US-008-AC3 | Lesson route `lesson/{lessonId}` and `LessonRouteScreen` shell exist; full lesson detail belongs to Prompt 14 | `LearnerRoutesTest.US_008_AC3_lessonRouteUsesIdPattern` passed; lesson list callback tested; detail screen not built here | DEFERRED -> 14 |
| US-008-AC4 | `UiState.Error`, `TopicLessonsScreen` error state, retry; ETag cache used only on 304 and no stale fallback | `CurriculumScreenTest.US_008_AC4_lessonLoadFailureShowsRetryAndNoStaleLessons` passed (error, no lesson rows, retry click); `CurriculumRepositoryTest` (4) and `CurriculumViewModelTest` error tests passed | PASS |
| US-009-AC1 | Curriculum order comes only from server positions; no seeded order | `CurriculumViewModelTest`/`CatalogContractTest` and Compose ordering test passed with synthetic foundation-then-Tajweed fixtures; real approved sequence is D-05 content | PASS (engineering order; D-05 content AWAITING CONTENT) |
| US-009-AC2 | Position ordering in `toUiStages`, `toUiLessons`, stage/topic/lesson rendering; never title sort | `CatalogContractTest.serverOrderIsPreservedEvenWhenTitlesAreNotAlphabetical` and `CurriculumScreenTest` top-bound ordering assertion passed | PASS |
| US-009-AC3 | No order seeded by code; unpublished/empty catalog shows empty state, not an invented order | `CurriculumScreenTest.US_007_AC3...` passed; D-05 remains PENDING, so no real curriculum is published | PASS (no unapproved order generated; D-05 content AWAITING CONTENT) |
| US-010-AC1 | `RiwayahLabel` static string "رواية حفص عن عاصم" on curriculum, stage/topics, lesson list and lesson route shell | `CurriculumScreenTest` curriculum and lesson-list tests asserted the label; `LessonRouteScreen` renders the same label | PASS |
| US-010-AC2 | Full V1 learning-screen riwāyah sweep deferred to Prompt 29; current screens only present Hafs label | Prompt deferral table | DEFERRED -> 29 |
| US-010-AC3 | `curriculum_riwayah_note` marks other riwāyāt outside V1 | `CurriculumScreenTest` asserted the note text | PASS |
| US-064-AC1 | RTL base from Prompt 04; curriculum screens tested under `LayoutDirection.Rtl`; Arabic text shaping via Compose | `CurriculumScreenTest` RTL ordering test passed and asserted `LayoutDirection.Rtl` from text layout result | PASS |
| US-064-AC2 | `isolateBidi` wraps numeric counts and profile email; shared helper tested | `BidiTextTest` (2) passed; `CurriculumScreenTest` lesson count equals "عدد الدروس: \u20682\u2069" | PASS |
| US-064-AC3 | 200% font tested on curriculum and lesson list with scroll-to and line-width/ellipsis checks | `CurriculumScreenTest.US_064_AC3_curriculumRemainsLegibleAndUnclippedAtTwiceFontSize` and `...lessonListRemainsLegibleAndUnclippedAtTwiceFontSize` passed on API 35 emulator; visual check of curriculum screen at 2x showed fully visible Arabic | PASS |

Validation commands and outcomes:

- `:app:testDebugUnitTest` — PASS (2 tests); `:feature:curriculum:testDebugUnitTest` — PASS (18 tests: ViewModel 11, repository 4, contract 3); `:core:designsystem:testDebugUnitTest` — PASS (2 tests); `:feature:auth:testDebugUnitTest` — PASS (12 tests); `:feature:profile:testDebugUnitTest` — PASS (3 tests).
- `:app:assembleDebug`, `:app:compileDebugAndroidTestKotlin`, `ktlintCheck`, `detekt` — PASS.
- `:app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class=org.qrl.app.CurriculumScreenTest` — PASS, 9 tests, 0 failures/errors/skips on Android API 35 emulator `qrl-ep03` and on connected `model - 10`. Report: `android/app/build/outputs/androidTest-results/connected/debug/TEST-qrl-ep03(AVD) - 15.xml`.
- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build` — PASS.
- `npm test` — PASS (assessment-scope 6, backend 36, admin-web 9).
- `npm run test:e2e --workspace backend` — PASS (6 files, 37 tests); `npm run test:e2e --workspace admin-web` — PASS (8 Playwright tests).

Known limitations: D-05 is PENDING / AWAITING CONTENT, so real curriculum order and lesson titles are not seeded; all fixtures are synthetic and non-Qur'anic. Device-matrix items outside API 35 emulator (small API 26, API 37 phone, tablet) were not run in this prompt. US-008-AC3 is deferred to Prompt 14 and US-010-AC2 to Prompt 29. No backend or OpenAPI change; no new environment variables. Prompt 13 gate is **PASS**.
