# 07 — EP-02: User Profile and Preferences

**Stories:** US-005, US-006  
**Depends on prompts:** 06  
**Decisions required:** D-03, D-04 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-02 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
A signed-in learner can view the approved profile fields and manage only the supported preferences.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Uses EP-01 sessions and the `user_profiles` table. Traces FR-005, FR-006, NFR-009, NFR-010.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 06.

## D. Scope

### US-005 — View My Learner Profile

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-002

> As a registered learner, I want to view the profile associated with my account, so that I can confirm the account information the application holds about me.

**Functional requirements**

- **FR-005** (Should Have): The system shall maintain a learner profile associated with the learner account. *Verification:* Profile data fields TBD.

**Acceptance criteria**

- [ ] `US-005-AC1` Given that I am signed in, when I open my profile, then the system displays the profile fields approved for V1.
- [ ] `US-005-AC2` Given that my profile has not been completed, when I open it, then the system shows which supported fields are empty without inventing defaults.
- [ ] `US-005-AC3` Given that I am signed out, when I attempt to open a profile, then access is denied.

**Business rules and quality constraints**

- **NFR-009** (Privacy): The system shall collect only data required for the approved product functions and shall document its data practices.

**Backlog notes:** Profile field set is TBD (OQ-004).

### US-006 — Manage Supported Learning Preferences

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-005

> As a registered learner, I want to manage the learning preferences supported in V1, so that the learning experience reflects my approved choices.

**Functional requirements**

- **FR-006** (Could Have): The system shall allow a learner to manage supported learning preferences. *Verification:* Preference set TBD; no unsupported preferences assumed.

**Acceptance criteria**

- [ ] `US-006-AC1` Given that supported preferences are configured, when I open preference settings, then only those preferences are displayed.
- [ ] `US-006-AC2` Given that I change a preference and save, when I return to the setting, then the saved value is shown.
- [ ] `US-006-AC3` Given that I submit an unsupported or invalid value, when I save, then the system rejects it and preserves the last valid value.

**Business rules and quality constraints**

- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Preference set is TBD; no preferences should be invented (OQ-005).

## E. Implementation Tasks

In this order:

1. **Backend:** `GET/PATCH /me/profile` and `/me/preferences`; a server-side preference registry (key, type, allowed values, default) that may legitimately be empty.
2. **Android:** profile screen; settings screen rendered from the registry.
3. **Editing:** provide editing only for fields D-03 marks editable.
4. Create the settings or “About” entry point that the disclaimer will use.

## F. Technical Requirements

- Unknown keys and invalid values are rejected with `VALIDATION_FAILED`; the last valid value remains.
- A learner can only address their own record; the user ID comes from the token, never the request.
- Empty fields show as empty. Invent no preference (no theme, speed or notification settings unless approved). If D-04 approves none, show an honest empty state and verify US-006 with a test-only registry entry.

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

- API: own-record isolation, unauthenticated 401, invalid value preserves previous value.
- UI: empty profile, saved value persists after restart, RTL and large font.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [x] Every story’s criteria pass, except listed deferrals.
- [x] Inherited criteria are closed.
- [x] Full build, lint, type check and tests pass.
- [x] Required decisions are recorded as APPROVED.
- [x] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-005-AC1 | `UserProfileService`, `UsersController`, `ProfileScreen`, `ProfileViewModel` | PostgreSQL E2E verified the authenticated profile response. `ProfileScreenTest.US_005_AC1_US_005_AC2_emptyProfileShowsEmptyNameAndReadOnlyEmailInRtlAtLargeFont` passed on SM-A217F API 31. | PASSED |
| US-005-AC2 | Profile response preserves nullable `displayName`; profile screen renders empty state without a default. | Backend service and Android ViewModel tests passed. The same Compose test passed with RTL and 2× font scale and asserted the empty-name helper after scrolling it into view. | PASSED |
| US-005-AC3 | `UsersController` learner permission guard and authenticated current-user decorator. | PostgreSQL E2E passed unauthenticated 401 and ADMIN 403 profile access checks. | PASSED |
| US-006-AC1 | `PreferenceRegistry` and registry-driven Android settings screen. Production registry is intentionally empty under D-04. | `ProfileScreenTest.US_006_AC1_emptyPreferencesShowsHonestEmptyState` and `US_006_AC1_testOnlyRegistryEntryShowsOnlyItsConfiguredValues` both passed on SM-A217F API 31; registry/ViewModel tests and preference API E2E passed. | PASSED |
| US-006-AC2 | `UserProfileService.patchPreferences` persists values to existing profile JSON; Android repository/ViewModel reload. | PostgreSQL E2E saved and reread the registered value; Android ViewModel reload unit test passed. | PASSED |
| US-006-AC3 | Server-side registry validation rejects unsupported keys/values before persistence. | PostgreSQL E2E rejected invalid and unknown preference values and confirmed the prior valid value remained. | PASSED |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Preference registry and profile screen are available. Later Epics add a preference only with an approved decision.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
