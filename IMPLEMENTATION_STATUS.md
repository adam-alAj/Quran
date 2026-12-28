# Implementation Status
Last updated: 2026-12-28

## Completed prompts
| Prompt | Epic | Stories | Gate | Date |
|---|---|---|---|---|
| 04 | Environment Remediation & Validation | Environment, security, CI and Android foundation | PASS — owner-confirmed manual gate; evidence and limits are recorded below | 2026-12-28 |
| 05 | Phase 2: Core Infrastructure | Shared persistence, security, authorization, audit and client foundations | PASS — Prompt 05 acceptance checks completed; evidence below and in the implementation record | 2026-12-28 |
| 03 | Phase 0: Project Understanding | Inventory verified: 65 stories, 205 story ACs; 62 FRs, 24 NFRs, 10 BRs | PASS â€” understanding report, source copies, risks, conflicts, blockers, and architecture fit recorded | 2026-12-25 |

## In progress
No prompt is currently in progress. Prompt 04 passed on the owner's manual confirmation, Prompt 05 passed after the validations recorded below, and Prompt 28 Part A passed as a separate engineering gate. Prompt 06 has not started. D-10 is approved. D-27 is approved with qualified-review reservations. D-23's software stack is approved with amendments; production infrastructure provider selection, production email provider, and region remain pending. Local services and provider-neutral project skeletons are development-only. D-17 was explicitly approved by the project owner on 2026-12-26 for exactly `ADMIN` and `LEARNER`.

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
- D-17 is approved: exactly `ADMIN` and `LEARNER`, with server-side admin enforcement, ownership checks, published-only learner content, audit, and last-active-ADMIN protection. D-19 remains pending for qualification/evidence, rejection workflow, and whether one account may hold both roles. Authorization implementation belongs to the next phase. D-07/D-28 control offline deletion and retirement semantics.
- No owner, reviewer, legal contact, audience size, launch geography, billing account or budget ceiling is supplied; none is inferred here.
- US-066 dependency defect resolved on 2026-12-26 in both tracked copies of the source backlog and in EP-17/EP-22 prompt dependency text; no new story or requirement was added. See `US_066_DEFECT_RESOLUTION.md`.
- U-003 assessment dependency cycle resolved on 2026-12-26: removed the unsupported US-034 â†’ US-038 prerequisite and retained US-034 â†’ US-036 â†’ US-038. Assessment scope still requires the owner decision under OI-01/OQ-015. See `U_003_DEPENDENCY_INVESTIGATION.md`.
- SRS Â§13's 30-day schedule is a proposal; OI-20 flags it as unvalidated. No schedule commitment is made.

## Next step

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
| Remote GitHub Actions | NOT RUN: CI YAML passed local Prettier parsing/format validation; no remote workflow result is claimed. |

No Prompt 06 or subsequent prompt has started. Detailed evidence is in `docs/decisions/PROMPT_05_CORE_INFRASTRUCTURE_IMPLEMENTATION.md`.

## Prompt 28 Part A (US-039) status — PASS, separate engineering gate

Created pending D-00 decision record `docs/decisions/ADR-000-assessment-scope.md`. The supplied SRS records both the Project Brief requirement and Q27 option D conflict. The original project brief and `answers.docx` are not separately present in `docs/source`; this provenance gap is recorded in the ADR. No owner decision, signer, or date was invented, and D-00 remains PENDING.

Added `scripts/check-assessment-scope.mjs`, tests, npm commands, and a check step to the existing backend/web CI job. With D-00 pending, the default/off flag passes and an enabled flag fails closed. `npm.cmd run test:assessment-scope` passed 6 tests. `npm.cmd run check:assessment-scope` passed with the default disabled flag; the enabled + pending invocation exited 1 as expected. Root `npm.cmd test` passed the scope tests (6), backend tests (9), and admin tests (2). Root build, lint, and typecheck passed with a temporary syntactically valid `DATABASE_URL`. No remote GitHub Actions run was performed or claimed.

Traceability is recorded in `docs/traceability/EVIDENCE.md`: US-039-AC1 is AWAITING DECISION, US-039-AC2 is PASS, and US-039-AC3's procedure is documented but has not been triggered by a decision change. US-038 is left to Part B. Prompt 05 has now passed. Prompt 06 remains unstarted; Part B of Prompt 28 remains conditional on D-00 approval.

Next step: Prompt 06, when authorized. Prompt 05 is complete; Prompt 28 Part A is complete. D-00 remains pending, so assessment-dependent Part B is not authorized. D-19's reviewer qualification/evidence and rejection-workflow decisions remain pending for Prompt 10.
