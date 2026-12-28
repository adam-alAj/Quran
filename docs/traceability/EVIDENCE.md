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

## Prompt 06 — EP-01 registration and authentication (in progress)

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
| GitHub Actions remote run | NOT RUN — no remote result claimed. |

Final acceptance decision: **PASS locally for Prompt 06 criteria and allowed deferrals**. Remote GitHub Actions was not executed. No database reset, migration, commit, or push was performed. D-01/D-02 remain approved; D-03/D-04 were not modified. Prompt 06 remains marked IN PROGRESS operationally because the owner requested no automatic closure and remote CI is still unverified.

Offline registration expectations: registration inputs remain usable; no network means no request/account, no success state, no credentials/session, and a clear Arabic connection-required error. There is no automatic retry; retry is an explicit user action after connectivity returns. This follows US-001-AC4 and the existing architecture; no additional UX behavior was introduced.

Prompt 06 remains in progress. Offline coverage passed repository and ViewModel unit tests (4 tests) plus real API 37 emulator instrumentation with all default network transports disconnected. Mailpit had no message for the new unique address before retry; after restoring connectivity and one manual retry, exactly one verification email was present. Its link verified the account, backend login succeeded, and the test revoked the created session. The auth E2E regression suite, dedicated automatic-refresh test, valid/revoked process-death restore, and RTL test also passed locally. `ktlintCheck`, `detekt`, `:app:assembleDebug`, repository `format:check`, CI YAML formatting, and `git diff --check` passed. No database reset or migration was used. The Android CI job now invokes `OfflineRegistrationE2ETest`; no remote workflow run has been performed. Credentials are not included in assertions, messages, or added logging. Remaining Prompt 06 work is outside this task, including its full gate and remote CI execution.
