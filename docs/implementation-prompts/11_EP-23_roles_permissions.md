# 11 — EP-23: System Administration and Permissions

**Stories:** US-063  
**Depends on prompts:** 10  
**Decisions required:** D-17 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-23 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
A system administrator manages role assignments, and every protected action follows current permissions.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Enforcement exists since prompt 05. This Epic adds management, hardening and evidence. Traces FR-062, NFR-008, NFR-022.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 10.

## D. Scope

### US-063 — Manage Administrative Access Controls

- **Role:** System Administrator
- **Priority:** Must Have
- **Backlog dependencies:** US-050, US-055

> As a system administrator, I want role-based access controls for content and system operations, so that only authorized users can perform protected actions.

**Functional requirements**

- **FR-062** (Must Have): The system shall provide administrative access controls for content and system operations. *Verification:* Role permissions are enforced.

**Acceptance criteria**

- [ ] `US-063-AC1` Given that a user has a defined role, when they attempt a protected action, then the system allows it only if the role permits that action.
- [ ] `US-063-AC2` Given that a user has no administrative role, when they attempt an administrative operation, then access is denied and the attempt is handled securely.
- [ ] `US-063-AC3` Given that a role assignment is removed, when the user next performs a protected action, then the removed permission is no longer effective.

**Business rules and quality constraints**

- **NFR-008** (Security): The system shall enforce authentication and role-based authorization for protected learner and administration functions.
- **NFR-022** (Auditability): Content approval and publication actions shall be attributable to authorized users.

**Backlog notes:** Detailed administrator permissions and role list are TBD (OQ-020).

## E. Implementation Tasks

In this order:

1. **Backend:** find staff users, grant and revoke roles, list audit records.
2. **Admin web:** users and roles screen, audit viewer.
3. Encode the approved D-17 matrix in one place and generate authorization tests from it.
4. Re-verify US-055-AC3 (role changes apply on the next action) through the new management screens.

## F. Technical Requirements

- Only `roles.manage` may change roles. Prevent removal of the last active system administrator.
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

- Matrix test: every role against every protected endpoint.
- Self-escalation by non-administrators fails; revocation takes effect with an unexpired token.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-063-AC1 | | | |
| US-063-AC2 | | | |
| US-063-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Final permission matrix and its automated test. Any new endpoint must be added to it.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
