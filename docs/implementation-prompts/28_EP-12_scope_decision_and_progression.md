# 28 — EP-12: Lesson Unlocking and Learning Progression

**Stories:** US-038, US-039  
**Depends on prompts:** Part A: 05. Part B: 27  
**Decisions required:** none for Part A; D-00 and D-13 for Part B (file 02)

> **SPLIT.** Part A (US-039) is mandatory and early. Part B (US-038) is conditional on D-00.

## A. Agent Role
You are the senior full-stack engineer who owns EP-12 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
**Part A (run right after prompt 05, always):** record and enforce the signed assessment scope decision (US-039). **Part B (run last, only if approved):** unlock the next lesson on passing (US-038).

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
FR-037, FR-040, BR-008, OI-01. This prompt is executed in two sittings; its gate is evaluated separately for each part.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts Part A: 05. Part B: 27.

## D. Scope

### US-038 — Unlock the Next Lesson After Passing

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-036, US-039

> As a registered learner, I want the next lesson to unlock only after I pass the preceding assessment if gated progression is approved, so that I progress in the intended learning order.

**Functional requirements**

- **FR-037** (Proposed / approval required): If assessment-gated progression is approved, the system shall unlock the next lesson only after the learner passes the preceding lesson assessment. *Verification:* Passing threshold and retry policy TBD.

**Acceptance criteria**

- [ ] `US-038-AC1` Given that assessment-gated progression is approved and I pass the current lesson assessment, when the result is confirmed, then the next lesson becomes available.
- [ ] `US-038-AC2` Given that I have not passed the assessment, when I view the next lesson, then it remains locked and the reason is explained.
- [ ] `US-038-AC3` Given that gated progression is not approved, when I complete a lesson, then unlocking follows the signed-off non-gated policy.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Passing threshold and gating policy are TBD (OQ-015, OQ-016).

### US-039 — Record the Assessment Scope Decision

- **Role:** Project Owner
- **Priority:** Must Have
- **Backlog dependencies:** None

> As a project owner, I want the assessment and progression decision to be documented and approved before release, so that the team does not implement conflicting requirements.

**Functional requirements**

- **FR-040** (Must Have): The system shall not treat assessment completion or passing as an MVP release condition until the Q27 conflict is resolved. *Verification:* Baseline decision is documented and approved.

**Acceptance criteria**

- [ ] `US-039-AC1` Given that questionnaire Q27 and the project brief conflict on assessments, when V1 scope is baselined, then a signed decision records whether assessments and gated unlocking are included.
- [ ] `US-039-AC2` Given that no signed decision exists, when release readiness is assessed, then assessment completion or passing is not treated as an MVP release condition.
- [ ] `US-039-AC3` Given that the decision changes, when the backlog is updated, then affected stories and acceptance criteria are revised and re-approved.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Critical open issue OI-01 / OQ-015.

## E. Implementation Tasks

In this order:

1. **Part A:** create `docs/decisions/ADR-000-assessment-scope.md` showing status, both conflicting sources, signer and date; keep it `PENDING` until the owner decides.
2. **Part A:** add a release check script, run in CI release jobs, that fails if assessment features are enabled without an approved decision. While pending, assessment is never a completion or release condition.
3. **Part A:** document the change procedure: a changed decision requires backlog revision and re-approval.
4. **Part B:** server-side unlock rule using pass status; locked state with reason in the curriculum; offline consistent with last synced state; define treatment of already completed lessons with the owner before enabling.

## F. Technical Requirements

- With gating not approved, all published lessons follow the non-gated policy.
- Enforcement is server side: a locked lesson’s content and audio are not served.
- Do not invent a threshold.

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

- Part A: the check fails for flag-on/decision-pending and passes for flag-off.
- Part B: pass unlocks, fail stays locked, direct API access to locked lesson denied, last lesson, reordered curriculum.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-038-AC1 | | | |
| US-038-AC2 | | | |
| US-038-AC3 | | | |
| US-039-AC1 | | | |
| US-039-AC2 | | | |
| US-039-AC3 | | | |

**Separate gates.** Part A passes when the record, release check and change procedure exist and are tested, even while D-00 is PENDING; record `US-039-AC1` as `AWAITING DECISION` (it blocks release, not engineering) and leave US-038 rows for Part B. Part B passes only with D-00 and D-13 APPROVED, or is recorded `SKIPPED` if gating is not approved (still verify US-038-AC3).

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Part A: decision record and release check used by prompts 30–32. Part B: progression policy.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
