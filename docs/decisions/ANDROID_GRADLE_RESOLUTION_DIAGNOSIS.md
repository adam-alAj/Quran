# Prompt 06 Android Gradle Resolution Diagnosis

Date: 2026-12-28

## Root cause

The Android project requests `com.android.legacy-kapt` through the `android-legacy-kapt` version-catalog alias. The alias is declared in `android/gradle/libs.versions.toml` with version `9.4.1`, the same version as AGP, and is applied by the root build and modules that use KAPT. The configured plugin repositories in `android/settings.gradle.kts` are `google()`, `mavenCentral()`, and `gradlePluginPortal()`. No repository override or resolution strategy conflict was found.

The original resolution attempt did not establish that the artifact was absent. Gradle's `--info --stacktrace` output showed `java.net.SocketException: Permission denied: getsockopt` for connections to `dl.google.com:443` and `repo.maven.apache.org:443`, followed by plugin lookup failure. A retry with `--refresh-dependencies` also failed resolving `com.android.application:9.4.1`, which rules out a failure unique to the legacy KAPT plugin. The workspace-local `android/.gradle` cache did not contain the legacy KAPT plugin cache, while the existing user-level `C:\Users\HP\.gradle` cache did contain the legacy KAPT marker and AGP 9.4.1 artifacts. Running Gradle with `GRADLE_USER_HOME=C:\Users\HP\.gradle` configured the project successfully and resolved the plugin.

Conclusion: repository declarations, plugin ID, and plugin/AGP version alignment are valid. The observed failure was caused by restricted socket access combined with an unpopulated workspace-local Gradle cache. It was not evidence of a nonexistent or incompatible artifact. No AGP, Gradle, repository, KAPT, or KSP configuration change was needed. AGP 9.4's Gradle 9.6 requirement matches the checked-in wrapper version. KAPT remains applied and ran during the successful build.

## Android validation results

Commands ran from `android` with Gradle 9.6.0 and `GRADLE_USER_HOME=C:\Users\HP\.gradle`.

| Requested check | Result |
|---|---|
| `./gradlew clean` | PASS — 16 clean tasks completed. |
| `./gradlew :app:assembleDebug` | PASS — debug APK assembled; KAPT and Kotlin compilation completed. |
| `./gradlew :app:testDebugUnitTest` | TASK SUCCESSFUL, `NO-SOURCE` — no app unit-test sources were present, so no unit tests executed. |
| `./gradlew ktlintCheck` | PASS. |
| `./gradlew detekt` | PASS. |
| `./gradlew :app:compileDebugAndroidTestKotlin` | PASS — test Kotlin compiled; the current Compose test rule API emitted a deprecation warning. |
| `./gradlew :app:connectedDebugAndroidTest` | BLOCKED — Gradle reported `No connected devices!`. `adb devices -l` independently failed with `Cannot mkdir '\.android': Permission denied`, so no supported emulator was available to this run. |

During this validation, a clean compile exposed Kotlin issues in `AuthRepository.kt` and `AuthScreen.kt`. They were fixed; the final debug build and test-source compilation then passed. `AuthFailure` now retains its original HTTP or I/O exception as its cause. The auth screen now invokes the composable message renderer through a lambda compatible with the installed Kotlin compiler.

## Authentication acceptance review

This review is based on the implementation and available backend tests. Android runtime behavior is not marked verified without a connected device.

| Requirement | Review result |
|---|---|
| D-01 mandatory email verification | Server login and session creation reject unverified learner accounts. Registration and verification were exercised in PostgreSQL E2E. Bootstrap admin is intentionally handled separately from learner registration. Android screens compile, but the complete Android flow has not run on a device. |
| D-02 password policy | Server DTO and `AuthService.assertPassword` enforce the approved length and character-class policy; backend E2E rejects weak passwords. Password hashes use Argon2id. |
| Verification and recovery token storage | Database stores peppered HMAC-SHA256 token hashes, not raw link tokens. |
| Reset link expiry and single use | Recovery tokens expire after 30 minutes; confirm locks and checks the record, marks it used, and invalidates sibling tokens. E2E covers expiry, replacement, and reuse. |
| Previous recovery link invalidation | A new eligible recovery request invalidates earlier outstanding links; E2E rejects the older link. |
| Unknown-email response | Recovery requests use a generic response for known and unknown addresses; E2E compares responses. Registration duplicate response is also generic. |
| Rate limiting | A database-backed global rate-limit guard applies to public authentication endpoints; its unit coverage exists. |
| Android session storage | Android uses an encrypted token store backed by Android Keystore AES-GCM, and backup is disabled. Source compiled; device behavior was not runtime tested here. |
| Refresh rotation and logout | Backend refresh rotation/reuse detection and logout revocation pass PostgreSQL E2E. Android OkHttp authentication refreshes and persists rotated tokens; failed auth clears local tokens and transitions to signed out. Android runtime behavior remains unverified. |
| Production link transport | Production configuration validation requires the public authentication link base URL to use HTTPS; configuration tests cover rejection of non-HTTPS production URLs. |
| Android screens use the backend | The Android Retrofit API and repository call the configured backend endpoints. Static build verifies wiring compiles; connected Android-to-backend flows remain untested. |

