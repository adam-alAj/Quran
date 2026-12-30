# Quran Recitation Learning (QRL)

Arabic-first Android learning application, administrative CMS and NestJS API. The repository is an npm + Gradle monorepo. Prompt 04 establishes buildable skeletons and local development services; it does not contain curriculum or Qur’anic source content.

## Prerequisites

- Node.js 26.15.1 LTS and npm 11.x (see `.nvmrc` and `package.json`).
- JDK 17 or newer; JDK 21 is used in CI.
- Android SDK Platform 37 and Build Tools 36.0.0 for API 37 builds; minSdk is 26.
- Docker Compose v2 for local PostgreSQL, PGSTY SILO (S3-compatible object storage) and Mailpit.

No production cloud provider, region or email vendor is selected. AWS is excluded. Local object storage and email inbox are development-only.

## Start local dependencies

```powershell
Copy-Item .env.example .env
docker compose -f infra/compose.yaml up -d
```

The PostgreSQL database is `qrl` on `localhost:5432`; SILO's S3 API/console are `http://localhost:9000`/`http://localhost:9001`; Mailpit UI is `http://localhost:8025` and SMTP is `localhost:1025`. Compose credentials are local-only examples. Do not reuse them elsewhere. SILO is an independent, community-maintained PGSTY MinIO-derived project, not affiliated with, endorsed by, or sponsored by MinIO, Inc. See [local infrastructure](infra/README.md) for the pinned image and data-volume notes.

## Install, migrate and run

```powershell
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run start:dev --workspace backend
```

In another terminal:

```powershell
npm run dev --workspace admin-web
```

API liveness: `http://localhost:3000/api/v1/health/live`  
API readiness: `http://localhost:3000/api/v1/health/ready`  
OpenAPI UI: `http://localhost:3000/api/v1/docs`  
Admin: `http://localhost:5173` (Arabic RTL)

Registration sends an email verification link. In local development, open the Mailpit inbox at `http://localhost:8025`, follow the verification link, then sign in from the Android app. Account recovery uses a single-use link that expires after 30 minutes; requesting another invalidates the previous link.

The Arabic RTL admin interface signs in through `POST /api/v1/auth/web/login`, keeps the rotating refresh token in an HttpOnly SameSite=Strict cookie, and requires a CSRF token for web-auth mutations. `GET /api/v1/admin/session` returns the authenticated ADMIN role and effective route actions. Learner accounts are denied by the backend. API origin is configured by `VITE_API_BASE_URL` when the default `http://localhost:3000/api/v1/` does not apply.

Authenticated learner profile endpoints are `GET/PATCH /api/v1/me/profile` and `GET/PATCH /api/v1/me/preferences`. The profile contains only an optional editable display name and the account email, which is read-only here. The V1 preference registry is intentionally empty, so Settings shows an empty state and preference patches reject unknown keys with `VALIDATION_FAILED`. These operations use the authenticated token subject; clients cannot choose a profile owner.

The Prompt 09 CMS manages curriculum and content records as audited Draft versions at `/api/v1/admin/items`; it supports ordered stages/topics/lessons, imported verse references, grapheme-safe annotations, private human-audio assets, HTTPS resources, and a D-18 completeness report. The browser CMS is available after ADMIN sign-in. No verse or reciter content is seeded. Source-specific import remains unavailable until D-09 supplies an approved source; the generic manifest command accepts only a caller-provided manifest and an existing ADMIN actor (`npm run quran:import --workspace backend -- <manifest.json>`). The OpenAPI document is generated dynamically at `/api/v1/docs`.

Prompt 11 adds ADMIN-only account and access management at `GET /api/v1/admin/users`, `GET /api/v1/admin/users/{id}`, `PUT /api/v1/admin/users/{id}/roles`, `DELETE /api/v1/admin/users/{id}/roles/{role}`, `PATCH /api/v1/admin/users/{id}/status` and `GET /api/v1/admin/audit`. The D-17 policy is defined once in `backend/src/auth/access-policy.ts` with exactly `ADMIN` and `LEARNER`; the generated matrix test covers every protected endpoint and each role. Role grants, revocations, status changes and denied route actions are audited without sensitive data. The admin web adds a users/roles screen with account search and role/status actions, plus an audit viewer with filters. The last active ADMIN cannot be removed, demoted or deactivated.

Prompt 10 adds the ADMIN-only content lifecycle at `POST /api/v1/admin/versions/{id}/(submit|approve|reject)`, `GET /api/v1/admin/review-queue` and `GET /api/v1/admin/versions/{id}`. All transitions go through one state machine (`DRAFT -> UNDER_REVIEW -> APPROVED -> PUBLISHED`, plus rejection `UNDER_REVIEW -> DRAFT`). Submitted and approved payloads are immutable at service and database level, `review_records` is append only, and approval stores the content hash. The admin web adds status badges, a submit action, a review queue and a review screen with highlighted verses, audio, resources and the diff against the published version. No separate reviewer role or mandatory multi-person approval was added; D-19 qualification/evidence and rejection governance remain pending governance inputs.

`DATABASE_URL` must be set. The backend validates configuration and exits on an invalid/missing value. Copy `.env.example` to `.env` for the documented local defaults.

## Quality commands

```powershell
npm run build
npm run lint
npm run typecheck
npm test
npm run test:e2e --workspace backend
npm run test:e2e --workspace admin-web
npm run audit
npm run format:check
```

The backend e2e health test and migrations need PostgreSQL running. The Playwright test starts Vite and requires the Playwright Chromium browser (`npx playwright install chromium` once). CI installs it automatically.

Android commands from the repository root:

```powershell
android\gradlew.bat -p android :app:assembleDebug
android\gradlew.bat -p android :app:testDebugUnitTest
android\gradlew.bat -p android :app:connectedDebugAndroidTest
android\gradlew.bat -p android ktlintCheck detekt
```

The instrumented smoke test needs a running API 37 emulator/device. Android build and emulator commands are part of CI.

## Structure

- `android/` — Compose app, core modules and feature modules from the architecture.
- `backend/` — NestJS modular monolith, Prisma schema/migrations, OpenAPI setup and health endpoints.
- `admin-web/` — React/Vite Arabic RTL CMS shell with unit and Playwright tests.
- `infra/compose.yaml` — local PostgreSQL, S3-compatible PGSTY SILO and Mailpit.
- `docs/architecture/STACK.md` — pinned versions and compatibility notes.

Read `AGENTS.md`, `implementation-prompts/00_PROJECT_MASTER_GUIDE.md`, `IMPLEMENTATION_STATUS.md` and `implementation-prompts/02_DECISION_REGISTER.md` before making project changes.
