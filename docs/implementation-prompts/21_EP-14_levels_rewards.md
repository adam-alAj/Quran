# 21 — EP-14: Levels and Rewards

**Stories:** US-044  
**Depends on prompts:** 20  
**Decisions required:** D-15 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-14 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners see their level and rewards, computed only from approved rules.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-043, NFR-010. D-15 has a preliminary points-based direction, but it is not approved. Thresholds and catalogue remain undefined; do not invent or seed reward values.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 20.

## D. Scope

### US-044 — View My Level and Earned Rewards

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-041

> As a registered learner, I want to see my level and rewards, so that I feel motivated and can recognize my learning achievements.

**Functional requirements**

- **FR-043** (Should Have): The system shall support learner levels and rewards as part of the proposed MVP experience. *Verification:* Level thresholds and reward catalogue TBD.

**Acceptance criteria**

- [ ] `US-044-AC1` Given that approved level and reward rules are configured, when I open my achievements area, then my current level and earned rewards are displayed.
- [ ] `US-044-AC2` Given that I meet an approved reward criterion, when the criterion is evaluated, then the reward is recorded and displayed.
- [ ] `US-044-AC3` Given that no level or reward rules are configured, when I open the area, then the system does not display invented thresholds or rewards.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Level thresholds and reward catalogue are TBD (OQ-018).

## E. Implementation Tasks

In this order:

1. Versioned rule configuration with schema validation and an admin import command.
2. Server evaluation on `LessonCompleted`, idempotent; backfill after rule changes.
3. `GET /me/achievements` and the Android achievements screen.

## F. Technical Requirements

- Support only criterion types that D-15 names. With no rules, show a neutral empty state: no level number, no badge.
- One award per user and rule; do not revoke earned rewards unless approved.
- Evaluation failure never blocks saving progress.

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

- Each approved criterion at, below and above threshold; duplicate events; empty configuration; use clearly test-only rules.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-044-AC1 | | | |
| US-044-AC2 | | | |
| US-044-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Achievements API and screen. No other Epic depends on reward values.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
