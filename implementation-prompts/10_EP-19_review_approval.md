# 10 — EP-19: Content Review and Approval Workflow

**Stories:** US-053, US-054, US-055  
**Depends on prompts:** 09  
**Decisions required:** D-19, D-17 (file 02)

D-19 is partially approved: one role per account, exactly `ADMIN` or `LEARNER`. The owner’s preliminary governance direction (not approved) is that a qualified ADMIN manages the content lifecycle and the project owner verifies prospective ADMIN qualifications before granting access. The verification procedure and evidence remain to be documented; do not claim evidence exists or introduce another role.

## A. Agent Role
You are the senior full-stack engineer who owns EP-19 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
ADMINs manage the complete content lifecycle and explicitly submit, review, approve or reject content with a permanent record. The software has no separate author, reviewer or publisher role and no mandatory multi-person approval. Qualified verification before publication remains required by BR-003.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Builds on draft versions. Traces FR-053, FR-055, FR-056, BR-003, BR-005, NFR-006, NFR-022.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 09.

## D. Scope

### US-053 — Submit Content for Review

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-051, US-052

> As an ADMIN, I want to submit completed content into the Review state, so that required verification is completed before learners see it.

**Functional requirements**

- **FR-053** (Must Have): The system shall support the content states Draft, Under Review, Approved, and Published. *Verification:* Allowed state transitions are enforced.

**Acceptance criteria**

- [x] `US-053-AC1` Given that content is in Draft and all required metadata is present, when I submit it, then its status changes to Under Review.
- [x] `US-053-AC2` Given that required metadata is missing, when I submit, then the transition is blocked and the missing fields are identified.
- [x] `US-053-AC3` Given that content is already Under Review, Approved, or Published, when I attempt an invalid transition, then the system enforces the allowed state model.

**Business rules and quality constraints**

- **BR-004**: Only Approved content may transition to Published.

**Backlog notes:** D-17 is approved: all content lifecycle actions are performed by ADMIN; transition rules remain server-enforced.

### US-054 — Review and Decide on Submitted Content

- **Role:** ADMIN (qualified verification is a governance condition, not a software role)
- **Priority:** Must Have
- **Backlog dependencies:** US-053

> As an ADMIN, I want to review submitted educational and religious content and explicitly approve or reject it after required qualified verification, so that only accurate content can be published.

**Functional requirements**

- **FR-055** (Must Have): The system shall allow an ADMIN to approve or reject submitted religious/educational content after required qualified verification. *Verification:* ADMIN identity, decision and status are recorded.

**Acceptance criteria**

- [x] `US-054-AC1` Given that content is Under Review and I am authenticated as ADMIN, when I open it, then I can inspect the explanation, Qur’anic text, rule, verse reference, and associated media.
- [x] `US-054-AC2` Given that the content is accurate, when I approve it, then the status changes to Approved and my identity, decision, and timestamp are recorded.
- [x] `US-054-AC3` Given that the content contains an error, when I reject it, then the status returns for correction with my recorded decision and comments.
- [x] `US-054-AC4` Given that I am not authenticated as ADMIN, when I attempt to approve or reject, then the backend denies the action.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.
- **BR-005**: ADMINs own content entry and the full CMS lifecycle; qualified verification remains required before publication and is not a separate software role.
- **NFR-022** (Auditability): Content approval and publication actions shall be attributable to authorized users.

**Backlog notes:** D-17 excludes a separate reviewer role and mandatory multi-person approval. Qualification/evidence and rejection workflow details remain pending under D-19/OQ-022.

### US-055 — Enforce the Two-Role CMS Boundary

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-050, US-054

> As an ADMIN, I want administrative content actions restricted to ADMIN and learner access limited to published content and my own data, so that the two-role boundary is enforced.

**Functional requirements**

- **FR-056** (Must Have): The system shall enforce the approved two-role boundary: ADMIN-only administrative operations and learner-owned access for LEARNER. *Verification:* Backend role and ownership checks deny unauthorized access.

**Acceptance criteria**

- [x] `US-055-AC1` Given that I am authenticated only as LEARNER, when I attempt any CMS or administrative action, then the backend denies the action.
- [x] `US-055-AC2` Given that I am authenticated as ADMIN, when I perform a valid content lifecycle action, then the backend allows it and records the action under my identity.
- [x] `US-055-AC3` Given that role assignments change, when permissions are evaluated, then the updated authorization is enforced on the next protected action.

**Business rules and quality constraints**

- **BR-005**: ADMINs own content entry and the full CMS lifecycle; qualified verification remains required before publication and is not a separate software role.
- **NFR-008** (Security): The system shall enforce authentication and role-based authorization for protected learner and administration functions.

