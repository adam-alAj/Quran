# 24 — EP-21: Advertisement Management

**Stories:** US-059, US-060, US-061  
**Depends on prompts:** 15, 17, 06  
**Decisions required:** D-20, D-25 (file 02)

The owner’s preliminary D-20 choice is contextual banners on approved curriculum/list screens only, no interstitials or pre-roll. D-25 preliminarily names adults as the audience. Neither choice is final approval; privacy/legal approval remains required before ad collection or serving.

## A. Agent Role
You are the senior full-stack engineer who owns EP-21 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Ads appear only in designated areas, never during recitation and never over Qur’anic content, and the app works fully without them.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-059 to FR-061, BR-006, BR-010, NFR-007. Uses `recitationPlaying`.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 15, 17, 06.

## D. Scope

### US-059 — Display Non-Disruptive Advertisements

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As a learner using the free application, I want advertisements to appear only in designated non-disruptive areas, so that they do not interfere with learning.

**Functional requirements**

- **FR-059** (Must Have): The system shall support advertisement display in designated non-disruptive interface areas. *Verification:* Ads do not obstruct core learning content.

**Acceptance criteria**

- [ ] `US-059-AC1` Given that an advertisement is available, when I use a designated non-learning screen area, then the ad may be displayed without covering core learning content.
- [ ] `US-059-AC2` Given that I am reading lesson content, when an ad is displayed, then it does not obstruct the explanation or navigation controls.
- [ ] `US-059-AC3` Given that no ad is available or the ad service fails, when I use the application, then learning remains fully usable without an error state.

**Business rules and quality constraints**

- **BR-006**: Advertisements must not interrupt recitation or cover Qur’anic text.
- **BR-010**: The initial business model is free and advertisement-supported; subscriptions are not in the MVP brief.

**Backlog notes:** Ad formats, provider, and consent are TBD (OQ-023).

### US-060 — Suppress Ads During Recitation

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-024, US-059

> As a registered learner, I want advertisements suppressed while Qur’anic recitation is playing, so that nothing interrupts the recitation.

**Functional requirements**

- **FR-060** (Must Have): The system shall suppress or avoid advertisements during Qur’anic recitation playback. *Verification:* No ad interrupts recitation.

**Acceptance criteria**

- [ ] `US-060-AC1` Given that human recitation playback is active, when an ad would otherwise be shown, then the system suppresses or avoids the ad for the duration of playback.
- [ ] `US-060-AC2` Given that recitation playback ends, when I continue using the application, then ads may resume only in designated areas under the approved policy.
- [ ] `US-060-AC3` Given that an ad is already visible when recitation starts, when playback begins, then the ad must not interrupt or overlay the recitation experience.

**Business rules and quality constraints**

- **BR-006**: Advertisements must not interrupt recitation or cover Qur’anic text.

**Backlog notes:** Whether pre-roll ads are permitted before recitation is TBD (OQ-023).

### US-061 — Keep Ads Away from Qur’anic Text

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-021, US-059

> As a registered learner, I want advertisements never to cover Qur’anic text or its Tajweed highlighting, so that the sacred text remains fully visible and unobstructed.

**Functional requirements**

- **FR-061** (Must Have): The system shall ensure advertisements do not cover Qur’anic text or its Tajweed highlighting. *Verification:* Verse text remains unobstructed.

**Acceptance criteria**

- [ ] `US-061-AC1` Given that Qur’anic text and Tajweed highlighting are displayed, when an ad is rendered, then no part of the ad covers the verse text or highlight.
- [ ] `US-061-AC2` Given that the screen size changes or the device rotates, when the layout updates, then the ad placement still does not overlap Qur’anic content.
- [ ] `US-061-AC3` Given that an ad would require covering Qur’anic text, when placement is evaluated, then the ad is not shown in that location.

**Business rules and quality constraints**

- **BR-006**: Advertisements must not interrupt recitation or cover Qur’anic text.

**Backlog notes:** —

## E. Implementation Tasks

In this order:

1. `AdProvider` interface and the approved SDK adapter.
2. A single `AdSlot` composable and a placement allowlist by route.
3. Policy engine: route allowed, not playing, consent state satisfied.
4. Consent flow required by D-20 and D-25; test ad unit IDs outside production; real IDs injected at build time.

## F. Technical Requirements

- Default deny: a screen with verses is never on the allowlist.
- Slots reserve layout space; no overlays, floating or full-screen formats.
- When playback starts, hide and remove any visible ad before audio begins; stop ad audio and video.
- No pre-roll unless D-20 approves it.
- SDK failure or offline collapses the slot silently.
- If children are in the audience, configure child-directed ad treatment per D-25 before enabling ads.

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

- Policy unit tests for every route and state; UI bounds tests on phone, tablet and rotation; playback starting with ad visible; SDK failure.
- Manual device pass recorded with screenshots.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-059-AC1 | | | |
| US-059-AC2 | | | |
| US-059-AC3 | | | |
| US-060-AC1 | | | |
| US-060-AC2 | | | |
| US-060-AC3 | | | |
| US-061-AC1 | | | |
| US-061-AC2 | | | |
| US-061-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Placement allowlist and its test. New screens have no ads unless added deliberately.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
