# 04 — Phase 1: Repository Setup and Foundation

## Agent role
Build lead: a reproducible, testable monorepo with running skeletons.

## Objective
A fresh clone can build, lint, test and run the backend, admin web and Android app with documented commands.

## Prerequisites
Prompt 03 passed. D-23 (stack), D-10 (Android versions), D-27 (visual identity) approved.

## Execution strategy
Follow file 00 §9. Inspect first. If parts already exist, extend them.

## Tasks
- [ ] Create `android/`, `backend/`, `admin-web/`, `infra/`, `docs/` (or adapt to what exists).
- [ ] Choose current stable, mutually compatible versions from official sources; commit lockfiles and record versions in `docs/architecture/STACK.md`.
- [ ] Backend: NestJS app, validated configuration that fails fast, structured logging with request IDs, health and readiness endpoints, global error format of file 00 §7, OpenAPI generation.
- [ ] Local infrastructure: Docker Compose with PostgreSQL, S3-compatible storage and a development mail inbox.
- [ ] Admin web: Vite React app with Arabic RTL root and test setup.
- [ ] Android: Gradle project with the modules of file 01 §4, version catalog, Hilt, navigation, Arabic default resources, `supportsRtl`, design system with light and dark themes and scalable type, separate debug, staging and release configuration.
- [ ] Shared state components: loading, empty, offline, error with retry.
- [ ] Quality tooling: formatters, linters, type checks, unit and instrumented test runners, Playwright, secret scanning, dependency audit.
- [ ] CI: build and test all three, plus migrations on an empty database.
- [ ] `.env.example`, `.gitignore`, root `README.md`, `AGENTS.md`.

## Testing
Health endpoint integration test; invalid configuration fails startup; Android RTL smoke UI test; web render test with `dir="rtl"`.

## Acceptance gate
- [ ] Clean clone builds and tests with the documented commands (record them and their output).
- [ ] CI configuration runs the same commands. If you cannot run CI, say NOT RUN.
- [ ] No secrets committed.

## Completion report
Files, versions, commands and results, anything not run, deviations.

## Handoff
Prompt 05 may assume working builds, configuration, error format, test harnesses and local infrastructure.
