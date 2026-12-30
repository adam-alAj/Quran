# Implementation Status
Last updated: 2026-12-30

## Completed prompts
| Prompt | Epic | Stories | Gate | Date |
|---|---|---|---|---|
| 04 | Environment Remediation & Validation | Environment, security, CI and Android foundation | PASS — owner-confirmed manual gate; evidence and limits are recorded below | 2026-12-28 |
| 05 | Phase 2: Core Infrastructure | Shared persistence, security, authorization, audit and client foundations | PASS — Prompt 05 acceptance checks completed; evidence below and in the implementation record | 2026-12-28 |
| 06 | EP-01: Registration and Authentication | US-001, US-002, US-003, US-004 | PASS — project-owner-confirmed manual verification of remaining acceptance items and final gate | 2026-12-29 |
| 07 | EP-02: User Profile and Preferences | US-005, US-006 | PASS — all six criteria passed; PostgreSQL E2E 12/12 and Compose instrumentation 3/3 on SM-A217F API 31 | 2026-12-30 |
| 08 | EP-17: Content Management System | US-050 | PASS — protected ADMIN web access, cookie/CSRF session flow, and acceptance tests passed | 2026-12-30 |
| 09 | EP-18: Educational Content Creation and Editing | US-051, US-052 | PASS - all in-scope criteria passed; US-051-AC3 deferred to Prompt 12 and US-052-AC4 deferred to Prompt 10 | 2026-12-30 |
| 10 | EP-19: Content Review and Approval Workflow | US-053, US-054, US-055 | PASS - all criteria passed; inherited US-052-AC4 closed | 2026-12-30 |
| 11 | EP-23: ADMIN and LEARNER Access Controls | US-063 | PASS - all criteria passed; D-17 matrix test generated and role changes effective on next request | 2026-12-30 |
| 12 | EP-20: Content Publication and Updates | US-056, US-057, US-058 | PASS - all in-scope criteria passed, US-051-AC3 closed, US-058-AC2 deferred to Prompt 14 | 2026-12-30 |
| 13 | EP-03: Learning Curriculum and Navigation | US-007, US-008, US-009, US-010, US-064 | PASS - all in-scope criteria passed; US-008-AC3 deferred to Prompt 14 and US-010-AC2 deferred to Prompt 29; D-05 content remains AWAITING CONTENT | 2026-12-30 |
| 03 | Phase 0: Project Understanding | Inventory verified: 65 stories, 205 story ACs; 62 FRs, 24 NFRs, 10 BRs | PASS â€” understanding report, source copies, risks, conflicts, blockers, and architecture fit recorded | 2026-12-25 |

## In progress
No prompt currently in progress. Prompt 13 passed its acceptance gate. D-10 is APPROVED (minSdk 26, API 35/37 device, RTL and 2x text coverage). D-05 remains PENDING and real curriculum content is AWAITING CONTENT: no curriculum order was seeded, and tests use synthetic non-Qur'anic fixtures only. The learner catalog API is published-only and returns ETags with version IDs. US-058-AC2 and US-008-AC3 remain DEFERRED -> Prompt 14 (lesson detail and learner app consumption); US-010-AC2 remains DEFERRED -> Prompt 29. D-17 remains the approved two-role policy. D-19 qualification/evidence and rejection-governance details remain pending as a governance condition. D-09 and D-11 content inputs remain pending and are recorded as AWAITING CONTENT. Next execution step: implementation-prompts/14_EP-04_lesson_content.md; follow its decision gate.

## Prompt 13 implementation and final verification (2026-12-30)

| Check | Result |
|---|---|
| Android curriculum UI | PASS - `feature/curriculum` Retrofit API with `If-None-Match`, ETag cache (304 only), repository/ViewModel, and Arabic RTL screens for curriculum, stage topics and topic lessons with loading, empty, offline, error and retry states. |
| Availability and lesson route | PASS - `LessonAvailability` in `core:model`; available and unavailable/withdrawn/offline reasons shown; unavailable lessons have no open action and no locking; lesson route `lesson/{lessonId}` and `LessonRouteScreen` shell are defined. |
| Riwāyah | PASS - static V1 label "رواية حفص عن عاصم" on curriculum, stage/topics, lesson list and lesson route shell; future riwāyāt note marked outside V1. Backend catalog contract unchanged. |
| RTL, bidi and scaling | PASS - `isolateBidi` (FSI/PDI) for counts and profile email; `BidiTextTest` (2); curriculum Compose tests at RTL and 200% font. |
| Navigation | PASS - `LearnerRoutes` adds `curriculum`, `curriculum/stage/{stageId}`, `curriculum/topic/{topicId}`, `lesson/{lessonId}`; `QrlNavHost` wires destination state; `LearnerRoutesTest` (2). |
| Android unit tests | PASS - curriculum 18 (ViewModel 11, repository 4, contract 3), designsystem 2, app 2, auth 12, profile 3. |
| Android build, lint, detekt | PASS - `:app:assembleDebug`, `:app:compileDebugAndroidTestKotlin`, `ktlintCheck`, `detekt`. |
| Android connected instrumentation | PASS - `CurriculumScreenTest`: 9 tests, 0 failures on Android API 35 emulator `qrl-ep03` (and connected `model - 10`). Covers ordering, stage filtering, empty, offline, retry, lesson availability reasons, error/no-stale, riwāyah label/note, RTL layout, number isolation and 200% font. |
| Root checks | PASS - `format:check`, `lint`, `typecheck`, `build`, `npm test` (scope 6, backend 36, admin 9), backend E2E (6 files, 37 tests), admin-web E2E (8 tests). |
| Contract, schema and environment | PASS - no backend, schema or OpenAPI contract change; `.env.example` unchanged. Android catalog contract tests match the existing backend catalog JSON shape. |
| Deferred criteria | US-008-AC3 DEFERRED -> Prompt 14 (lesson detail); US-010-AC2 DEFERRED -> Prompt 29. US-058-AC2 remains DEFERRED -> Prompt 14. |
| Known limitations | D-05 is PENDING / AWAITING CONTENT: no production curriculum order is seeded; synthetic fixtures only. Device-matrix items beyond the API 35 emulator were not run in this prompt. |
| Prompt 13 gate | PASS - all in-scope criteria passed; US-008-AC3 and US-010-AC2 are the listed deferrals; D-10 is APPROVED. |