**Backlog notes:** D-17 is approved. D-19 remains pending for qualification/evidence and rejection workflow; no separate reviewer role or mandatory multi-person approval may be added.

### Inherited criteria you must close

- [x] `US-052-AC4` (from prompt 09): Given that required verification metadata is missing, when I attempt to submit the content for review, then the system blocks submission and identifies the missing fields.

## E. Implementation Tasks

In this order:

1. **Domain:** one state machine service; all transitions go through it, in a transaction with row locking.
2. **Backend:** submit (runs completeness validator and freezes the version), review queue, version detail, approve, reject.
3. **Database:** `review_records`, append only.
4. **Admin web:** status badges, submit action, review queue, a review screen showing explanation, verses with highlights, rule, reference, audio player and resources, difference from the currently published version, approve and reject with comment.
5. Store the content hash on approval.

## F. Technical Requirements

- Payload of `UNDER_REVIEW` and `APPROVED` versions is immutable at service and database level. Editing creates a new draft.
- All administrative transitions require `ADMIN`; no separately assignable `content.review` permission group is introduced. A valid ADMIN action remains subject to the state machine and required qualified verification before publication.
- D-17 excludes mandatory multi-person approval and separate author/reviewer roles. Do not add an authorization-only self-review prohibition. Do not treat ADMIN status as proof of religious/educational qualification; preserve any D-19 governance requirement that does not conflict with D-17.
- Rejection returns the version to `DRAFT` with the acting ADMIN, comment and time preserved and visible in the administrative workflow.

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

- Full transition table, including every invalid pair.
- A LEARNER gets 403 on approve/reject; role removed mid-session is effective on the next request.
- Two simultaneous decisions: exactly one wins.
- Mutation of a frozen version is rejected even by direct service call.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [x] Every story’s criteria pass, except listed deferrals.
- [x] Inherited criteria are closed (`US-052-AC4`).
- [x] Full build, lint, type check and tests pass.
- [x] Required decisions are recorded as APPROVED (D-17 approved; D-19 partially approved, pending qualification/evidence and rejection governance preserved as a governance condition).
- [x] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-053-AC1 | `ContentWorkflowService.submit`, `ContentController.submitVersion` | PostgreSQL E2E submits a complete lesson, verifies `UNDER_REVIEW`, a `SUBMITTED` review record and audit entry | PASS |
| US-053-AC2 | `ContentWorkflowService.submit`, `ContentService.completenessFor` | PostgreSQL E2E blocks submission with HTTP 400, code `CONTENT_INCOMPLETE`, and `fields.missingFields`; draft remains `DRAFT` | PASS |
| US-053-AC3 | `ALLOWED_CONTENT_TRANSITIONS`, `assertContentTransition` | Unit test checks all 16 state pairs and every invalid pair; E2E verifies invalid approve/reject/submit return 409 | PASS |
| US-054-AC1 | `ContentWorkflowService.versionDetail`, `ReviewWorkspace` | E2E detail returns explanation blocks, imported verse, rule, annotation, audio signed URL, resources and published diff; Playwright renders them with highlight, audio element and diff table | PASS |
| US-054-AC2 | `ContentWorkflowService.approve`, `review_records`, `audit_log` | E2E verifies `APPROVED`, actor identity, decision, timestamp, stored hash and audit row; Playwright approves with comment | PASS |
| US-054-AC3 | `ContentWorkflowService.reject`, `review_records` | E2E verifies rejection returns `DRAFT` and preserves actor, comment, time and visible review history; Playwright rejects with required comment | PASS |
| US-054-AC4 | ADMIN guards on all workflow endpoints | E2E verifies unauthenticated 401 and LEARNER 403 on approve/reject and all new endpoints | PASS |
| US-055-AC1 | `AuthGuard`, `requirePermission`, `ContentController` | E2E verifies 401/403 on queue, detail, submit, approve, reject; existing route-enumeration test also covers every admin route | PASS |
| US-055-AC2 | `ContentWorkflowService`, `audit_log` | E2E verifies ADMIN submit/approve actions succeed and audit rows carry the acting ADMIN identity | PASS |
| US-055-AC3 | `SessionTokenService.authenticateAccessToken` reads roles per request | E2E removes an ADMIN role mid-session and the same token receives 403 on the next protected action | PASS |
| US-052-AC4 (inherited) | `ContentWorkflowService.submit` completeness blocking | PostgreSQL E2E verifies missing D-18 fields block submission and are identified in `fields.missingFields` | PASS |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`ContentWorkflowService`, immutable approved versions with hashes, review records. Publication may only move `APPROVED → PUBLISHED`.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
