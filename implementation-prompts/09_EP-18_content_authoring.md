# 09 — EP-18: Educational Content Creation and Editing

**Stories:** US-051, US-052  
**Depends on prompts:** 08  
**Decisions required:** D-06, D-12, D-18, D-28, D-30 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-18 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Content managers can create, edit, order and retire the curriculum and attach verses, annotations, audio and resources, all saved as audited Draft versions.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Uses the versioned content model and highlight contract in file 01 §5. Traces FR-007, FR-051, FR-052, NFR-022, NFR-023. Workflow transitions are added in prompt 10; here everything stays `DRAFT`.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 08.

## D. Scope

### US-051 — Manage Stages, Topics, and Lessons

- **Role:** Content Manager
- **Priority:** Must Have
- **Backlog dependencies:** US-050

> As a content manager, I want to create, edit, organize, and retire stages, topics, and lessons, so that the curriculum reflects the approved educational plan.

**Functional requirements**

- **FR-051** (Must Have): The system shall allow authorized content managers to create, edit, organize, and retire stages, topics, and lessons. *Verification:* Changes are persisted with audit metadata.

**Acceptance criteria**

- [ ] `US-051-AC1` Given that I have content management permission, when I create a stage, topic, or lesson, then the item is saved with its approved sequence and metadata.
- [ ] `US-051-AC2` Given that I edit an existing curriculum item, when I save, then the change is persisted with audit metadata identifying me and the time.
- [ ] `US-051-AC3` Given that I retire an item, when learners next retrieve the curriculum, then it is no longer presented as available published content.
- [ ] `US-051-AC4` Given that I lack the required permission, when I attempt a management action, then the system denies it.

**Business rules and quality constraints**

- **NFR-022** (Auditability): Content approval and publication actions shall be attributable to authorized users.

**Backlog notes:** Curriculum source and approval workflow details are TBD (OQ-006).

### US-052 — Manage Qur’anic Examples and Annotations

- **Role:** Content Manager
- **Priority:** Must Have
- **Backlog dependencies:** US-051

> As a content manager, I want to manage Qur’anic examples, verse references, annotations, audio assets, and educational resources, so that each lesson contains complete and correctly associated material.

**Functional requirements**

- **FR-052** (Must Have): The system shall allow content managers to manage Qur’anic examples, verse references, annotations, audio assets, and educational resources. *Verification:* Assets and metadata are associated with relevant content.

**Acceptance criteria**

- [ ] `US-052-AC1` Given that I am editing a lesson, when I add a Qur’anic example, then I can associate its verified Surah and verse reference.
- [ ] `US-052-AC2` Given that I add a Tajweed annotation, when I save it, then the annotated span and Tajweed rule association are stored with the example.
- [ ] `US-052-AC3` Given that I attach audio or an external resource, when I save, then the asset metadata and lesson association are persisted.
- [ ] `US-052-AC4` Given that required verification metadata is missing, when I attempt to submit the content for review, then the system blocks submission and identifies the missing fields.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.
- **NFR-023** (Content rights): The project shall retain evidence of permission/licensing for recitation audio and third-party educational resources.

**Backlog notes:** Asset formats and required metadata are TBD (OQ-014, OQ-021).

### Criteria deferred from this prompt

Build the part possible now, record `DEFERRED`, and close later.

| Criterion | Closed in prompt |
|---|---|
| US-051-AC3 | 12 |
| US-052-AC4 | 10 |

## E. Implementation Tasks

In this order:

1. **Database:** migrations for content items and versions, quran source and verses, reciters, audio assets.
2. **Verse import:** define a canonical import format and an idempotent command (plus a source-specific adapter once D-09 names the source; until then `AWAITING CONTENT`) that verifies the source checksum and per-verse hashes, and refuses to overwrite an imported source. Test it with synthetic data only.
3. **Backend:** CRUD for items and draft versions with per-type payload schema validation and optimistic locking; retire; audio upload to private storage with server-computed SHA-256, size and duration and verified MIME type; resource management.
4. **Admin web:** curriculum tree with ordering; lesson block editor (explanation, definition, conditions, types, examples, common mistakes, objectives); verse picker (select, never type); span annotation tool; rule, reciter and audio screens; external resources.
5. **Completeness validator** returning a list of missing D-18 fields; reused at submission.
6. **Per D-30:** editors for Tajweed rules, dictionary entries and the disclaimer on the same item/version model.

## F. Technical Requirements

- Every create, edit, reorder, retire and upload writes an audit record with actor and time.
- Audio files are immutable; replacing means a new asset. `provenance_type` accepts only human recording, with source and rights reference.
- Resource URLs must be `https`.
- Annotation offsets follow the code point and grapheme rules; publish shared test vectors in `docs/contracts/highlight-vectors.json`.
- Retired items disappear from the learner catalog (D-28) but keep history.
- Concurrent edits return 409 rather than overwrite.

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

- API: permission negatives, schema validation, stale `lock_version`, invalid span, mid-cluster span, missing verse, oversized or wrong-type upload.
- Integrity: import round-trip is byte-identical for combining marks; no normalization.
- Playwright: build a full lesson; reload and confirm persistence and order.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-051-AC1 | | | |
| US-051-AC2 | | | |
| US-051-AC3 | | | |
| US-051-AC4 | | | |
| US-052-AC1 | | | |
| US-052-AC2 | | | |
| US-052-AC3 | | | |
| US-052-AC4 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Content items, draft versions, payload schemas, completeness validator, verse and audio registries. Workflow and publication must not change payload shape without a migration.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