## Prompt 10 implementation and final verification (2026-12-30)

| Check | Result |
|---|---|
| Domain and backend | PASS - `ContentWorkflowService` state machine with row-locked transitions, completeness-gated submit, approve with content hash, reject with required comment, review queue and version detail; ADMIN-only workflow endpoints. |
| Database | PASS - additive migration `20261230030000_ep19_review_workflow` adds `review_records` (append-only trigger) and frozen-version payload trigger; applied to the existing database. |
| Admin web | PASS - status badges, submit action, review queue and review screen with highlighted verses, audio, resources and published diff. |
| `npm run format:check` | PASS. |
| `DATABASE_URL=<temporary valid value> npm run build` | PASS - backend and admin-web. |
| `DATABASE_URL=<temporary valid value> npm run typecheck` | PASS. |
| `npm run lint` | PASS. |
| `npm test` | PASS - assessment-scope 6, backend 21, admin-web 2. |
| `npm run test:e2e --workspace backend` | PASS - 4 files, 22 PostgreSQL/MinIO E2E tests. E2E files now run sequentially to avoid shared-database sibling-order races. |
| `npm run test:e2e --workspace admin-web` | PASS - 6 Chromium Playwright tests including review/reject/approve flow. |
| `npm run db:migrate:deploy --workspace backend` | PASS - Prompt 10 migration applied. |
| Governance and scope | D-17 approved; D-19 remains partially approved. Qualification/evidence and rejection-governance details are not invented. Publication remains Prompt 12. |
| Prompt 10 gate | PASS - all US-053/US-054/US-055 criteria and inherited US-052-AC4 passed. |
## Prompt 12 implementation and final verification (2026-12-30)

| Check | Result |
|---|---|
| Publication | PASS - `POST /api/v1/admin/versions/{id}/publish` rechecks Approved state, recomputes the content hash, runs the pluggable check registry, and atomically sets `publishedVersionId` in one row-locked transaction. Failures roll back and leave the prior version live. Repeat publish is idempotent. Reactivation clears `hiddenAt` only after review and approval after hiding. Audit rows are written for publication and reactivation. |
| Publish checks | PASS - `PublishCheckRegistry` with seven default checks: verse integrity, human provenance, rights reference, non-withdrawn audio, valid spans, published parent and referenced rules, unique sibling position. |
| Admin publish queue and UI | PASS - `GET /api/v1/admin/publish-queue`; admin web `PublishWorkspace` shows pending state, confirms success only after the server replies, and maps failure codes including failed checks. |
| Catalog API | PASS - `GET /api/v1/catalog/curriculum`, `/catalog/topics/{id}/lessons`, `/catalog/lessons/{id}`, `/catalog/disclaimer`; published-only joins through `publishedVersionId`; hidden items and children of hidden/unpublished parents excluded; version fields and strong ETags with `If-None-Match` 304. Learner role only per D-17. |
| Access matrix | PASS - `LEARNER_CATALOG_ACCESS` added to `access-policy.ts` and the generated D-17 route test, which now enumerates `/api/v1/catalog` routes as well as `/admin` and `/me`. |
| Device / database migration | PASS - no schema change and no migration required; 6 migrations applied and up to date. |
| `npm run format:check` | PASS. |
| `npm run build` | PASS - backend and admin-web production builds. |
| `npm run typecheck` | PASS. |
| `npm run lint` | PASS. |
| `npm test` | PASS - assessment-scope 6, backend 36, admin-web 9. |
| `npm run test:e2e --workspace backend` | PASS - 6 files, 37 PostgreSQL/MinIO E2E tests. New `publication-catalog.e2e-spec.ts` covers all in-scope criteria, tampered hash, simulated mid-transaction failure and retry, publish checks, catalog leak test, retirement and reactivation, ETags/304, authorization and validation. |
| `npm run test:e2e --workspace admin-web` | PASS - 8 Chromium Playwright tests including the publish failure/retry flow. |
| Deferred criteria | US-058-AC2 DEFERRED -> Prompt 14 (learner app consumes catalog updates). |
| Known limitations | D-28 learner sync tombstone emission belongs to the later offline sync epic; this prompt removes retired items from catalog responses and changes the catalog version/ETag. D-07 remains pending. Catalog is API-only here. No new environment variables; `.env.example` unchanged. |
| Prompt 12 gate | PASS - all in-scope criteria and inherited US-051-AC3 passed; US-058-AC2 is the listed deferral. |