## Files changed for this validation

- `android/feature/auth/src/main/java/org/qrl/auth/AuthRepository.kt` — preserve mapped exception causes and use the installed Flow retry signature.
- `android/feature/auth/src/main/java/org/qrl/auth/AuthScreen.kt` — fix composable callback invocation exposed by clean compilation.
- `android/feature/auth/src/main/java/org/qrl/auth/SessionManager.kt` — add the missing coroutine `launch` import needed by the session collector.
- `android/feature/auth/src/main/java/org/qrl/auth/AuthViewModel.kt` — name validation bounds to satisfy Detekt.
- `android/core/network/src/main/java/org/qrl/network/NetworkCore.kt` — refactor refresh handling, serialize refresh attempts, and remove the compiler warning.
- `docs/traceability/EVIDENCE.md` and `IMPLEMENTATION_STATUS.md` — replace the stale plugin-blocked result with observed task outcomes and remaining runtime gap.

Historical diagnosis finding (2026-12-27): Prompt 06 remained IN PROGRESS until a supported connected emulator/device ran instrumentation and Android authentication runtime flows were verified. The 2026-12-29 owner-confirmed PASS below supersedes this status. No database reset, destructive database operation, commit, or push was performed.

## Initial runtime verification update (2026-12-28; superseded by Prompt 07 below)

The earlier no-device result was superseded by a local API 37 emulator run. The AVD `qrl-api37` booted as `emulator-5554`; `adb devices -l` reported it in state `device`, `sys.boot_completed` was `1`, and `emulator -accel-check` reported `WHPX(10.0.26300) is installed and usable`. ADB reverse forwarded ports 3000 and 8025 to the running backend and Mailpit. The instrumented test process reached `/health/live` and the app connectivity monitor reported online.

`./gradlew :app:connectedDebugAndroidTest -Pqrl.apiBaseUrl=http://127.0.0.1:3000/api/v1/` executed two tests: 1 passed, 1 failed, 0 errors, 0 skipped. `RtlSmokeTest.homeIsVisibleAndUsesRtl` passed (2.971 seconds). `AuthBackendE2ETest.registrationVerificationLoginRecoveryRefreshAndLogoutUseRealBackend` failed at registration (9.073 seconds) with the Android password-policy message. A direct JVM assertion confirmed the Android regex accepts `Quran123!`; an independent direct backend registration probe using the same sample returned HTTP 202. The Android UI registration request itself is still failing. Verification, sign-in, invalid credentials, recovery, refresh, session persistence, and logout were not reached. The actual XML is under `android/app/build/outputs/androidTest-results/connected/debug/TEST-qrl-api37(AVD) - 17.xml`.

The checked-in `.github/workflows/ci.yml` Android job dynamically checks `/dev/kvm`: it uses `-accel on` when KVM is accessible and otherwise sets `ANDROID_I_WANT_MY_TCG=yes` with `-accel off`. It waits for a visible ADB device and completed boot before instrumentation. This workflow currently does not start a backend/PostgreSQL/Mailpit fixture or pass `qrl.apiBaseUrl`, so it cannot yet run this real-backend authentication journey as written. No hosted workflow was run; hosted KVM availability is unobserved. Local Windows acceleration was WHPX, not KVM.

Historical diagnosis finding (2026-12-27): D-01 server enforcement and backend tests were passing; Android enforcement and runtime journeys were then unverified because the test stopped at registration. The later local tests and 2026-12-29 owner-confirmed Prompt 06 PASS supersede this status. D-02 server policy remained enforced.

