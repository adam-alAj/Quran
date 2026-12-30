# 19 — EP-09: Offline Learning

**Stories:** US-032  
**Depends on prompts:** 18  
**Decisions required:** D-07 (file 02)

D-07’s preliminary owner choice is text-only offline downloads, not approved yet. Do not implement offline audio or infer expiry/sign-out behavior before final approval.

## A. Agent Role
You are the senior full-stack engineer who owns EP-09 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
A downloaded lesson’s text and audio open and play with no network; non-downloaded content says so clearly.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-032, BR-007, NFR-011, US-015 offline refresh.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 18.

## D. Scope

### US-032 — Access Downloaded Content Without a Connection

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-029, US-031

> As a registered learner, I want to open downloaded educational text and audio while offline, so that I can continue studying without network access.

**Functional requirements**

- **FR-032** (Must Have): The system shall make downloaded educational text and audio accessible without an active network connection. *Verification:* Previously downloaded content opens offline.

**Acceptance criteria**

- [ ] `US-032-AC1` Given that I have successfully downloaded supported lesson content, when I disable network connectivity and open that lesson, then the downloaded text and audio remain accessible.
- [ ] `US-032-AC2` Given that a lesson was not downloaded, when I open it offline, then the system clearly states that it is unavailable offline.
- [ ] `US-032-AC3` Given that I play downloaded audio offline, when playback ends, then the offline state and download availability remain consistent.

**Business rules and quality constraints**

- **BR-007**: Offline content is available only after successful download.
- **NFR-011** (Offline availability): Successfully downloaded content shall remain accessible without network connectivity, subject to device storage and licensing constraints.

**Backlog notes:** Offline policy, storage limits, and refresh rules are TBD (OQ-009).

### Inherited criteria you must close

- [ ] `US-015-AC3` (from prompt 14): Given that I have an older downloaded copy, when I reconnect, then the system identifies that a newer approved version exists according to the approved offline policy.

## E. Implementation Tasks

In this order:

1. Room storage of the published lesson snapshot, curriculum path, verses with hashes, and resources metadata.
2. “Download lesson” as one operation: snapshot plus audio; ready only when all parts verify.
3. Repository chooses remote or local; offline curriculum shows availability.
4. On reconnect, compare `versionId`; offer update and swap atomically; keep the old copy until the new one is verified.
5. Remove downloads for retired or withdrawn content at the next successful sync; manage storage.

## F. Technical Requirements

- Verse hash verification applies to local data too.
- External links and TTS voices may be unavailable offline; say so.
- Apply D-07 for expired sessions and sign-out.
- The server cannot reach an offline device: document that withdrawal takes effect at next connection.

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

- Instrumented, in airplane mode: open and play downloaded lesson; non-downloaded message; partial bundle not ready; update swap failure keeps old copy; restart offline.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-032-AC1 | | | |
| US-032-AC2 | | | |
| US-032-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Offline-capable lesson repository. Progress and favorites must tolerate offline use of this repository.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
