# 14 — EP-04: Lesson Details and Educational Content

**Stories:** US-011, US-012, US-013, US-014, US-015, US-065  
**Depends on prompts:** 13  
**Decision status:** D-06 is APPROVED (file 02, 2026-12-30); D-22 remains pending (file 02).

Under D-06, references/resources are optional and shown only when supplied and approved; required metadata is recorded for a supplied resource. The owner’s preliminary D-22 choice is first-run placement only; exact Arabic wording is still required and D-22 is not approved. Do not treat the earlier About/lesson-menu proposal as an approved requirement.

## A. Agent Role
You are the senior full-stack engineer who owns EP-04 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners read approved lesson content in authored order with clear structure, references, resources and the educational-aid disclaimer, and see approved updates.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Renders the lesson payload. Verse display is completed in prompt 15; this Epic builds the block renderer and the strict separation between explanation and Qur’anic blocks. Traces FR-012 to FR-016, BR-009.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 13.

## D. Scope

### US-011 — Read a Lesson Explanation

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-008

> As a registered learner, I want to read the lesson explanation in clear, simplified Modern Standard Arabic, so that I can understand the Tajweed concept being taught.

**Functional requirements**

- **FR-012** (Must Have): The system shall display lesson explanations in clear, simplified Modern Standard Arabic. *Verification:* Text is readable and uses Arabic RTL presentation.

**Acceptance criteria**

- [ ] `US-011-AC1` Given that I open an available lesson, when its approved content loads, then the explanation is displayed in Arabic with a right-to-left layout.
- [ ] `US-011-AC2` Given that the explanation contains multiple approved content blocks, when I scroll, then the blocks are presented in their authored order.
- [ ] `US-011-AC3` Given that the approved explanation is unavailable, when I open the lesson, then the system shows an unavailable state and does not substitute unapproved text.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** —

### US-012 — View Structured Lesson Components

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-011

> As a registered learner, I want to see definitions, conditions, types, examples, and common mistakes when they apply to the lesson, so that I can study the topic completely.

**Functional requirements**

- **FR-013** (Must Have): The system shall present definitions, conditions, types, examples, and common mistakes when relevant to the lesson topic. *Verification:* Content fields appear when applicable and approved.

**Acceptance criteria**

- [ ] `US-012-AC1` Given that the approved lesson includes a definition, when I view the lesson, then the definition section is displayed.
- [ ] `US-012-AC2` Given that conditions, types, examples, or common mistakes are relevant and approved, when I view the lesson, then each applicable section is displayed with a clear heading.
- [ ] `US-012-AC3` Given that a section is not applicable or not provided, when I view the lesson, then the system does not display an empty placeholder for it.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Expected lesson depth and examples per lesson are TBD (OQ-007).

### US-013 — Distinguish Explanation from Qur’anic Text

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-011

> As a registered learner, I want educational explanation and Qur’anic text to be visually distinct, so that I never confuse commentary with the words of the Qur’an.

**Functional requirements**

- **FR-014** (Must Have): The system shall distinguish educational explanation text from Qur’anic text in the lesson interface. *Verification:* Different content roles are visually identifiable.

**Acceptance criteria**

- [ ] `US-013-AC1` Given that a lesson contains both explanation and Qur’anic text, when I view the lesson, then the two content roles use clearly different visual treatment and labels.
- [ ] `US-013-AC2` Given that I use a screen reader or enlarged text, when content is read or resized, then the distinction between explanation and Qur’anic text remains understandable.
- [ ] `US-013-AC3` Given that a content block is misclassified, when the lesson is rendered, then Qur’anic text is never presented using the explanation style.

**Business rules and quality constraints**

- **BR-002**: Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only.
- **NFR-002** (Qur’anic diacritics integrity): The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering.

**Backlog notes:** —

### US-014 — Access Lesson References and Resources

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-011

> As a registered learner, I want to open the lesson’s approved references and external educational resources, so that I can study the topic from trusted additional material.

**Functional requirements**

- **FR-015** (Should Have): The system shall display a lesson’s related references and approved external educational resources when provided. *Verification:* Resource link opens the configured destination.

**Acceptance criteria**

- [ ] `US-014-AC1` Given that an approved lesson has references or resources, when I open the references area, then each item is listed with its approved label.
- [ ] `US-014-AC2` Given that I select an external educational resource, when the destination is available, then the system opens the configured destination.
- [ ] `US-014-AC3` Given that a resource is unavailable or blocked, when I select it, then the system explains the failure and keeps me in the lesson context.
- [ ] `US-014-AC4` Given that a resource has not been approved, when I view the lesson, then it is not displayed to me.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Reference policy conflicts with questionnaire Q35 (OQ-008).

