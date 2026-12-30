# 17 — EP-07: Human Recitation Audio Player

**Stories:** US-024, US-025, US-026, US-027  
**Depends on prompts:** 15, 16  
**Decision status:** D-12 is APPROVED in file 02 on 2026-12-30. D-11 recording identities and rights evidence remain pending.

D-12 specifies AAC-LC/M4A, mono, 128 kbps, maximum 10 MB per asset and one delivery rendition. Validate an actual converted sample before release for preserved clarity/recitation; flag oversize audio for review and never silently degrade quality. D-11 identities and rights evidence are not supplied by this technical format approval.

## A. Agent Role
You are the senior full-stack engineer who owns EP-07 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners play approved human recordings for verse examples, see approved reciter names and never hear synthetic recitation.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Uses audio assets, the publish check registry and audio focus. Traces FR-025 to FR-029, NFR-005, NFR-023.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 15, 16.

## D. Scope

### US-024 — Play the Human Recitation for an Example

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-019, US-022

> As a registered learner, I want to play the authentic human recitation associated with a Qur’anic example, so that I can hear the correct application of the Tajweed rule.

**Functional requirements**

- **FR-025** (Must Have): The system shall provide authentic human recitation recordings associated with approved Qur’anic examples. *Verification:* Recording metadata maps to verified lesson/verse.
- **FR-028** (Must Have): The system shall provide audio playback controls for human recitation. *Verification:* Playback can be started and stopped.

**Acceptance criteria**

- [ ] `US-024-AC1` Given that an approved example has an associated recording, when I press play, then the recording starts through the device audio output.
- [ ] `US-024-AC2` Given that playback is active, when I press stop or pause according to the available controls, then playback responds accordingly.
- [ ] `US-024-AC3` Given that the recording is unavailable or withdrawn, when I press play, then the system shows a clear failure state and does not play a substitute synthetic voice.

**Business rules and quality constraints**

- **BR-002**: Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only.
- **NFR-005** (Recitation authenticity): Qur’anic recitation audio shall be sourced from authentic human recordings approved for use.

**Backlog notes:** Recording model, identity and rights evidence remain unresolved under D-11 (OQ-013). Delivery format/size are specified by approved D-12; this does not approve a recording or distribution rights.

### US-025 — See the Reciter Identity

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-024

> As a registered learner, I want to see the reciter associated with a recording when that information is approved for display, so that I know whose recitation I am hearing.

**Functional requirements**

- **FR-026** (Should Have): The system shall identify the reciter associated with each recording when that information is available and approved for display. *Verification:* Reciter identity is displayed accurately.

**Acceptance criteria**

- [ ] `US-025-AC1` Given that approved reciter metadata exists, when I view the recording, then the reciter’s approved display name is shown accurately.
- [ ] `US-025-AC2` Given that reciter information is unavailable or not approved for display, when I view the recording, then the system does not invent or infer a reciter identity.
- [ ] `US-025-AC3` Given that a recording is replaced, when I view the example, then the displayed reciter matches the current recording metadata.

**Business rules and quality constraints**

- **NFR-005** (Recitation authenticity): Qur’anic recitation audio shall be sourced from authentic human recordings approved for use.

**Backlog notes:** —

### US-026 — Hear a Variety of Reciters

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-024, US-025

> As a registered learner, I want lessons to draw on a varied set of qualified reciters, so that I can benefit from different approved recitation styles.

**Functional requirements**

- **FR-027** (Should Have): The system shall support a varied set of reciters rather than requiring a single unified reciter. *Verification:* Questionnaire explicitly selected variety; initial count remains TBD.

**Acceptance criteria**

- [ ] `US-026-AC1` Given that approved recordings from more than one reciter are available, when I browse lessons, then the system does not require all examples to use one unified reciter.
- [ ] `US-026-AC2` Given that a recording is displayed, when its reciter metadata exists, then the reciter is identified according to US-025.
- [ ] `US-026-AC3` Given that the reciter roster is not yet approved, when content is published, then no unapproved reciter or recording is presented as available.

**Business rules and quality constraints**

- **NFR-005** (Recitation authenticity): Qur’anic recitation audio shall be sourced from authentic human recordings approved for use.
- **NFR-023** (Content rights): The project shall retain evidence of permission/licensing for recitation audio and third-party educational resources.

**Backlog notes:** Number and identities of reciters are TBD (OQ-013).

### US-027 — Ensure Recitation Is Never Synthesized

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-017, US-024

> As a registered learner, I want all Qur’anic recitation to come from authentic human recordings, so that I am never taught by a generated or simulated voice.

**Functional requirements**

- **FR-029** (Must Have): The system shall not generate, simulate, or synthesize Qur’anic recitation using TTS or generative voice output. *Verification:* No generated recitation is present in the product.

**Acceptance criteria**

- [ ] `US-027-AC1` Given that any Qur’anic recitation is played, when the audio source is resolved, then it is an approved human recording with provenance metadata.
- [ ] `US-027-AC2` Given that a TTS or generative voice capability exists in the application, when Qur’anic content is selected, then the capability cannot be invoked for recitation.
- [ ] `US-027-AC3` Given that an asset lacks human-recitation provenance, when publication is attempted, then the system blocks it.

**Business rules and quality constraints**

- **BR-002**: Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only.
- **NFR-005** (Recitation authenticity): Qur’anic recitation audio shall be sourced from authentic human recordings approved for use.

**Backlog notes:** —

### Inherited criteria you must close

- [ ] `US-003-AC3` (from prompt 06): Given that I sign out while audio is playing, when the session ends, then playback stops and no account data remains visible.

## E. Implementation Tasks

In this order:

1. **Backend:** `GET /audio/{id}/access` returning a short-lived signed URL, size and hash, only for assets referenced by published content and not withdrawn; withdraw action; provenance and rights publish checks.
2. **Android:** `RecitationPlayer` over Media3 with play, pause and stop; per-example controls; reciter label.
3. Publish a `recitationPlaying: StateFlow<Boolean>` signal for ads.
4. Stop on sign-out; stop TTS when recitation starts and the reverse.

## F. Technical Requirements

- One active player. States: idle, loading, playing, paused, buffering, failed.
- Show a reciter only when `display_approved`; otherwise omit. Never infer.
- Failure shows a message. There is **no** fallback source and the module has no dependency on TTS.
- Support any number of reciters; do not hard-code one.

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

- Signed access refused for draft, unreferenced or withdrawn assets.
- Player state transitions, audio focus loss, headphone removal, rapid switching between examples.
- Replaced recording updates the reciter label.
- Architecture test: player module cannot import speech synthesis.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-024-AC1 | | | |
| US-024-AC2 | | | |
| US-024-AC3 | | | |
| US-025-AC1 | | | |
| US-025-AC2 | | | |
| US-025-AC3 | | | |
| US-026-AC1 | | | |
| US-026-AC2 | | | |
| US-026-AC3 | | | |
| US-027-AC1 | | | |
| US-027-AC2 | | | |
| US-027-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`AudioSourceResolver` (remote now, local file in prompt 18), `RecitationPlayer`, playback state signal.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
