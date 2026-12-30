# 16 — EP-05: Text-to-Speech

**Stories:** US-016, US-017, US-018  
**Depends on prompts:** 14, 15  
**Decisions required:** D-08 (file 02)

The owner’s preliminary choice is native Android `TextToSpeech`, a specifically selected and device-tested Arabic voice, and no offline requirement. D-08 is still pending final approval; do not select a voice or claim device-matrix validation before that approval. TTS remains explanation-only and never substitutes for human Qur’anic recitation.

## A. Agent Role
You are the senior full-stack engineer who owns EP-05 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners can listen to eligible Arabic explanation text; Qur’anic text can never reach the speech engine.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-017 to FR-019, NFR-004, BR-002. SRS names this a principal risk, so defend in layers.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 14, 15.

## D. Scope

### US-016 — Listen to an Educational Explanation

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-011

> As a registered learner, I want to listen to eligible educational explanation text, so that I can follow the lesson when reading is difficult or I prefer audio.

**Functional requirements**

- **FR-017** (Must Have): The system shall provide a TTS control for reading eligible educational explanation text aloud. *Verification:* Selected explanation is spoken.

**Acceptance criteria**

- [ ] `US-016-AC1` Given that a lesson contains eligible explanation text, when I activate the TTS control, then the selected explanation is spoken aloud.
- [ ] `US-016-AC2` Given that TTS is unavailable on my device or service, when I activate the control, then the system explains the unavailability and leaves the text readable.
- [ ] `US-016-AC3` Given that I leave the lesson while TTS is speaking, when the screen closes, then TTS stops.

**Business rules and quality constraints**

- **BR-002**: Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only.
- **NFR-004** (TTS boundary): The TTS subsystem shall accept only eligible educational explanation text and shall exclude Qur’anic text.

**Backlog notes:** TTS provider and language/voice limitations are TBD (OQ-010).

### US-017 — Prevent TTS from Reading Qur’anic Text

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-013, US-016

> As a registered learner, I want the application to prevent text-to-speech from reading Qur’anic text, so that recitation is never represented by a synthetic voice.

**Functional requirements**

- **FR-018** (Must Have): The system shall exclude Qur’anic verse text and recitation content from TTS input. *Verification:* TTS cannot be invoked on Qur’anic text.

**Acceptance criteria**

- [ ] `US-017-AC1` Given that a Qur’anic verse is displayed, when I attempt to invoke TTS on it, then no TTS control is available for that content.
- [ ] `US-017-AC2` Given that eligible explanation and Qur’anic text appear in the same lesson, when TTS reads the explanation, then it does not continue into the Qur’anic text.
- [ ] `US-017-AC3` Given that content is incorrectly tagged, when TTS input is assembled, then the system excludes known Qur’anic content types and records the exclusion for testing.

**Business rules and quality constraints**

- **BR-002**: Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only.
- **NFR-004** (TTS boundary): The TTS subsystem shall accept only eligible educational explanation text and shall exclude Qur’anic text.

**Backlog notes:** —

### US-018 — Control Explanation Playback

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-016

> As a registered learner, I want play and stop controls for explanation audio, so that I can control when the spoken explanation starts and ends.

**Functional requirements**

- **FR-019** (Should Have): The system shall provide playback controls appropriate to the selected TTS capability. *Verification:* Play/stop behavior verified; additional controls TBD.

**Acceptance criteria**

- [ ] `US-018-AC1` Given that TTS is speaking, when I press stop, then playback stops promptly and the control returns to a playable state.
- [ ] `US-018-AC2` Given that TTS has stopped, when I press play again, then the approved explanation is spoken from the supported starting point.
- [ ] `US-018-AC3` Given that TTS playback fails, when the failure is detected, then the system shows an error and does not leave the control in a playing state.

**Business rules and quality constraints**

- **NFR-004** (TTS boundary): The TTS subsystem shall accept only eligible educational explanation text and shall exclude Qur’anic text.

**Backlog notes:** Additional controls such as pause, speed, or seek are TBD (OQ-010).

## E. Implementation Tasks

In this order:

1. `core:audio`: `ExplanationSpeaker.speak(List<ExplanationText>)` over Android TextToSpeech.
2. Input assembler with an allowlist of block types.
3. Second defence: exclude content detected as Qur’anic (ornate brackets, Qur’an-specific annotation marks, or any match against verses present in the lesson) and record the exclusion.
4. Authoring side: validator warns authors when explanation text contains quoted verse text, and blocks submission so it is moved to a verse reference.
5. Play and stop controls; unavailable-voice handling; stop on leaving, backgrounding, sign-out and when recitation starts.

## F. Technical Requirements

- Only the assembler may call the engine; add a lint or architecture test that forbids other imports of `TextToSpeech`.
- Control state follows engine callbacks, never optimism.
- No pause, speed or seek unless D-08 adds them.
- A text scan is a safety net; the primary guarantee is typed content.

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

- A fake engine captures all input: assert no verse substring is ever passed, including mistagged and embedded quotations.
- Engine missing, language unsupported, mid-speech error, rapid play and stop.
- Real-device check of Arabic voice quality, recorded as manual evidence.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-016-AC1 | | | |
| US-016-AC2 | | | |
| US-016-AC3 | | | |
| US-017-AC1 | | | |
| US-017-AC2 | | | |
| US-017-AC3 | | | |
| US-018-AC1 | | | |
| US-018-AC2 | | | |
| US-018-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`ExplanationSpeaker` and an audio focus coordinator that recitation playback must use.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
