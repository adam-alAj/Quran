# 26 — EP-10: Lesson Assessments and Quizzes

**Stories:** US-033, US-034, US-035  
**Depends on prompts:** 09, 10, 12, 20  
**Decisions required:** D-00, D-13 (file 02)

> **CONDITIONAL.** Do not implement unless D-00 is `APPROVED: include`.

## A. Agent Role
You are the senior full-stack engineer who owns EP-10 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
**Only if D-00 includes assessments:** content managers author assessments that pass the review workflow, and learners take them.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Conditional scope (FR-035, FR-036, FR-038; BR-008). If D-00 is not `APPROVED: include`, **write no code**: record `SKIPPED – not approved` in the status file and verify that no assessment UI, endpoint or table is exposed.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 09, 10, 12, 20.

## D. Scope

### US-033 — Author and Manage Lesson Assessments

- **Role:** Content Manager
- **Priority:** Could Have
- **Backlog dependencies:** US-052, US-041

> As a content manager, I want to author and manage lesson assessments if assessments are approved for V1, so that learners can be evaluated on the lesson objectives.

**Functional requirements**

- **FR-035** (Proposed / approval required): The system shall support assessment authoring and management if assessments are approved for the MVP baseline. *Verification:* Conflicts with questionnaire Q27 option D.

**Acceptance criteria**

- [ ] `US-033-AC1` Given that assessments are approved in the signed-off V1 baseline, when I open a lesson in the CMS, then I can create or edit its assessment.
- [ ] `US-033-AC2` Given that I add questions, when I save the assessment, then each question and answer is stored against the lesson.
- [ ] `US-033-AC3` Given that assessments are not approved, when I use the CMS, then assessment authoring is not presented as an active V1 capability.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Proposed only; conflicts with questionnaire Q27 option D (OQ-015).

### US-034 — Take a Lesson Assessment

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-033, US-038

> As a registered learner, I want to complete the assessment at the end of a lesson if assessments are approved, so that I can demonstrate my understanding before progressing.

**Functional requirements**

- **FR-036** (Proposed / approval required): If mandatory assessments are approved, the system shall present an assessment at the end of each lesson. *Verification:* Conflicts with questionnaire Q27 option D.

**Acceptance criteria**

- [ ] `US-034-AC1` Given that assessments are approved and I have completed the lesson content, when I open the assessment, then the configured questions are displayed.
- [ ] `US-034-AC2` Given that I submit all required answers, when the system evaluates the attempt, then a result is recorded and displayed.
- [ ] `US-034-AC3` Given that I leave required answers incomplete, when I submit, then the system identifies the unanswered questions and does not finalize the attempt.
- [ ] `US-034-AC4` Given that assessments are not approved, when I complete a lesson, then no mandatory assessment is presented.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Passing score and question count are TBD (OQ-016).

### US-035 — Answer Supported Question Types

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-034

> As a registered learner, I want to answer multiple-choice, true/false, and written-verse rule-identification questions if assessments are approved, so that my knowledge can be assessed in appropriate formats.

**Functional requirements**

- **FR-038** (Proposed / approval required): If assessments are included, the system shall support multiple-choice, true/false, and written-verse rule-identification questions. *Verification:* Audio examinations are explicitly outside the supplied MVP brief.

**Acceptance criteria**

- [ ] `US-035-AC1` Given that an approved assessment contains a multiple-choice question, when I view it, then I can select one approved option.
- [ ] `US-035-AC2` Given that an approved assessment contains a true/false question, when I view it, then I can choose true or false.
- [ ] `US-035-AC3` Given that an approved assessment contains a written-verse rule-identification question, when I answer, then the response is captured in the approved format.
- [ ] `US-035-AC4` Given that an audio-based examination is requested, when I use V1, then it is not available because it is outside MVP scope.

**Business rules and quality constraints**

- **BR-008**: The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior.

**Backlog notes:** Written-answer evaluation rules are TBD (OQ-016).

## E. Implementation Tasks

In this order:

1. Add `ASSESSMENT` content type linked to a lesson, with multiple-choice, true/false and written rule-identification questions.
2. Authoring UI and review support.
3. Learner delivery, required-answer validation, submission and server-side evaluation; result record.
4. Feature flag driven by the approved decision.

## F. Technical Requirements

- Answer keys never reach the client before submission.
- Written-answer evaluation follows D-13 exactly; if undefined, stop. No AI grading, no audio questions.
- Submissions are idempotent; attempts refer to the exact assessment version.
- Break the backlog cycle (B-2): taking an assessment does not depend on unlocking.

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

- Each question type, incomplete submission, answer-key leakage, unpublished assessment, flag off.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-033-AC1 | | | |
| US-033-AC2 | | | |
| US-033-AC3 | | | |
| US-034-AC1 | | | |
| US-034-AC2 | | | |
| US-034-AC3 | | | |
| US-034-AC4 | | | |
| US-035-AC1 | | | |
| US-035-AC2 | | | |
| US-035-AC3 | | | |
| US-035-AC4 | | | |

**If not approved:** the gate is only to confirm that no assessment UI, endpoint or table is exposed; mark every row `SKIPPED – D-00`.

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Assessment, question and attempt models and evaluation result.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