## Prompt 11 implementation and final verification (2026-12-30)

| Check | Result |
|---|---|
| Access policy | PASS - `backend/src/auth/access-policy.ts` holds the only D-17 role list (`ADMIN`, `LEARNER`) and the route-action allowed-role matrix. `AuthorizationService`, `AuthGuard`, `effectivePermissions` and the generated tests use this same definition. |
| Backend | PASS - `GET /api/v1/admin/users` (search and cursor pagination), `GET /api/v1/admin/users/{id}`, `PUT /api/v1/admin/users/{id}/roles`, `DELETE /api/v1/admin/users/{id}/roles/{role}`, `PATCH /api/v1/admin/users/{id}/status`, `GET /api/v1/admin/audit`. Roles remain one per account; removal, demotion and deactivation of the last active ADMIN are blocked with HTTP 409. Grants, revocations and status changes are audited. Denied route actions are audited without tokens, emails or passwords. |
| Admin web | PASS - `AccessWorkspace` lists/searches accounts, grants or revokes only ADMIN or LEARNER, toggles account status, and views/filters the audit log. Navigation links added. |
| `npm run format:check` | PASS. |
| `npm run build` | PASS - backend and admin-web production builds. |
| `npm run typecheck` | PASS. |
| `npm run lint` | PASS. |
| `npm test` | PASS - assessment-scope 6, backend 25 (includes generated access-policy matrix), admin-web 5. |
| `npm run test:e2e --workspace backend` | PASS - 5 files, 29 PostgreSQL/MinIO E2E tests. New matrix test checks every protected `/admin/**` and `/me/**` route for ADMIN and LEARNER, last-active-ADMIN protection, validation, auditing, self-escalation denial and next-request revocation. |
| `npm run test:e2e --workspace admin-web` | PASS - 7 Chromium Playwright tests including users/roles and audit viewer flow. |
| `npm run db:migrate:deploy --workspace backend` | PASS - 6 migrations, no pending migrations. No schema change was needed. |
| OpenAPI and environment | PASS by inspection - new endpoints are documented with Swagger annotations; no committed OpenAPI artifact exists; no new configuration variables so `.env.example` is unchanged. |
| Prompt 11 gate | PASS - all US-063 criteria passed; D-17 is approved. |

## Prompt 09 preflight (2026-12-30)

| Check | Result |
|---|---|
| Decision gate | PASS — D-06, D-12, D-18 and D-28 approved by the project owner on 2026-12-30; D-30 already approved. Exact values are in `implementation-prompts/02_DECISION_REGISTER.md`. |
| Environment gate | PASS - Docker Engine accessible; PostgreSQL, MinIO and Mailpit healthy. See final verification below. |
| `npm.cmd test` baseline | PASS — 6 assessment-scope, 16 backend, and 2 admin unit tests. |
| Existing worktree | Prompt 08 files remain in the shared working tree; preserved without reset or cleanup. |

Additional content inputs D-05 (progressive structure selected preliminarily; source/sequence/segmentation/depth still need approval), D-09 (source selection deferred), and D-11 (licensed recordings selected preliminarily; identities and rights evidence missing) remain PENDING. Prompt 09 can use synthetic data for generic importer tests; production source-specific import and content remain `AWAITING CONTENT` until their owners supply approved inputs.
## Prompt 09 implementation and final verification (2026-12-30)

