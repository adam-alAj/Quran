# 20 — EP-13: User Progress Tracking

**Stories:** US-040, US-041, US-042, US-043  
**Depends on prompts:** 14, 19, 06  
**Decisions required:** D-14 (file 02)

The owner preliminarily selected the existing proposed completion/resume behavior. D-14 remains pending final approval; do not treat this selection as an approved behavior contract.

## A. Agent Role
You are the senior full-stack engineer who owns EP-13 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Completion and position are saved reliably, shown accurately, synchronized across devices and resumable.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-041, FR-042, FR-044, FR-047, NFR-010, NFR-014.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 14, 19, 06.

## D. Scope

### US-040 — Record Completed Lessons

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As a registered learner, I want the system to record the lessons I complete, so that my learning history is preserved and reflected in the application.

**Functional requirements**

- **FR-041** (Must Have): The system shall record the learner’s completed lessons. *Verification:* Completion state persists for authenticated learners.

**Acceptance criteria**

- [ ] `US-040-AC1` Given that I am authenticated and complete a lesson according to the approved completion rule, when completion is confirmed, then the system stores the completion against my account.
- [ ] `US-040-AC2` Given that I reopen the application in a later session, when I view the lesson, then its stored completion state is shown.
- [ ] `US-040-AC3` Given that a completion record fails to save, when the failure is detected, then the system informs me and does not display the lesson as completed.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Lesson completion rule is TBD (OQ-017).

### US-041 — View My Learning Progress

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-040

> As a registered learner, I want to view my learning progress, so that I can see what I have completed and where I am in the curriculum.

**Functional requirements**

- **FR-042** (Must Have): The system shall present the learner’s learning progress. *Verification:* Progress view reflects stored completion data.

**Acceptance criteria**

- [ ] `US-041-AC1` Given that I have stored progress, when I open the progress view, then completed lessons and the approved progress indicators are displayed.
- [ ] `US-041-AC2` Given that I have no progress, when I open the view, then the system shows an accurate empty state rather than fabricated progress.
- [ ] `US-041-AC3` Given that progress data cannot be retrieved, when I open the view, then the system shows an error and retry without displaying inconsistent totals.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Progress indicator definitions are TBD (OQ-017).

### US-042 — Synchronize Progress Across Sessions and Devices

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-040, US-041

> As a registered learner, I want my progress preserved across supported sessions and devices when synchronization is available, so that I can continue learning consistently.

**Functional requirements**

- **FR-044** (Should Have): The system shall preserve progress records across supported sessions and devices when account synchronization is available. *Verification:* Synced state is consistent.

**Acceptance criteria**

- [ ] `US-042-AC1` Given that I am authenticated on a supported device and synchronization is available, when I complete a lesson on one device, then the stored state is available after I sign in on another supported device.
- [ ] `US-042-AC2` Given that synchronization is temporarily unavailable, when I use the application, then local progress is not corrupted and the unsynced state is communicated.
- [ ] `US-042-AC3` Given that conflicting progress records exist, when synchronization resolves them, then the approved conflict policy is applied and the result is consistent.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.
- **NFR-014** (Reliability): The system shall handle transient network/audio failures without corrupting learner progress or content records.

**Backlog notes:** Cross-device conflict policy is TBD (OQ-017).

### US-043 — Resume from My Last Learning Position

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-040

> As a registered learner, I want the application to save my last learning position where supported, so that I can return to the lesson and continue from where I stopped.

**Functional requirements**

- **FR-047** (Should Have): The system shall save the learner’s last learning position where supported. *Verification:* Learner can resume from saved position; exact granularity TBD.

**Acceptance criteria**

- [ ] `US-043-AC1` Given that I leave a lesson after reaching a supported position, when I return to the application, then the system offers to resume from the saved position.
- [ ] `US-043-AC2` Given that no saved position exists, when I open the lesson, then it starts at the approved default position.
- [ ] `US-043-AC3` Given that the saved position is no longer valid because content changed, when I resume, then the system returns me to a valid position and explains the adjustment.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Resume granularity is TBD (OQ-017).

## E. Implementation Tasks

In this order:

1. **Backend:** `lesson_progress`, progress read and write, idempotent batch sync with the D-14 conflict rule.
2. **Android:** Room progress plus outbox; sync worker; completion action; progress screen; resume offer.
3. Position by block ID and version; on changed content, fall back to the nearest valid block and tell the learner.
4. Unsynced indicator.

## F. Technical Requirements

- A completion is shown only after a durable save. Offline, show it as saved on this device and pending sync; if even the local save fails, show an error and no completion.
- Totals count currently published lessons; retired lessons do not produce inconsistent percentages.
- Server time or monotonic version decides ordering; do not trust a skewed device clock blindly.
- Publish `LessonCompleted` for rewards and analytics.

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

- Two-device conflict cases, duplicate sync, offline then online, failed save, changed content on resume, no-progress empty state, another user’s data inaccessible.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-040-AC1 | | | |
| US-040-AC2 | | | |
| US-040-AC3 | | | |
| US-041-AC1 | | | |
| US-041-AC2 | | | |
| US-041-AC3 | | | |
| US-042-AC1 | | | |
| US-042-AC2 | | | |
| US-042-AC3 | | | |
| US-043-AC1 | | | |
| US-043-AC2 | | | |
| US-043-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`ProgressRepository`, `LessonCompleted` domain event, progress summary.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