Files added/changed for runtime validation include `android/app/src/androidTest/java/org/qrl/app/AuthBackendE2ETest.kt`, debug-only `AuthRuntimeEntryPoint.kt` and localhost network-security configuration, test tags in auth UI, and the debug-only loopback allowance. The workflow itself was inspected but not changed. No database reset, destructive operation, commit, or push was performed.

## Prompt 07 — password-validation diagnosis and final runtime result (2026-12-28)

### Root cause

The Android registration validator was not rejecting `Quran123!`. The failed XML stack points to the test's second `submit()` at the invalid-credentials assertion, after registration had already passed. Successful registration clears the password and confirmation while leaving the form in `REGISTER` mode. Submitting again therefore correctly displayed the password-policy message. The live ViewModel values before the first submit matched the intended password and confirmation (boolean assertions only), and backend request logs showed the Android registration POST returned HTTP 202.

The test also had two downstream fixture mistakes: it queried Mailpit's `/api/v1/messages?query=...` instead of `/api/v1/search?query=...` and inspected the raw MIME representation instead of the parsed `/api/v1/message/{ID}` `Text` field; after recovery it re-entered the email already held by the form, concatenating it. These are corrected in the instrumented scenario. The server-side password policy was not changed.

### Changes

- Added `RegistrationPasswordPolicy` as the single Android-side policy implementation used by `AuthViewModel`, preserving the 8–128 character bound, ASCII uppercase/lowercase/digit requirements, and a non-ASCII-alphanumeric special-character requirement.
- Added 7 JVM unit tests for the approved valid sample, too-short input, each missing character class, and confirmation mismatch.
- Corrected the real-backend UI scenario to switch to login before testing unverified credentials, retrieve links through Mailpit's search/parsed message API, and reuse the email field after recovery without appending it twice.
- Added secret-safe live ViewModel state assertions before registration submit; assertions only report booleans and do not print password values.

### Final commands and results

- `:feature:auth:testDebugUnitTest` — PASS, 7 tests, 0 failures.
- `ktlintCheck` — PASS.
- `detekt` — PASS.
- `:app:assembleDebug` — PASS.
- `:app:compileDebugAndroidTestKotlin` — PASS (existing Compose test-rule deprecation warning remains).
- `:app:connectedDebugAndroidTest -Pqrl.apiBaseUrl=http://127.0.0.1:3000/api/v1/` — PASS, 2 tests, 0 failures/errors/skips on API 37 `emulator-5554` (WHPX usable). RTL smoke passed in 1.850 seconds; real-backend auth journey passed in 14.649 seconds. The actual result XML is `android/app/build/outputs/androidTest-results/connected/debug/TEST-qrl-api37(AVD) - 17.xml`.

The real-backend test executed Android UI registration; unverified sign-in rejection; Mailpit email verification; wrong-password rejection; successful sign-in; app `AuthRepository.refresh()` and refresh-token rotation; rejection of the prior refresh token; sign-out and backend revocation; recovery request and real link retrieval; recovery confirmation through the real backend; sign-in using the recovered password; in-process session token/state checks; and a second sign-out with server-side revocation.

Historical diagnosis finding (2026-12-27): process-death session restoration, automatic HTTP 401 refresh, and a hosted workflow with backend/PostgreSQL/Mailpit were not yet verified. Later local test evidence plus the project owner's 2026-12-29 confirmation supersede that status; see the section below. Recovery confirmation and email verification token use in that earlier test were direct real-backend API calls, not Android deep-link/recovery UI screens. No destructive database command, commit, or push was performed.

## Superseding Prompt 06 status (2026-12-29)

The historical runtime findings above describe evidence available on 2026-12-28. On 2026-12-29 the project owner explicitly confirmed manual verification of the remaining Prompt 06 items: process-death/session restoration, automatic refresh after HTTP 401, CI environment preparation with backend/PostgreSQL/Mailpit, and Android workflow execution plus the final acceptance gate. Prompt 06 is now recorded as **PASS** in `IMPLEMENTATION_STATUS.md` and `docs/traceability/EVIDENCE.md`. This update records the owner's confirmation only; it does not invent CI run metadata or replace the earlier local test evidence.