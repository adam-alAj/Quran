# 15 — EP-06: Quranic Verses and Tajweed Visualization

**Stories:** US-019, US-020, US-021, US-022, US-023  
**Depends on prompts:** 14  
**Decisions required:** D-10, D-29 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-06 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Approved verses render with every mark intact, with Surah and verse references and exact Tajweed highlighting linked to the right explanation.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Uses imported verses, payload annotations and `docs/contracts/highlight-vectors.json`. Traces FR-020 to FR-024, NFR-002, NFR-003, BR-001, BR-003. **Read file 00 §5 first.**

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 14.

## D. Scope

### US-019 — View Fully Vocalized Qur’anic Examples

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-011

> As a registered learner, I want to see approved Qur’anic examples with complete diacritical marks, so that I can study the exact written form of the verse.

**Functional requirements**

- **FR-020** (Must Have): The system shall display approved Qur’anic examples with complete diacritical marks. *Verification:* Displayed text matches the verified source.

**Acceptance criteria**

- [ ] `US-019-AC1` Given that an approved lesson contains a Qur’anic example, when I view it, then the verse text is displayed with its complete approved diacritics.
- [ ] `US-019-AC2` Given that the verse contains Qur’anic marks, when it is rendered, then no mark is clipped, omitted, or reordered.
- [ ] `US-019-AC3` Given that the verified text cannot be retrieved, when I open the example, then the system does not display an unverified substitute.

**Business rules and quality constraints**

- **BR-001**: The initial release supports Hafs ‘an ‘Asim only.
- **NFR-002** (Qur’anic diacritics integrity): The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering.
- **NFR-003** (Qur’anic text accuracy): Published Qur’anic text shall match its verified authoritative source and approved reference metadata.

**Backlog notes:** Qur’anic text source and controlled editorial process are TBD (OQ-011).

### US-020 — See Surah Name and Verse Number

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-019

> As a registered learner, I want each Qur’anic example to show its Surah name and verse number, so that I can locate and verify the reference.

**Functional requirements**

- **FR-021** (Must Have): The system shall associate each Qur’anic example with its Surah name and verse number. *Verification:* Reference metadata is visible.

**Acceptance criteria**

- [ ] `US-020-AC1` Given that a Qur’anic example is displayed, when its metadata is available, then the approved Surah name and verse number are visible.
- [ ] `US-020-AC2` Given that an example spans a verse range, when the reference is displayed, then the approved range is shown without inventing missing boundaries.
- [ ] `US-020-AC3` Given that reference metadata is missing or invalid, when the example is retrieved, then the system blocks display of the example and flags the content issue.

**Business rules and quality constraints**

- **NFR-003** (Qur’anic text accuracy): Published Qur’anic text shall match its verified authoritative source and approved reference metadata.

**Backlog notes:** —

### US-021 — Identify the Highlighted Tajweed Rule

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-019, US-020

> As a registered learner, I want the exact letter, word, or span for the lesson’s Tajweed rule to be highlighted, so that I can connect the rule to the correct place in the verse.

**Functional requirements**

- **FR-022** (Must Have): The system shall visually highlight the exact letter, word, or text span associated with the lesson’s Tajweed rule. *Verification:* Highlight range matches approved annotation.

**Acceptance criteria**

- [ ] `US-021-AC1` Given that an approved annotation exists for a Qur’anic example, when I view the example, then the annotated letter, word, or span is visually highlighted.
- [ ] `US-021-AC2` Given that the annotation covers a multi-word span, when the verse is rendered, then the highlight follows the approved boundaries without including adjacent unannotated text.
- [ ] `US-021-AC3` Given that an annotation is missing or invalid, when the example is displayed, then no inaccurate highlight is shown and the content issue is logged.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.
- **NFR-002** (Qur’anic diacritics integrity): The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering.

**Backlog notes:** —

### US-022 — Read the Rule Explanation for a Highlight

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-021

> As a registered learner, I want a concise explanation that connects the highlighted text to the relevant Tajweed rule, so that I understand why the highlight matters.

**Functional requirements**

