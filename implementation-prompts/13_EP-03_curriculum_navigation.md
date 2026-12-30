# 13 — EP-03: Learning Curriculum and Navigation

**Stories:** US-007, US-008, US-009, US-010, US-064  
**Depends on prompts:** 12, 06  
**Decisions required:** D-10 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-03 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners browse the published stages, topics and lessons in approved order, in a correct Arabic RTL interface that identifies Hafs ʿan ʿAsim.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Consumes the catalog from prompt 12. Traces FR-007 to FR-011, NFR-001, BR-001. The RTL base and design system come from prompt 04.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 12, 06.

## D. Scope

### US-007 — Browse Learning Stages and Topics

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As a registered learner, I want to browse the published learning stages and their topics, so that I can understand the curriculum and choose where to study.

**Functional requirements**

- **FR-008** (Must Have): The system shall present the available learning stages and their topics. *Verification:* Learner can browse the curriculum.
- **FR-007** (Must Have): The system shall organize the curriculum into ordered learning stages, topics, and individual lessons. *Verification:* Published hierarchy is visible to learners.

**Acceptance criteria**

- [x] `US-007-AC1` Given that published curriculum exists, when I open the curriculum, then stages are listed in their approved order with their topics.
- [x] `US-007-AC2` Given that a stage contains topics, when I select it, then the system shows only topics belonging to that stage.
- [x] `US-007-AC3` Given that no published content is available, when I open the curriculum, then the system shows an explanatory empty state rather than an error.
- [x] `US-007-AC4` Given that I am offline and no curriculum has been downloaded, when I open the curriculum, then the system explains that published content requires a connection.

**Business rules and quality constraints**

- **BR-001**: The initial release supports Hafs ‘an ‘Asim only.
- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Curriculum source and ordering are unresolved (OQ-006).

### US-008 — View Lessons Within a Topic

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-007

> As a registered learner, I want to view the lessons in a topic with their availability status, so that I can identify what I can study next.

**Functional requirements**

- **FR-009** (Must Have): The system shall display each lesson’s title, learning material, and availability status. *Verification:* Lesson metadata and access state are shown.

**Acceptance criteria**

- [x] `US-008-AC1` Given that I open a topic, when lessons are retrieved, then each lesson shows its title and availability status.
- [x] `US-008-AC2` Given that a lesson is unavailable, when I view it in the list, then the reason for unavailability is communicated without exposing restricted content.
- [ ] `US-008-AC3` (DEFERRED) Given that a lesson is available, when I select it, then the system opens the lesson detail screen.
- [x] `US-008-AC4` Given that lesson metadata fails to load, when I open the topic, then the system shows a retry action and does not display stale content as current.

**Business rules and quality constraints**

- **BR-004**: Only Approved content may transition to Published.

**Backlog notes:** —

### US-009 — Follow a Progressive Curriculum

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-007

> As a registered learner, I want the curriculum to progress from Arabic letters and pronunciation foundations to Tajweed topics, so that I can build knowledge in a pedagogically sound order.

**Functional requirements**

- **FR-010** (Must Have): The system shall support a progressive curriculum beginning with Arabic letters/pronunciation foundations and continuing to Tajweed topics. *Verification:* Curriculum ordering is approved by qualified reviewers.

**Acceptance criteria**

- [x] `US-009-AC1` Given that the curriculum is published, when I browse it, then the approved sequence begins with Arabic letters and pronunciation foundations before advanced Tajweed topics.
- [x] `US-009-AC2` Given that a stage or topic has an approved sequence value, when it is displayed, then the system respects that order.
- [x] `US-009-AC3` Given that curriculum ordering has not been approved, when content is published, then the system must not present an unapproved order as final.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Ordering approach requires reviewer confirmation (OQ-006).

### US-010 — Identify the Supported Riwāyah

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-007

> As a registered learner, I want the application to identify Hafs ʿan ʿAsim as the supported riwāyah, so that I know which recitation transmission the lessons follow.

**Functional requirements**