| Check | Result |
|---|---|
| Docker Engine | PASS - `docker info` reached Docker Engine 29.10.2 (`desktop-linux`) from this Codex environment. No service/container restart was required. |
| Compose services | PASS - PostgreSQL (`qrl-local-postgres-1`), MinIO (`qrl-local-minio-1`) and Mailpit (`qrl-local-mailpit-1`) report healthy. |
| PostgreSQL | PASS - `pg_isready` accepts connections; Prisma reports five migrations and schema up to date. DATABASE_URL is present and targets the local qrl database. |
| MinIO | PASS - readiness and console returned HTTP 200; local endpoint, credentials, bucket and region match Compose. Prompt 09 E2E wrote and removed a synthetic private object and verified its signed URL. Secret values were not printed. |
| Migration safety | PASS - the additive Prompt 09 migration applied on the existing database. All five migrations also applied successfully to a temporary empty database; that temporary database was removed. Existing volumes and application rows were not reset. |
| `npm.cmd run format:check` | PASS - all backend and admin-web checked files formatted. |
| `npm.cmd run typecheck` | PASS - backend and admin-web. |
| `npm.cmd run lint` | PASS - backend and admin-web. |
| `npm.cmd test` | PASS - 6 assessment-scope, 18 backend, and 2 admin unit tests. Shared synthetic highlight vectors are included. |
| `npm.cmd run build` | PASS - backend and admin-web production builds. |
| `npm.cmd run test:e2e --workspace backend` | PASS - 3 files, 17 PostgreSQL/MinIO E2E tests. |
| `npm.cmd run test:e2e --workspace admin-web` | PASS - 5 Chromium Playwright tests, including full lesson creation/edit/order and reload persistence flow. |
| Initial E2E setup failure | Superseded - the first rerun rejected the existing local MAIL_FROM value `no-reply@qrl.local`. `.env.example` and the ignored local `.env` now use a syntactically valid development sender; the successful final run required no process override. |
| Content and governance | D-09 source-specific import, actual curriculum, reciter identity, recording and rights evidence remain AWAITING CONTENT. E2E uses only clearly synthetic fixtures. Prompt 10 owns review submission; Prompt 12 owns learner retirement/tombstone behavior. |
| Prompt 09 gate | PASS - all in-scope criteria are passed; only the two listed criteria are deferred to their specified prompts. |

No prompt currently in progress. Prompt 09 passed its acceptance gate with the two documented deferrals. D-09 and D-11 content inputs remain pending and are recorded as AWAITING CONTENT. Next execution step: implementation-prompts/10_EP-19_review_approval.md; do not start it without its required decision gate.

## Prompt 08 verification results (2026-12-30)

| Check | Result |
|---|---|
| `npm.cmd run build` | PASS — backend and admin web production builds. |
| `npm.cmd run lint` | PASS — backend and admin web. |
| `npm.cmd run typecheck` | PASS — backend and admin web, with temporary local `DATABASE_URL`. |
| `npm.cmd test` | PASS — 6 assessment-scope, 16 backend, 2 admin unit tests. |
| `npm.cmd run test:e2e --workspace backend` | PASS — 2 files, 13 PostgreSQL E2E tests. |
| `npm.cmd run test:e2e --workspace admin-web` | PASS — 4 Chromium Playwright tests. |
| `npm.cmd run format:check` | PASS. |
| Database changes | None; no schema migration needed. |

Detailed Prompt 08 criterion evidence is in `docs/traceability/EVIDENCE.md` and the completed table in `implementation-prompts/08_EP-17_cms_access.md`.
## Prompt 04 work completed
- Added npm workspaces and lockfile; NestJS backend, Prisma schema and initial migration, environment validation, structured request-ID logging, health/readiness routes, OpenAPI setup and API error envelope.
- Added React/Vite Arabic RTL admin shell, shared loading/empty/offline/error states, Vitest render coverage and Playwright RTL smoke test.
- Added the Android app and the modules named by the architecture, Gradle wrapper/version catalog, Hilt, Compose navigation, Arabic resources, RTL support, light/dark design system, debug/staging/release variants and RTL instrumentation test.
- Added local Compose services for PostgreSQL, MinIO and Mailpit; `.env.example`, `.gitignore`, root README, AGENTS guidance, pinned stack notes and CI for backend/web/Android, database migrations, browser smoke tests and secret scanning.
- Selected published Detekt plugin version 1.23.8 after the original 2.0.0-alpha.2 could not resolve from the Gradle plugin portal.

## Verification results (2026-12-27)

