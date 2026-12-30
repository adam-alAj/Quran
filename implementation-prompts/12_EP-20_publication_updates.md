# 12 — EP-20: Content Publication and Updates

**Stories:** US-056, US-057, US-058  
**Depends on prompts:** 10, 11  
**Decision status:** D-28 is APPROVED in file 02 on 2026-12-30.

Under D-28, ADMIN may temporarily hide/disable published content while preserving version/history/audit; it is not served as Published. Reactivation requires review and approval, without requiring a new version solely for each reactivation. Emit a tombstone on the next successful sync; disconnected devices cannot receive it until reconnect.

## A. Agent Role
You are the senior full-stack engineer who owns EP-20 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Only exact Approved versions can be published, publication is atomic, and learners receive updates without a new app build.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-054, FR-057, BR-004, NFR-018. This creates the learner `catalog` read API used by all later learner Epics.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 10, 11.

## D. Scope

### US-056 — Prevent Publication of Unapproved Content

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-054

> As an ADMIN, I want the system to block publication unless content is Approved, so that learners never receive unverified religious or educational material.

**Functional requirements**

- **FR-054** (Must Have): The system shall prevent publication of content that has not reached the Approved state. *Verification:* Unapproved content is not available to learners.

**Acceptance criteria**

- [x] `US-056-AC1` Given that content is Draft or Under Review, when a user attempts to publish it, then the system blocks publication.
- [x] `US-056-AC2` Given that content is Approved, when an authenticated ADMIN publishes it, then the approved version becomes Published.
- [x] `US-056-AC3` Given that content was changed after approval, when publication is attempted, then the changed version must be reviewed and approved again before publication.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.
- **BR-004**: Only Approved content may transition to Published.

**Backlog notes:** —

### US-057 — Publish Approved Content

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-056

> As an ADMIN, I want to publish an Approved content version, so that learners can access verified material.

**Functional requirements**

- **FR-057** (Must Have): The system shall allow approved content to be published or updated without requiring a new mobile application release. *Verification:* Published content version is served to clients.

**Acceptance criteria**

- [x] `US-057-AC1` Given that a content version is Approved and I am authenticated as ADMIN, when I publish it, then the approved version becomes available to learner clients.
- [x] `US-057-AC2` Given that publication fails because the service is unavailable, when I retry, then the system does not mark the version as published until confirmation succeeds.
- [x] `US-057-AC3` Given that a published version is replaced, when learners retrieve the content, then the newly approved published version is served.

**Business rules and quality constraints**

- **BR-004**: Only Approved content may transition to Published.
- **NFR-018** (Maintainability): Curriculum content and media shall be updateable independently of the mobile application binary.

**Backlog notes:** D-17 assigns publication to ADMIN; no separate publisher role exists.

### US-058 — Update Published Content Without an App Release

- **Role:** ADMIN
- **Priority:** Must Have
- **Backlog dependencies:** US-057

> As an ADMIN, I want approved content updates to be delivered without a mobile app release, so that corrections and improvements reach learners quickly.

**Functional requirements**

- **FR-057** (Must Have): The system shall allow approved content to be published or updated without requiring a new mobile application release. *Verification:* Published content version is served to clients.

**Acceptance criteria**

- [x] `US-058-AC1` Given that an approved update is published, when a connected learner retrieves the content, then the updated version is served without requiring an app-store update.
- [ ] `US-058-AC2` Given that the app binary has not changed, when content is updated, then the learner can access the new approved content. (DEFERRED -> 14)
- [x] `US-058-AC3` Given that an update is not approved, when learners retrieve content, then the prior approved published version remains available.

**Business rules and quality constraints**

- **BR-004**: Only Approved content may transition to Published.
- **NFR-018** (Maintainability): Curriculum content and media shall be updateable independently of the mobile application binary.

**Backlog notes:** —

### Criteria deferred from this prompt

Build the part possible now, record `DEFERRED`, and close later.

| Criterion | Closed in prompt |
|---|---|
| US-058-AC2 | 14 |

### Inherited criteria you must close

- [x] `US-051-AC3` (from prompt 09): Given that I retire an item, when learners next retrieve the curriculum, then it is no longer presented as available published content.

## E. Implementation Tasks

In this order:

1. **Backend:** publish action that rechecks state, recomputes the hash, runs publish checks, then atomically sets `published_version_id`.
2. **Publish check registry:** pluggable checks for verse integrity, human provenance, rights reference, non-withdrawn audio, valid spans, published parent and referenced rules, unique sibling position.
3. **Catalog API:** published-only endpoints for curriculum, topic lessons, lesson detail and disclaimer, with `versionId` and ETags.
4. **Admin web:** publish action for approved versions, clear failure and pending states.

## F. Technical Requirements

- One transaction; a failure leaves the previous published version live. Publish is idempotent, so a retry after a lost response is safe.
- Never mark published in the UI before the server confirms.
- Catalog queries join only through `published_version_id` and exclude retired items and children of retired or unpublished parents.
- Changing approved content yields a new draft that needs review again.
- Invalidate caches by ETag or version.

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

- Draft, under-review and tampered-hash publication blocked.
- Simulated mid-transaction failure leaves the old version served.
- Leak test: no catalog response ever contains unpublished identifiers or text.
- Publish an update and fetch it without rebuilding any client.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-056-AC1 | `PublicationService.publish`, `PublishCheckRegistry`, `CatalogService` | `publish-checks.spec.ts`; `publication-catalog.e2e-spec.ts` (Draft/Under Review 409, failed checks 422) | PASS |
| US-056-AC2 | `PublicationService.publish`, `PublicationController`, `PublishWorkspace` | `publication-catalog.e2e-spec.ts`; `PublishWorkspace.test.tsx`; Playwright `publication.spec.ts` | PASS |
| US-056-AC3 | `PublicationService` hash recheck; frozen approved versions; new-draft flow | `publication-catalog.e2e-spec.ts` edit rejection, re-approval, tampered hash 409 | PASS |
| US-057-AC1 | `PublicationService.publish`, `CatalogService` | `publication-catalog.e2e-spec.ts` published lesson served to LEARNER with ETag | PASS |
| US-057-AC2 | Transactional publish, `PublishWorkspace` pending state | `publication-catalog.e2e-spec.ts` simulated mid-transaction failure keeps old version; retry succeeds | PASS |
| US-057-AC3 | `CatalogService` joins through `publishedVersionId`, ETag changes | `publication-catalog.e2e-spec.ts` replacement version served, old ETag revalidated | PASS |
| US-058-AC1 | Catalog API serves new published version without client build | `publication-catalog.e2e-spec.ts` updated version served by running API | PASS |
| US-058-AC2 | Deferred to Prompt 14 | Learner app consumption deferred | DEFERRED -> 14 |
| US-058-AC3 | Catalog published-only queries | `publication-catalog.e2e-spec.ts` prior version served while update is unapproved; leak test | PASS |
| US-051-AC3 (inherited) | `ContentService.temporarilyHide`, `CatalogService` visibility filters | `publication-catalog.e2e-spec.ts` hidden topic/lesson excluded from catalog; reactivation requires approval | PASS |

Detailed evidence and command results are recorded in `docs/traceability/EVIDENCE.md` (Prompt 12 section). Gate: **PASS** with US-058-AC2 deferred to Prompt 14.

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Stable catalog contract and publish check registry. Learner Epics consume only the catalog.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