- **FR-011** (Must Have): The system shall identify the supported riwāyah as Hafs ‘an ‘Asim in the initial release. *Verification:* No other riwāyah is represented as supported in MVP.

**Acceptance criteria**

- [x] `US-010-AC1` Given that I view curriculum or lesson reference information, when the riwāyah is shown, then it is identified as Hafs ʿan ʿAsim.
- [ ] `US-010-AC2` (DEFERRED) Given that I use any V1 learning screen, when recitation or Qur’anic references are presented, then no other riwāyah is represented as supported.
- [x] `US-010-AC3` Given that future riwāyāt are referenced in product information, when displayed, then they are clearly marked as outside V1.

**Business rules and quality constraints**

- **BR-001**: The initial release supports Hafs ‘an ‘Asim only.

**Backlog notes:** —

### US-064 — Use the Application in Arabic Right-to-Left Layout

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** None

> As an Arabic-speaking learner, I want the interface to render in Arabic with a correct right-to-left layout, so that navigation and reading feel natural and correct.

**Functional requirements**

- **NFR-001** (Arabic RTL rendering): The system shall render Arabic interface content in right-to-left direction with correct text shaping on supported Android devices.

**Acceptance criteria**

- [x] `US-064-AC1` Given that I open a learner screen, when it is displayed, then Arabic content uses right-to-left direction and correct character shaping.
- [x] `US-064-AC2` Given that text includes numbers, references, or mixed content, when it is rendered, then the approved bidirectional layout remains readable.
- [x] `US-064-AC3` Given that my device uses a supported configuration, when I change text size, then Arabic text and diacritics remain legible and unclipped.

**Business rules and quality constraints**

- **NFR-001** (Arabic RTL rendering): The system shall render Arabic interface content in right-to-left direction with correct text shaping on supported Android devices.
- **NFR-002** (Qur’anic diacritics integrity): The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering.

**Backlog notes:** Minimum Android version and device matrix are TBD (OQ-012).

### Criteria deferred from this prompt

Build the part possible now, record `DEFERRED`, and close later.

| Criterion | Closed in prompt |
|---|---|
| US-008-AC3 | 14 |
| US-010-AC2 | 29 |

## E. Implementation Tasks

In this order:

1. **Android:** curriculum, stage/topic and lesson-list screens with loading, empty, offline, error and retry states.
2. Availability status with reason (for example unavailable or withdrawn). Do not implement locking.
3. Riwāyah label on curriculum and lesson reference areas.
4. RTL and bidirectional review of all screens built so far; text scaling.
5. Define the lesson route and a `LessonAvailability` model.

## F. Technical Requirements

- Order strictly by server position; never sort by title.
- Metadata not confirmed fresh must not be shown as current: cache only with an ETag revalidation, otherwise show retry.
- Isolate numbers and Latin fragments inside Arabic text.
- The pedagogical order itself is approved content (D-05); do not seed an order of your own.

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

