# 22 — EP-15: Favorites

**Stories:** US-045, US-046, US-047  
**Depends on prompts:** 20  
**Decisions required:** — (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-15 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners add, remove and list favorite lessons, synchronized with their account.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-045, FR-046, NFR-010.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 20.

## D. Scope

### US-045 — Add a Lesson to Favorites

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As a registered learner, I want to add a lesson to my favorites, so that I can find it quickly for later study.

**Functional requirements**

- **FR-045** (Must Have): The system shall allow a learner to add a lesson to a favorites list. *Verification:* Favorite appears in the learner’s list.

**Acceptance criteria**

- [ ] `US-045-AC1` Given that I am viewing an available lesson, when I choose add to favorites, then the lesson is stored in my favorites list.
- [ ] `US-045-AC2` Given that the lesson is already a favorite, when I view the action, then the system shows its saved state and does not create a duplicate.
- [ ] `US-045-AC3` Given that I am signed out or my session is invalid, when I attempt to favorite a lesson, then the system requires authentication and does not save anonymously.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** —

### US-046 — Remove a Lesson from Favorites

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-045

> As a registered learner, I want to remove a lesson from my favorites, so that my saved list reflects what I currently want to revisit.

**Functional requirements**

- **FR-046** (Must Have): The system shall allow a learner to remove a lesson from favorites. *Verification:* Removed item no longer appears as favorite.

**Acceptance criteria**

- [ ] `US-046-AC1` Given that a lesson is in my favorites, when I choose remove, then the association is deleted.
- [ ] `US-046-AC2` Given that removal succeeds, when I open my favorites list, then the lesson no longer appears.
- [ ] `US-046-AC3` Given that the lesson is no longer published, when I open favorites, then the system handles the unavailable item without breaking the list.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** —

### US-047 — View My Favorites List

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-045, US-046

> As a registered learner, I want to view my favorite lessons in one place, so that I can return to saved material efficiently.

**Functional requirements**

- **FR-045** (Must Have): The system shall allow a learner to add a lesson to a favorites list. *Verification:* Favorite appears in the learner’s list.
- **FR-046** (Must Have): The system shall allow a learner to remove a lesson from favorites. *Verification:* Removed item no longer appears as favorite.

**Acceptance criteria**

- [ ] `US-047-AC1` Given that I have saved favorites, when I open the favorites area, then my saved lessons are listed with their current availability.
- [ ] `US-047-AC2` Given that I have no favorites, when I open the area, then the system shows a clear empty state.
- [ ] `US-047-AC3` Given that a favorite is no longer published, when I view the list, then it is marked unavailable and cannot be opened as live content.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** —

### Inherited criteria you must close

- [ ] `US-002-AC4` (from prompt 06): Given that authentication succeeds, when the session is established, then my saved progress and favorites are retrieved.

## E. Implementation Tasks

In this order:

1. **Backend:** idempotent add, remove and list with availability.
2. **Android:** toggle in the lesson screen; favorites screen; pending state when offline, using the progress outbox.
3. Retrieve favorites and progress on sign-in (closes US-002-AC4).

## F. Technical Requirements

- Unique (user, lesson). Adding requires a valid session.
- Retired or unpublished favorites stay listed as unavailable, cannot open as live content, and can be removed.
- Show pending state until the server confirms; reconcile failures visibly.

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

- Duplicate add, remove missing, unpublished item, expired session, offline toggle then sync, user isolation.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-045-AC1 | | | |
| US-045-AC2 | | | |
| US-045-AC3 | | | |
| US-046-AC1 | | | |
| US-046-AC2 | | | |
| US-046-AC3 | | | |
| US-047-AC1 | | | |
| US-047-AC2 | | | |
| US-047-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`FavoritesRepository`.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
