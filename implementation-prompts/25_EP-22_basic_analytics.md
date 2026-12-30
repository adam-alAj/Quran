# 25 — EP-22: Basic Analytics

**Stories:** US-062  
**Depends on prompts:** 20, 11  
**Decisions required:** D-21, D-25 (file 02)

D-21’s preliminary direction is four existing basic events, aggregate reporting and proposed 12-month retention. D-25’s preliminary audience is adults. These are not approvals; do not begin analytics collection until privacy approval. D-30’s aggregate read-only endpoint/export scope is approved, with no dashboard.

## A. Agent Role
You are the senior full-stack engineer who owns EP-22 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Only approved events are collected, without personal content and without ever affecting learning.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-058, NFR-009, AC-019. US-063 is the existing role-controls story for administrator-only access; metric definitions, consent, and retention remain governed by OQ-024.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 20, 11.

## D. Scope

### US-062 — Collect Basic Usage and Learning Analytics

- **Role:** ADMIN
- **Priority:** Should Have
- **Backlog dependencies:** US-040, US-063

> As an ADMIN, I want approved basic usage and learning activity analytics to be available, so that the authorized team can understand adoption and learning progress.

**Functional requirements**

- **FR-058** (Should Have): The system shall provide basic analytics for usage and learning activity. *Verification:* Metric definitions and retention TBD.

**Acceptance criteria**

- [ ] `US-062-AC1` Given that an approved analytics event occurs, when the event is recorded, then it includes the agreed event identity and context without corrupting learner records.
- [ ] `US-062-AC2` Given that analytics collection fails, when I continue learning, then the failure does not block lesson access or corrupt progress.
- [ ] `US-062-AC3` Given that an event is not in the approved MVP metric set, when I use the application, then it is not collected.

**Business rules and quality constraints**

- **NFR-009** (Privacy): The system shall collect only data required for the approved product functions and shall document its data practices.

**Backlog notes:** Metric definitions, consent, and retention are TBD (OQ-024).

## E. Implementation Tasks

In this order:

1. A typed event catalogue shared by contract.
2. **Android:** asynchronous bounded queue with batch upload and consent check.
3. **Backend:** validated ingestion, pseudonymous user reference, retention job, aggregate summary and export (D-30).

## F. Technical Requirements

- Unknown events and properties are rejected. No free text, verse text or email.
- Use a separate table and transaction from learner records; failures are swallowed only here, and counted in metrics.
- Event IDs make upload idempotent. Access to summaries needs `analytics.read`.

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

- Ingestion down during study leaves progress intact; unknown event rejected; consent off collects nothing; retention job.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-062-AC1 | | | |
| US-062-AC2 | | | |
| US-062-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`AnalyticsTracker` interface and the approved event list.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