- Compose UI tests: ordering, empty catalog, offline with no downloads, retry, unavailable lesson cannot open, 200% font, RTL mirroring.
- Contract test against OpenAPI.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [x] Every story’s criteria pass, except listed deferrals.
- [x] Inherited criteria are closed (no inherited criteria from Prompt 12/06).
- [x] Full build, lint, type check and tests pass.
- [x] Required decisions are recorded as APPROVED (D-10 APPROVED; D-05 content remains PENDING/AWAITING CONTENT).
- [x] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-007-AC1 | `CurriculumScreen`, `CurriculumApi`, `toUiStages` | `CurriculumScreenTest` ordering test on API 35; `CatalogContractTest` order test | PASS |
| US-007-AC2 | `StageTopicsScreen`, stage route | `CurriculumScreenTest.US_007_AC2_stageTopicsShowOnlyTopicsOfTheSelectedStage` | PASS |
| US-007-AC3 | `UiState.Empty`, `StatePanel`, curriculum empty copy | `CurriculumScreenTest.US_007_AC3_emptyPublishedCatalogShowsExplanatoryEmptyStateNotAnError` | PASS |
| US-007-AC4 | `UiState.Offline`, repository IOException mapping, retry | `CurriculumViewModelTest` offline case; `CurriculumScreenTest.US_007_AC4_offlineWithoutDownloadsExplainsConnectionRequirementAndRetries` | PASS |
| US-008-AC1 | `TopicLessonsScreen`, `LessonRow` title/availability | `CurriculumScreenTest.US_008_AC1_US_008_AC2_US_010_AC1_US_064_AC2_lessonListShowsStatusAndUnavailableCannotOpen` | PASS |
| US-008-AC2 | Unavailable reasons; non-clickable row; no restricted content | `CurriculumScreenTest.US_008_AC2_unavailableLessonShowsReasonWithoutRestrictedContent` and lesson-list test | PASS |
| US-008-AC3 | Lesson route shell only; detail screens are Prompt 14 | `LearnerRoutesTest.US_008_AC3_lessonRouteUsesIdPattern` | DEFERRED -> 14 |
| US-008-AC4 | Error state, retry, ETag cache only on 304, no stale fallback | `CurriculumScreenTest.US_008_AC4_lessonLoadFailureShowsRetryAndNoStaleLessons`; `CurriculumRepositoryTest` (4) | PASS |
| US-009-AC1 | Position-only order from server; no seeded order | `CurriculumScreenTest` ordering test with synthetic fixtures; D-05 content AWAITING CONTENT | PASS (engineering; D-05 AWAITING CONTENT) |
| US-009-AC2 | Position ordering in mappers and UI | `CatalogContractTest.serverOrderIsPreservedEvenWhenTitlesAreNotAlphabetical`; Compose ordering assertion | PASS |
| US-009-AC3 | No seeded order; empty state for no published content | `CurriculumScreenTest.US_007_AC3...`; D-05 PENDING so no real order is published | PASS (no unapproved order; D-05 AWAITING CONTENT) |
| US-010-AC1 | `RiwayahLabel` in curriculum, stage/topics, lesson list and lesson route shell | `CurriculumScreenTest` label assertions; `LessonRouteScreen` label | PASS |
| US-010-AC2 | Full V1 learning-screen sweep deferred to Prompt 29 | Prompt deferral | DEFERRED -> 29 |
| US-010-AC3 | `curriculum_riwayah_note` says other riwāyāt are outside V1 | `CurriculumScreenTest` note assertion | PASS |
| US-064-AC1 | RTL screens and `LayoutDirection.Rtl`; Arabic shaping via Compose | `CurriculumScreenTest` RTL ordering test asserted RTL text layout | PASS |
| US-064-AC2 | `isolateBidi` around counts and profile email | `BidiTextTest` (2); Compose lesson count assertion with FSI/PDI | PASS |
| US-064-AC3 | 200% font tests on curriculum and lesson list with scroll and line checks | Two `US_064_AC3_*` Compose tests passed on API 35 emulator; visual check at 2x showed unclipped Arabic | PASS |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Navigation graph, lesson route `lesson/{id}`, availability model, shared state components.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.


### Prompt 13 completion note

Implemented on Android only: `feature/curriculum` screens, Retrofit catalog client with ETag cache, availability model, RTL/bidi helpers, navigation routes, and Compose/JVM tests. Commands: Android unit tests (curriculum 18, designsystem 2, app 2, auth 12, profile 3), `:app:assembleDebug`, `:app:compileDebugAndroidTestKotlin`, `ktlintCheck`, `detekt`, and connected `CurriculumScreenTest` 9/9 on API 35 emulator `qrl-ep03` passed; root `format:check`, `lint`, `typecheck`, `build`, `npm test`, backend E2E (6 files, 37 tests) and admin-web E2E (8 tests) passed. Known limitations: D-05 content is AWAITING CONTENT and no curriculum order is seeded; device matrix beyond API 35 emulator not run in this prompt; US-008-AC3 -> 14, US-010-AC2 -> 29. No backend contract or `.env.example` change. Handoff interfaces: `LearnerRoutes`, lesson route `lesson/{lessonId}`, `LessonAvailability`, and shared `StatePanel`/`StateMessages`.