### US-015 — Receive Updated Lesson Content Without an App Update

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-017, US-060

> As a registered learner, I want published lesson updates to reach me through content services, so that I see corrected or improved material without waiting for a new app release.

**Functional requirements**

- **FR-016** (Must Have): The system shall allow ADMINs to update published lesson material without requiring a mobile application release. *Verification:* Updated content is delivered through content services.

**Acceptance criteria**

- [ ] `US-015-AC1` Given that an ADMIN publishes an approved lesson update, when I next retrieve the lesson while connected, then the updated published version is displayed.
- [ ] `US-015-AC2` Given that a lesson update has not completed review and approval, when I retrieve the lesson, then the previously approved version remains visible.
- [ ] `US-015-AC3` Given that I have an older downloaded copy, when I reconnect, then the system identifies that a newer approved version exists according to the approved offline policy.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.
- **BR-004**: Only Approved content may transition to Published.
- **NFR-018** (Maintainability): Curriculum content and media shall be updateable independently of the mobile application binary.

**Backlog notes:** Offline refresh behavior is TBD (OQ-009).

### US-065 — See the Educational Aid Disclaimer

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** None

> As a registered learner, I want the application to state that it is an educational aid and not a replacement for a qualified teacher, so that I understand its proper role.

**Functional requirements**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Acceptance criteria**

- [ ] `US-065-AC1` Given that I access product information or onboarding, when the disclaimer is presented, then it states that the application supports learning and does not replace a qualified Qur’an teacher.
- [ ] `US-065-AC2` Given that I use lessons, when the disclaimer is relevant, then it remains available without obstructing study.
- [ ] `US-065-AC3` Given that the disclaimer text changes, when it is updated through approved content, then the current approved wording is shown.

**Business rules and quality constraints**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Backlog notes:** Placement of the disclaimer requires UX confirmation (OQ-025).

### Criteria deferred from this prompt

Build the part possible now, record `DEFERRED`, and close later.

| Criterion | Closed in prompt |
|---|---|
| US-013-AC1 | 15 |
| US-013-AC2 | 15 |
| US-015-AC3 | 19 |

### Inherited criteria you must close

- [ ] `US-008-AC3` (from prompt 13): Given that a lesson is available, when I select it, then the system opens the lesson detail screen.
- [ ] `US-058-AC2` (from prompt 12): Given that the app binary has not changed, when content is updated, then the learner can access the new approved content.

## E. Implementation Tasks

In this order:

1. **Android:** lesson screen; sealed `LessonBlock` renderer; section headings; hide absent sections.
2. A distinct `QuranText` component and style with its own accessibility label; explanation components cannot accept verse types.
3. References and resources area; open links externally with failure handling.
4. Render the owner-approved disclaimer from the published disclaimer item in the placement confirmed by D-22. The current preliminary first-run choice is not final approval.
5. Refresh on open using ETag; keep the loaded version stable while the learner reads.

## F. Technical Requirements

- Use separate types, `ExplanationText` and `QuranicText`, so mixing them is a compile error.
- Unknown block types are not rendered as explanation; log and show a safe unavailable marker.
- Missing approved explanation shows an unavailable state. Substitute nothing.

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

- Block ordering, optional sections, unknown type, withdrawn lesson, broken link keeps lesson position.
- Screenshot tests of the two text styles, including large font; screen-reader semantics.
- Publish an update, reopen, see it; unapproved draft is never seen.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-011-AC1 | | | |
| US-011-AC2 | | | |
| US-011-AC3 | | | |
| US-012-AC1 | | | |
| US-012-AC2 | | | |
| US-012-AC3 | | | |
| US-013-AC1 | | | |
| US-013-AC2 | | | |
| US-013-AC3 | | | |
| US-014-AC1 | | | |
| US-014-AC2 | | | |
| US-014-AC3 | | | |
| US-014-AC4 | | | |
| US-015-AC1 | | | |
| US-015-AC2 | | | |
| US-015-AC3 | | | |
| US-065-AC1 | | | |
| US-065-AC2 | | | |
| US-065-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Lesson screen with extension slots for TTS controls, verse examples, audio controls, favorite action, completion, dictionary links and download.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
