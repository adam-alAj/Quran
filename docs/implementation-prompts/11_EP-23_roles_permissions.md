# 11 — EP-23: ADMIN and LEARNER Access Controls

**Stories:** US-063  
**Depends on prompts:** 10  
**Decisions required:** D-17 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-23 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
An ADMIN manages assignments of the only two roles, `ADMIN` and `LEARNER`, while the backend enforces the approved role and ownership rules on every protected action.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Enforcement exists since prompt 05. This Epic adds management, hardening and evidence. Traces FR-062, NFR-008, NFR-022.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 10.

## D. Scope

### US-063 — Manage Administrative Access Controls

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-050, US-055

> As an ADMIN, I want to manage ADMIN/LEARNER role assignments, so that protected actions remain limited to the approved two-role model.

**Functional requirements**

- **FR-062** (Must Have): The system shall provide administrative access controls for content and system operations. *Verification:* Role permissions are enforced.

**Acceptance criteria**

- [x] `US-063-AC1` Given that a user has the `ADMIN` or `LEARNER` role, when they attempt a protected action, then the backend applies the approved role and ownership rules.
- [x] `US-063-AC2` Given that a user is authenticated only as `LEARNER`, when they attempt an administrative operation, then access is denied by the backend.
- [x] `US-063-AC3` Given that a role assignment is removed, when the user next performs a protected action, then the removed permission is no longer effective.

**Business rules and quality constraints**

- **NFR-008** (Security): The system shall enforce authentication and role-based authorization for protected learner and administration functions.
- **NFR-022** (Auditability): Content approval and publication actions shall be attributable to authorized users.

**Backlog notes:** D-17 is approved: exactly `ADMIN` and `LEARNER`; all administrative operations belong to `ADMIN`. OQ-020 is resolved by D-17.

## E. Implementation Tasks

In this order:

1. **Backend:** find accounts, grant/revoke only `ADMIN` or `LEARNER`, preserve at least one active ADMIN, and list authorized audit records.
2. **Admin web:** users and roles screen, audit viewer.
3. Encode the approved D-17 two-role rules in one place and generate authorization tests from them. Do not add permission groups or a third staff role.
4. Re-verify US-055-AC3 (role changes apply on the next action) through the new management screens.

## F. Technical Requirements

- Only an authenticated `ADMIN` may change roles. Prevent removal, demotion, or deactivation of the last active ADMIN.
- Roles are read from the database per request, so revocation applies to the next action.
- Grants and revocations are audited; denied administrative attempts are logged without sensitive data.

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

- Matrix test: `ADMIN` and `LEARNER` against every protected endpoint; assert the role set has exactly two values and learners cannot access unpublished content or another learner's private data.
- Self-escalation by non-administrators fails; revocation takes effect with an unexpired token.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [x] Every story’s criteria pass, except listed deferrals.
- [x] Inherited criteria are closed.
- [x] Full build, lint, type check and tests pass.
- [x] Required decisions are recorded as APPROVED.
- [x] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-063-AC1 | `backend/src/auth/access-policy.ts`, `AuthorizationService`, `AuthGuard`, `AdminUsersController`, `OwnershipService`; `admin-web/src/AccessWorkspace.tsx` | Generated unit matrix tests cover every role/action pair. PostgreSQL E2E enumerates every protected `/admin/**` and `/me/**` endpoint for ADMIN and LEARNER from the policy, verifies unpublished content and another learner's data are denied, validates every new management input and last-active-ADMIN protection. Playwright lists accounts, filters, searches, changes roles and views audit records. | PASS |
| US-063-AC2 | ADMIN route actions on every admin controller, `AuthGuard` denial logging, learner ownership enforcement | PostgreSQL E2E denies LEARNER with 403 on every admin endpoint and self-escalation, verifies no role change occurs, and verifies `authorization.denied` audit data contains no token, email or password. Playwright exercises the admin-only screen. | PASS |
| US-063-AC3 | `SessionTokenService.authenticateAccessToken` reads roles and status per request; `RoleAssignmentService`; `AdminUsersController`; `AccessWorkspace` role actions | PostgreSQL E2E removes LEARNER and ADMIN roles while an unexpired access token is reused and verifies 403 on the next request; deactivation yields 401 on the next request. Vitest and Playwright verify revocation through the new management screens. | PASS |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Final permission matrix and its automated test. Any new endpoint must be added to it.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