| Check | Result |
|---|---|
| Node.js and npm | PASS for this PowerShell process: `.tools/node26/node.exe --version` returned `v26.15.1`; `npm.cmd --version` returned `11.21.3`. The process PATH was prepended and execution policy was bypassed only for the current PowerShell process. |
| Prisma generation and backend/admin build | PASS with a temporary syntactically valid local `DATABASE_URL`; build completed without connecting to PostgreSQL. |
| Backend/admin lint and typecheck | PASS: `npm.cmd run lint` and `npm.cmd run typecheck` exited 0 (typecheck used a temporary valid `DATABASE_URL`). |
| Backend/admin unit tests | PASS: `npm.cmd test` exited 0; 4 tests across 2 files passed. |
| Format check | PASS: `npm.cmd run format:check` exited 0. Prettier also passed on the workflow, Playwright runner/config and Markdown reports. Prettier has no PowerShell parser, so the `.ps1` script was excluded. `git diff --check` exited 0, with only Git line-ending normalization warnings. |
| Playwright admin smoke test | PASS: `npm.cmd run test:e2e --workspace admin-web` exited 0; 1 Chromium RTL test passed. Runner now closes in-process Vite in `finally`; Windows ignores Playwright's SIGTERM graceful shutdown for webServer processes. |
| Dependency audit | PASS with registry access: `npm.cmd run audit` exited 0 and reported 0 vulnerabilities. A sandboxed repeat could not reach `registry.npmjs.org` and exited 1; the successful registry-enabled run is the recorded result. |
| Secret scan | PASS: `scripts/secret-scan.ps1` ran Gitleaks 8.30.0; 5 commits / 2,947,203 bytes scanned, no leaks, exit 0. Report is in ignored `.tools/gitleaks-report.json`. |
| Compose syntax | PASS: `docker compose -f infra/compose.yaml config -q` exited 0. This validates configuration only, not container startup. |
| GitHub Actions configuration | PASS — owner reports manual verification of this Prompt 04 block. No specific remote workflow run result was supplied here; this entry does not claim a successful remote GitHub Actions run. |
| Docker/PostgreSQL and migrations | PASS — owner reports manual verification of this Prompt 04 block. Earlier sandbox evidence recorded Docker pipe denial, PostgreSQL readiness 503, and no migrations; this documentation update did not rerun or independently verify these checks. |
| Android debug build | PASS: `.\gradlew.bat :app:assembleDebug` completed with `BUILD SUCCESSFUL` on 2026-12-27. APK: `android/app/build/outputs/apk/debug/app-debug.apk` (12,218,897 bytes; last modified 2026-12-27 22:26:37). |
| Android unit tests | PASS: `.\gradlew.bat testDebugUnitTest` completed with `BUILD SUCCESSFUL` on 2026-12-27. |
| Android instrumentation | PASS — owner reports manual verification of this Prompt 04 block. The repository contains an RTL Compose instrumentation test and an API 37 emulator CI step; no separate execution output was supplied in this update. |
| DOCX comparison | Read-only XML comparison found 38 differing SRS paragraph positions among 1,693 paragraphs. Report: `docs/decisions/PROMPT_04_SRS_DOCX_COMPARISON.md`. No DOCX was modified. |

## Current environment diagnosis

The project owner has since manually verified all Prompt 04 blocks. The environment observations below record earlier sandbox diagnostics and are retained as history; they are not current blocker statuses.

