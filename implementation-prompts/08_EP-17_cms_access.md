# 08 — EP-17: Content Management System

**Stories:** US-050  
**Depends on prompts:** 05, 06  
**Decisions required:** D-17 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-17 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
A protected web administration interface exists that authorized staff can sign in to and that learners cannot use.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Prompt 05 supplies server-side role enforcement, the audit service and the bootstrap command that creates the first `ADMIN` (role-management UI comes in prompt 11). D-17 is approved with exactly `ADMIN` and `LEARNER`; ADMIN-only operations must not depend on another staff role or permission group. Traces FR-050, NFR-008. The source dependency correction is recorded in `US_066_DEFECT_RESOLUTION.md`.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 05, 06.

## D. Scope

### US-050 — Access the Administrative Content Interface

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As an ADMIN, I want to access the protected administrative interface, so that I can manage the application while keeping administration and unpublished content inaccessible to learners.

**Functional requirements**

- **FR-050** (Must Have): The system shall provide an administrative content management interface for authorized users. *Verification:* Unauthorized users cannot access administration functions.

**Acceptance criteria**

- [ ] `US-050-AC1` Given that I am authenticated with the `ADMIN` role, when I open the administration interface, then administrative and content-management functions are available.
- [ ] `US-050-AC2` Given that I am authenticated only as `LEARNER`, when I attempt to open administration, then access is denied by the backend.
- [ ] `US-050-AC3` Given that my administrative session expires, when I perform a protected action, then the system requires re-authentication.

**Business rules and quality constraints**

- **NFR-008** (Security): The system shall enforce authentication and role-based authorization for protected learner and administration functions.

**Backlog notes:** D-17 is approved: responsive web administration; exactly `ADMIN` and `LEARNER` roles.

## E. Implementation Tasks

In this order:

1. **Admin web:** scaffold the app shell, Arabic RTL, sign-in, silent refresh, re-authentication dialog, role-aware navigation, forbidden and error pages, API client.
2. **Backend:** cookie-based refresh for web with CSRF protection; `GET /admin/session` returning effective permissions; guard the entire `/admin` route tree by default.
3. Add strict CORS, content security policy and security headers.

## F. Technical Requirements

- UI hiding is convenience only; every admin endpoint declares a required permission, and an endpoint without one is denied.
- An expired session during an edit must not silently discard unsaved form content.
- Learner tokens receive 403 on all admin routes.

Use the data model, API paths, permission names and error format of file 01. Locate actual files by inspecting the repository; the module names in file 01 §4 are the expected homes. Record any contract change in OpenAPI.

## G. Execution Strategy

1. Inspect the repository and run the existing tests to record a baseline.
2. Understand what earlier prompts built; check their interfaces.
3. Check the decisions listed above. If one is PENDING, report it and stop before dependent work.
4. Write a short plan listing files to create or change.
5. Implement the tasks in order, integrating with existing modules without duplicating them.
6. Run tests after each layer and the full suite at the end; fix regressions.
7. Update documentation.

**Rules**

1. You are the primary implementation owner; work directly in the repository.
2. Inspect before changing. Never assume it is empty. Do not rewrite working code without written justification.
3. Implement only approved scope. No mock data in production paths. No TODO placeholders for required behaviour.
4. Never claim a test passed without running it; unrun checks are NOT RUN. Never suppress errors to get a pass.
5. Follow the architecture and conventions of `00_PROJECT_MASTER_GUIDE.md`. Keep secrets out of source control.
6. Never type, alter or generate Qur’anic text; TTS never receives it.
7. Update documentation, `.env.example` and `IMPLEMENTATION_STATUS.md`.
8. Do not start another Epic until this gate passes.

## H. Testing Requirements

- Route-enumeration test: every `/admin` route rejects anonymous and learner requests (this test must cover routes added later automatically).
- Playwright: staff sign-in, learner denial, expired session re-authentication.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [x] Every story’s criteria pass, except listed deferrals.
- [x] Inherited criteria are closed.
- [x] Full build, lint, type check and tests pass.
- [x] Required decisions are recorded as APPROVED.
- [x] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-050-AC1 | `admin-web/src/App.tsx`, `admin-web/src/admin-api.ts`, `backend/src/admin/admin-session.controller.ts` | `npm.cmd run test:e2e --workspace admin-web`; PostgreSQL E2E admin session test | PASS |
| US-050-AC2 | `backend/src/auth/auth.guard.ts`, `backend/src/admin/admin-session.controller.ts`, `backend/src/auth/web-auth.controller.ts` | Auto-enumerated PostgreSQL E2E checks for anonymous and LEARNER against every registered `/admin` route; Playwright learner denial | PASS |
| US-050-AC3 | `admin-web/src/App.tsx`, `admin-web/src/admin-api.ts`, `backend/src/auth/web-auth.controller.ts` | Playwright expired-session re-authentication; PostgreSQL E2E refresh rotation and logout revocation | PASS |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Admin shell, `requirePermission(...)` on the server, `useCan(...)` on the web, and the route-enumeration test.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
