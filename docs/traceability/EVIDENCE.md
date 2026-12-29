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