- **FR-023** (Must Have): The system shall display a concise explanation connecting the highlighted text to the relevant rule. *Verification:* Explanation is associated with the correct annotation.

**Acceptance criteria**

- [ ] `US-022-AC1` Given that a highlighted annotation is displayed, when I open or view its explanation, then the explanation identifies the associated Tajweed rule.
- [ ] `US-022-AC2` Given that multiple annotations exist in one example, when I select one, then the explanation shown matches that specific annotation.
- [ ] `US-022-AC3` Given that the approved explanation is unavailable, when I select the highlight, then the system does not display an unapproved or generated explanation.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** —

### US-023 — Preserve Qur’anic Characters and Diacritics

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-019

> As a registered learner, I want Qur’anic characters, diacritics, and their order preserved throughout storage and display, so that the text I study remains authoritative.

**Functional requirements**

- **FR-024** (Must Have): The system shall preserve Qur’anic characters, diacritics, and their correct ordering during storage, retrieval, and rendering. *Verification:* No dropped, reordered, or substituted marks in supported devices.

**Acceptance criteria**

- [ ] `US-023-AC1` Given that approved Qur’anic text is stored, when it is retrieved and rendered on a supported device, then the characters, diacritics, and ordering match the verified source.
- [ ] `US-023-AC2` Given that the device font or layout changes, when the verse is displayed, then marks are not dropped, substituted, or visually overlapped.
- [ ] `US-023-AC3` Given that an integrity comparison fails, when content is about to be published, then the system blocks publication and flags the affected text.

**Business rules and quality constraints**

- **NFR-002** (Qur’anic diacritics integrity): The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering.
- **NFR-003** (Qur’anic text accuracy): Published Qur’anic text shall match its verified authoritative source and approved reference metadata.
- **NFR-010** (Data integrity): Learner progress, favorites, and approved content associations shall be stored and retrieved consistently.

**Backlog notes:** Supported device/font matrix is TBD (OQ-012).

### Inherited criteria you must close

- [ ] `US-013-AC1` (from prompt 14): Given that a lesson contains both explanation and Qur’anic text, when I view the lesson, then the two content roles use clearly different visual treatment and labels.
- [ ] `US-013-AC2` (from prompt 14): Given that I use a screen reader or enlarged text, when content is read or resized, then the distinction between explanation and Qur’anic text remains understandable.

## E. Implementation Tasks

In this order:

1. **Backend:** catalog returns exact verse text, hash, Surah name, verse numbers or range, annotations and rule names; publish checks for integrity, reference completeness and span validity.
2. **Android:** choose with the reviewer a licensed Qur’anic font that covers every code point in the approved source; bundle it.
3. Verse renderer with highlight drawn from layout geometry, without splitting shaping runs.
4. Tappable annotations with a rule explanation sheet; accessible alternative for choosing annotations.
5. Client-side hash verification; on mismatch, show nothing and report a content issue.
6. Font coverage test over the whole imported source.

## F. Technical Requirements

- Convert code point offsets to UTF-16 before layout.
- Missing reference blocks the whole example. Invalid annotation hides that highlight only and logs the issue.
- Verse ranges come from stored verses; never infer boundaries.
- Explanations come from the annotation or rule content; never generate one.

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

- Byte-for-byte round trip: import → database → API → client model.
- Shared highlight vectors on server, web and Android, including supplementary and combining characters.
- Screenshot goldens on the device matrix, with multi-line spans and 200% font, reviewed by a qualified person. Real-verse goldens require imported text; otherwise mark `AWAITING CONTENT`.
- Publication blocked on altered hash.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-019-AC1 | | | |
| US-019-AC2 | | | |
| US-019-AC3 | | | |
| US-020-AC1 | | | |
| US-020-AC2 | | | |
| US-020-AC3 | | | |
| US-021-AC1 | | | |
| US-021-AC2 | | | |
| US-021-AC3 | | | |
| US-022-AC1 | | | |
| US-022-AC2 | | | |
| US-022-AC3 | | | |
| US-023-AC1 | | | |
| US-023-AC2 | | | |
| US-023-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`QuranExample` model and composable, the Qur’anic type that TTS can never accept, and slots for audio controls.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