- Docker Desktop is running, but `com.docker.service` is stopped (Manual start) and this sandbox token lacks permission to open the service or access `\\.\pipe\docker_engine`. No ACL or service changes were made.
- The supplied successful Android API 37 build confirms the required SDK platform was available for that run. The project owner reports manual verification of the instrumentation block; no separate emulator execution output was supplied in this update.
- Gradle 9.6.0 is available in `android/.gradle/wrapper/dists`; Android plugin artifacts still need network access.
- Playwright's successful assertion previously hung because Windows ignores SIGTERM configured via `webServer.gracefulShutdown`. The new runner owns Vite in-process and closed cleanly in the latest run.
- Secret scanning is reproducible with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\secret-scan.ps1`; Gitleaks archive SHA-256 and version are pinned in the script.
- `.brud/history/cleanup.json` remains a pre-existing user change: only `lastCleanup` changed from `2026-12-25T18:57:21.879Z` to `2026-12-26T23:02:58.052Z`. It was not edited.
## Pending decisions and risks
- D-23 infrastructure subdecision: compare and select hosting, PostgreSQL and media providers; no provider is approved. Production email and region remain pending. AWS is excluded. Need D-24 service/recovery targets, D-25 geography/privacy/retention review, owner budget ceiling and workload inputs.
- D-27 reservations: qualified review of Qur'anic font, Tajweed color conventions and any visual treatment affecting accurate Qur'anic text presentation; related D-09/D-29 inputs remain pending.
- D-10's approved compatibility strategy still needs exact device models chosen using owner-supplied audience/device availability evidence.
- D-05, D-09 and D-11 require early curriculum, source and reciter/rights input from qualified owners/reviewers.
- D-17 is approved: exactly `ADMIN` and `LEARNER`, with server-side admin enforcement, ownership checks, published-only learner content, audit, and last-active-ADMIN protection. D-19 is partially approved: one role per account; qualification/evidence and rejection workflow remain pending. The owner preliminarily proposes verifying prospective ADMIN qualifications before grant, but the procedure/evidence are not documented. D-07/D-28 control offline and retirement semantics.
- The intended audience is preliminarily adults; D-25 legal/privacy review and launch-country decisions remain pending. No reviewer name, launch geography, billing account or budget ceiling is supplied; none is inferred here.
- US-066 dependency defect resolved on 2026-12-26 in both tracked copies of the source backlog and in EP-17/EP-22 prompt dependency text; no new story or requirement was added. See `US_066_DEFECT_RESOLUTION.md`.
- U-003 assessment dependency cycle resolved on 2026-12-26: removed the unsupported US-034 â†’ US-038 prerequisite and retained US-034 â†’ US-036 â†’ US-038. Assessment scope still requires the owner decision under OI-01/OQ-015. See `U_003_DEPENDENCY_INVESTIGATION.md`.
- SRS Â§13's 30-day schedule is a proposal; OI-20 flags it as unvalidated. No schedule commitment is made.

## Prompt 04 completion note

Prompt 04 is **PASS** based on the project owner's manual verification of all Prompt 04 blocks. This documentation update ran no validation commands. Keep D-19 qualification/evidence/rejection and self-review wording pending, and do not synchronize the SRS until authorized wording is available. No specific remote GitHub Actions run result is claimed here.

The read-only DOCX report `docs/decisions/PROMPT_04_SRS_DOCX_COMPARISON.md` lists source/target, all 38 exact paragraph positions and wording, recommendations, and human authorization requirements. D-17 authorizes the two application roles; it does not settle the qualification and review workflow wording. No DOCX was changed.

## Prompt 05 status — PASS

Prompt 05 acceptance checks passed on 2026-12-28. The project owner confirmed Android Prompt 05 verification and a fresh-database migration test manually. Codex independently created and removed isolated scratch databases, applied all three migrations from empty, and ran the backend PostgreSQL E2E suite. The one-role-per-account part of D-19 is approved and enforced; reviewer qualification and rejection governance remain pending for Prompt 10.

Current Prompt 05 evidence:

| Check | Result |
|---|---|
| Backend/admin build, lint, typecheck and unit tests | PASS: root build, lint and typecheck exited 0; 17 tests passed (6 scope, 9 backend, 2 admin). |
| Empty-database migrations | PASS: all three migrations applied to an isolated new PostgreSQL database, including `20261228010000_single_role_per_user`; database was removed after the check. Owner also reports a fresh-database migration pass. |
| Existing local database migration | PASS: existing role rows were checked (zero accounts had multiple roles); `npm run db:migrate:deploy --workspace backend` applied the new unique-role migration successfully. |
| Backend PostgreSQL E2E | PASS: 9 tests across 2 files on an isolated migrated database. Covers health/DB CRUD, S3 SDK round trip and signed URL, SMTP adapter send, audit update/delete rejection, database rate limiting, refresh rotation/reuse, and an ADMIN-only test route (ADMIN 200, LEARNER 403). |
| Role commands | PASS on an isolated database: bootstrap created the first ADMIN; role CLI assigned and removed LEARNER; a second role and removal of the last active ADMIN were rejected. |
| Android Prompt 05 verification | PASS — owner-reported manual verification; no command transcript supplied. This is not inferred from Prompt 04 evidence. |
| Format and whitespace | PASS: Prettier check and `git diff --check` exited 0. `backend/test/health.e2e-spec.ts` received formatting-only normalization. |
| Secret scan | PASS: Gitleaks 8.30.0 scanned 7 commits / about 3.10 MB; no leaks found. |
| Dependency audit | BLOCKED: `npm audit` could not reach `registry.npmjs.org`; exited 1. |
| Backup/restore execution | NOT RUN: scripts exist and parse, but `pg_dump`/`pg_restore` are unavailable in this environment. This execution was not part of the Prompt 05 acceptance test list. |
| CI workflow after infrastructure/SDK fixes | PASS — local YAML syntax/format only; remote GitHub Actions NOT RUN. |

Prompt 06 started after Prompt 05 and Prompt 28 Part A. Detailed Prompt 05 evidence is in `docs/decisions/PROMPT_05_CORE_INFRASTRUCTURE_IMPLEMENTATION.md`.

## Prompt 28 Part A (US-039) status — PASS, separate engineering gate

Created pending D-00 decision record `docs/decisions/ADR-000-assessment-scope.md`. The supplied SRS records both the Project Brief requirement and Q27 option D conflict. The original project brief and `answers.docx` are not separately present in `docs/source`; this provenance gap is recorded in the ADR. No owner decision, signer, or date was invented, and D-00 remains PENDING.

Added `scripts/check-assessment-scope.mjs`, tests, npm commands, and a check step to the existing backend/web CI job. With D-00 pending, the default/off flag passes and an enabled flag fails closed. `npm.cmd run test:assessment-scope` passed 6 tests. `npm.cmd run check:assessment-scope` passed with the default disabled flag; the enabled + pending invocation exited 1 as expected. Root `npm.cmd test` passed the scope tests (6), backend tests (9), and admin tests (2). Root build, lint, and typecheck passed with a temporary syntactically valid `DATABASE_URL`. No remote GitHub Actions run was performed or claimed.

Traceability is recorded in `docs/traceability/EVIDENCE.md`: US-039-AC1 is AWAITING DECISION, US-039-AC2 is PASS, and US-039-AC3's procedure is documented but has not been triggered by a decision change. US-038 is left to Part B. Prompt 05 and Prompt 06 have passed; Part B of Prompt 28 remains conditional on D-00 approval.

## Prompt 06 status — PASS (2026-12-29)

Implemented registration with normalized unique email, Argon2id password validation, email verification, sign-in, rotating refresh sessions with reuse detection, logout, password recovery, single-use recovery tokens, session revocation on password reset, Android encrypted token storage, auth UI, refresh-and-retry, and signed-out routing. Android session-end listeners clear Room data. Local verification and recovery email pages are Arabic and RTL. D-01/D-02 are approved and recorded in the decision register.

| Check | Result |
|---|---|
| Root build | PASS with temporary valid local `DATABASE_URL`; backend and admin web built. |
| Root typecheck and lint | PASS. |
| Root unit tests | PASS: 6 scope, 10 backend, 2 admin tests. |
| Backend PostgreSQL e2e | PASS: 10 tests across 2 files, including registration, verification expiry/reuse, login enumeration parity, refresh rotation/reuse, recovery request parity, invalidated/expired/reused recovery links, password reset, and logout revocation. |
| Existing local database migration | PASS: `20261228020000_authentication` applied to the existing `qrl` database. A fresh database was not created for this prompt. |
| Format and whitespace | PASS: Prettier check and `git diff --check` exited 0. |
| Android clean | PASS: `.\gradlew.bat clean` completed successfully with Gradle 9.6.0 and `GRADLE_USER_HOME=C:\Users\HP\.gradle`. |
| Android debug assemble | PASS: `:app:assembleDebug` completed successfully after the Kotlin fixes recorded in the diagnosis. |
| Android auth unit tests | PASS: `:feature:auth:testDebugUnitTest --rerun-tasks` ran 11 tests; 7 password-policy and 4 offline repository/ViewModel tests, all passed. `:app:testDebugUnitTest` remains `NO-SOURCE`. |
| Android ktlint | PASS: `ktlintCheck` completed successfully. |
| Android detekt | PASS: `detekt` completed successfully. |
| Android instrumentation source compilation | PASS: `:app:compileDebugAndroidTestKotlin` completed successfully; compiler reported an existing deprecated Compose test API warning. |
| Emulator startup | PASS locally: API 37 `qrl-api37` booted as `emulator-5554`; `adb devices -l` showed it as `device`; `sys.boot_completed=1`. `emulator -accel-check` reported `WHPX(10.0.26300) is installed and usable`. |
| Android connected instrumentation | PASS locally on API 37: real-backend auth/recovery journey, Authenticator refresh, valid/revoked process-death restore, and RTL smoke tests. |
| Android runtime auth journey | PASS: real Mailpit recovery link opened Chrome; mismatch was rejected; password reset and login with the new password succeeded. |
| Offline registration unit coverage | PASS: `AuthRepositoryOfflineRegistrationTest` and `AuthViewModelOfflineRegistrationTest`, 4 tests total; offline short-circuits API/session creation, emits OFFLINE, ends loading, preserves the form, and explicit retry after connectivity returns results in exactly one API call. |
| Offline registration instrumentation | PASS: `OfflineRegistrationE2ETest.US_001_AC4_realOfflineRegistrationDoesNotCreateAccountAndManualRetrySucceeds`, 1/1 API 37. `dumpsys connectivity` showed `Active default network: none`; pre-retry Mailpit count 0, token/session state empty, Arabic offline message visible; after restoring radios and one manual retry, one Mailpit verification message arrived, link verified, backend login succeeded, and test session was revoked. |
| GitHub Actions fixture and test orchestration | PASS by inspection: PostgreSQL, backend, and Mailpit are provisioned; recovery token query parameters are redacted from failure logcat. |
| Offline test CI orchestration | PASS by inspection: Android workflow invokes offline instrumentation in the same real PostgreSQL/backend/Mailpit setup. |
| Android workflow execution and final acceptance gate | PASS — manually verified per project-owner confirmation (2026-12-29); no run ID or separate execution artifact supplied. |

### Owner-confirmed final acceptance items (2026-12-29)

The project owner explicitly confirmed that all previously outstanding Prompt 06 items were manually verified and that the complete acceptance gate passed. This is user-confirmed manual verification; no CI run identifiers, reports, screenshots, logs, or timestamps are inferred.

| Item | User-confirmed result |
|---|---|
| Session restoration after application closure or process death | PASS — manually verified by the project owner; local automated valid/revoked process-death evidence remains recorded above. |
| Automatic token refresh after API HTTP 401 | PASS — manually verified by the project owner; local AuthenticatorRefreshTest evidence remains recorded above. |
| CI environment preparation with backend, PostgreSQL, and Mailpit | PASS — manually verified by the project owner; workflow fixture inspection remains recorded above. |
| Android workflow execution and final acceptance gate | PASS — manually verified by the project owner; no run ID or separate execution artifact was supplied. |

Acceptance evidence is in `docs/traceability/EVIDENCE.md`, with historical Gradle diagnosis in `docs/decisions/ANDROID_GRADLE_RESOLUTION_DIAGNOSIS.md`. US-001-AC4 offline registration coverage is COMPLETE. D-01 through D-04 are approved. US-002-AC4 remains deferred to Prompt 22; US-003-AC3 remains deferred to Prompt 17. Prompt 06 final gate is PASS based on the owner-confirmed manual verification recorded above.

## Next execution step

Prompt: implementation-prompts/14_EP-04_lesson_content.md. Prompt 13 passed with US-008-AC3 (lesson detail) and US-010-AC2 deferred to later prompts; US-058-AC2 also closes in Prompt 14. D-05 remains PENDING / AWAITING CONTENT and D-00 remains pending, so assessment-dependent Part B is not authorized.

## Prompt 07 implementation checkpoint (2026-12-29)

- Added authenticated learner-owned `GET/PATCH /api/v1/me/profile` and `GET/PATCH /api/v1/me/preferences`, a server-side preference registry (empty in production for D-04), validation that rejects unknown/invalid preference values, and persistence through the existing `user_profiles` table. No schema or migration changes.
- Added Arabic RTL Android profile and settings screens, read-only email, optional editable display name, registry-driven settings/empty state, app navigation entry, repository/API bindings, and ViewModel.
- Added backend unit and PostgreSQL E2E coverage plus Android ViewModel and Compose test sources. The Compose test compiles but could not execute because `adb` reported no connected devices; Android SDK environment points to `C:\platform-tools` and no emulator executable/AVD was found at the standard local locations.
- Verification: backend lint PASS; build/typecheck PASS with a temporary local `DATABASE_URL`; backend unit tests PASS (8 files, 16 tests); root build/typecheck/tests PASS (6 assessment-scope, 16 backend, 2 admin tests); Android profile unit tests, Android test compilation, app assemble, ktlint, and detekt PASS. Format check passed after Prettier formatting; `git diff --check` PASS with line-ending warnings only.
- Historical PostgreSQL E2E: the earlier run failed with PostgreSQL readiness HTTP 503 and Prisma connection errors while Docker Engine was unavailable. This result is superseded by the successful rerun recorded below; no database migration was applied.
- Historical Compose UI execution: no connected Android device. The initial Gradle task with `--tests` was invalid; the supported connected task built test APKs but failed at device discovery. A filtered `ProfileScreenTest` task was also attempted after Docker verification and failed only at device discovery; no AVD or device is present.
- OpenAPI is generated from controller annotations and Swagger bearer auth; no committed OpenAPI artifact exists in the repository. `.env.example` needs no changes because no new configuration was introduced.

## Prompt 07 follow-up verification (2026-12-29; superseded by final acceptance on 2026-12-30)

- Docker Engine 29.10.2 (`desktop-linux`) is reachable. Existing PostgreSQL, Mailpit and MinIO containers were started without recreation or volume changes; all reported healthy. PostgreSQL accepted connections (`pg_isready`) and read-only SQL confirmed `qrl|qrl`. Mailpit and MinIO readiness each returned HTTP 200.
- `npm.cmd run test:e2e --workspace backend` with the local `DATABASE_URL` passed: 2 files, 12 tests. Backend readiness returned HTTP 200. The first run exposed missing production `ValidationPipe` setup in the test Nest app; the test app now matches `main.ts`, and the registration fixture uses an uppercase-valid email without whitespace.
- Android device inspection: `adb devices -l` returned no devices; emulator `-list-avds` returned no AVDs. The filtered `:app:connectedDebugAndroidTest` for `org.qrl.app.ProfileScreenTest` compiled its APK and then failed with `No connected devices!`.
- Criteria at this 2026-12-29 checkpoint: US-005-AC3, US-006-AC2 and US-006-AC3 PASSED; US-005-AC1, US-005-AC2 and US-006-AC1 were BLOCKED pending UI execution. This checkpoint was superseded by the 2026-12-30 final acceptance below.

## Prompt 07 final acceptance (2026-12-30)

- Device: `adb devices -l` showed `RF8N92WGFRY device`, model SM-A217F, Android API 31, physical size 720×1600, density 280. `emulator -list-avds` returned no configured AVDs; the online physical device was used.
- Filtered command: `$env:GRADLE_USER_HOME='C:\Users\HP\.gradle'; $env:ANDROID_USER_HOME='C:\Users\HP\.android'; .\gradlew.bat :app:connectedDebugAndroidTest '-Pandroid.testInstrumentationRunnerArguments.class=org.qrl.app.ProfileScreenTest' --console=plain` — **PASS**, 3 tests, 0 failures, 0 errors, 0 skipped. Report: `android/app/build/outputs/androidTest-results/connected/debug/TEST-SM-A217F - 12.xml`.
- Relevant regression checks: `:feature:profile:testDebugUnitTest ktlintCheck detekt` — **PASS**. The instrumentation task also compiled/package-built the app and test APK.
- Initial runs identified and fixed test-only Compose content setup plus a profile empty-name test tag/visibility assertion. These changes are limited to `ProfileScreenTest.kt` and the directly relevant `ProfileScreen.kt` test tag.
- US-005-AC1, US-005-AC2 and US-006-AC1 now pass alongside the previously passed US-005-AC3, US-006-AC2 and US-006-AC3. PostgreSQL E2E remains PASS at 12/12. Prompt 07 gate is **PASS**.
