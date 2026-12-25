# 27 — EP-11: Assessment Results and Retry

**Stories:** US-036, US-037  
**Depends on prompts:** 26  
**Decisions required:** D-00, D-13 (file 02)

> **CONDITIONAL.** Do not implement unless D-00 is `APPROVED: include`.

## A. Agent Role
You are the senior full-stack engineer who owns EP-11 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
**Only if D-00 includes assessments:** learners see results and retry according to the approved policy.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
FR-036, FR-039. Same skip rule as prompt 26.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 26.

## D. Scope

### US-036 — View Assessment Results

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-034

> As a registered learner, I want to see my assessment result after submission, so that I know whether I passed and what to do next.

**Functional requirements**

- **FR-036** (Proposed / approval required): If mandatory assessments are approved, the system shall present an assessment at the end of each lesson. *Verification:* Conflicts with questionnaire Q27 option D.

**Acceptance criteria**

- [ ] `US-036-AC1` Given that I submit an assessment, when evaluation completes, then the system displays my score or pass/fail outcome according to the approved scoring policy.
- [ ] `US-036-AC2` Given that I pass, when the result is displayed, then the system indicates that I met the passing requirement.
- [ ] `US-036-AC3` Given that I fail, when the result is displayed, then the system explains that I did not meet the requirement and presents the approved next action.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Result detail and answer-review policy are TBD (OQ-016).

### US-037 — Retry a Failed Assessment

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-036

> As a registered learner, I want to retry a failed assessment according to the approved policy, so that I can improve and continue learning.

**Functional requirements**

- **FR-039** (Proposed / approval required): If assessments are included, the system shall allow a learner to retry a failed assessment. *Verification:* Retry limits and scoring TBD.

**Acceptance criteria**

- [ ] `US-037-AC1` Given that I failed an assessment and retries remain, when I choose retry, then a new attempt is started under the approved rules.
- [ ] `US-037-AC2` Given that I have reached the permitted retry limit, when I choose retry, then the system explains the limit and does not start another attempt.
- [ ] `US-037-AC3` Given that a retry is completed, when results are recorded, then each attempt is stored distinctly against my learner record.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Retry limit, cooldown, and scoring policy are TBD (OQ-016).

## E. Implementation Tasks

In this order:

1. Result screen with score or pass/fail per D-13.
2. Retry with limit and cooldown enforced on the server.
3. Attempt history stored distinctly.

## F. Technical Requirements

- Concurrent retry requests cannot exceed the limit.
- Answer review only if D-13 allows it.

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

- Pass, fail, boundary score, limit reached, cooldown, concurrent starts.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-036-AC1 | | | |
| US-036-AC2 | | | |
| US-036-AC3 | | | |
| US-037-AC1 | | | |
| US-037-AC2 | | | |
| US-037-AC3 | | | |

**If not approved:** the gate is only to confirm that no assessment UI, endpoint or table is exposed; mark every row `SKIPPED – D-00`.

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Authoritative pass status per user and lesson for gating.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
