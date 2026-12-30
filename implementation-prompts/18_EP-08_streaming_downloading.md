# 18 — EP-08: Audio Streaming and Downloading

**Stories:** US-028, US-029, US-030, US-031  
**Depends on prompts:** 17  
**Decisions required:** D-07 (file 02). D-12 is APPROVED (file 02, 2026-12-30).

D-07's preliminary text-only offline selection and remaining expiry/sign-out details are still pending. D-12 approves AAC-LC/M4A mono at 128 kbps, maximum 10 MB per asset and one rendition; this settles the format contract, not whether D-07 permits audio downloads.

## A. Agent Role
You are the senior full-stack engineer who owns EP-08 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Audio streams online and can be downloaded with visible progress and verified integrity.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Traces FR-030, FR-031, FR-033, FR-034, BR-007, NFR-011, NFR-012, NFR-014.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 17.

## D. Scope

### US-028 — Stream Recitation Audio Online

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-024

> As a registered learner with an internet connection, I want to stream available recitation audio, so that I can listen without downloading the whole asset first.

**Functional requirements**

- **FR-030** (Must Have): The system shall allow learners to stream available recitation audio when connected to the internet. *Verification:* Streaming succeeds under supported connectivity.

**Acceptance criteria**

- [ ] `US-028-AC1` Given that I am connected and the recording is available, when I press play, then streaming begins and playback state is shown.
- [ ] `US-028-AC2` Given that the connection is slow or interrupted, when streaming stalls, then the system communicates buffering or failure and offers a retry.
- [ ] `US-028-AC3` Given that I am offline and the asset is not downloaded, when I press play, then the system explains that a connection or download is required.

**Business rules and quality constraints**

- **NFR-011** (Offline availability): Successfully downloaded content shall remain accessible without network connectivity, subject to device storage and licensing constraints.
- **NFR-014** (Reliability): The system shall handle transient network/audio failures without corrupting learner progress or content records.

**Backlog notes:** D-12 delivery format and size are approved. D-07 still controls whether audio may be downloaded and other offline/streaming defaults remain unresolved.

### US-029 — Download Lesson Audio for Offline Use

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-028

> As a registered learner, I want to download supported lesson audio, so that I can listen to approved recitation without an internet connection later.

**Functional requirements**

- **FR-031** (Must Have): The system shall allow learners to download supported lesson audio for offline playback. *Verification:* A completed download is available offline.

**Acceptance criteria**

- [ ] `US-029-AC1` Given that an audio asset is marked downloadable and I have sufficient storage, when I start a download, then the system downloads the asset.
- [ ] `US-029-AC2` Given that the download completes and passes integrity verification, when I view the lesson, then the audio is marked available offline.
- [ ] `US-029-AC3` Given that storage is insufficient, when I start the download, then the system blocks it and explains the storage requirement.

**Business rules and quality constraints**

- **BR-007**: Offline content is available only after successful download.
- **NFR-011** (Offline availability): Successfully downloaded content shall remain accessible without network connectivity, subject to device storage and licensing constraints.

**Backlog notes:** Download granularity and restrictions are TBD (OQ-009).

### US-030 — Track Download Progress and Outcome

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-029

> As a registered learner, I want to see download progress and whether a download completed or failed, so that I know when offline audio is ready.

**Functional requirements**

- **FR-033** (Should Have): The system shall indicate download progress and completion or failure. *Verification:* Download state is clearly communicated.

**Acceptance criteria**

- [ ] `US-030-AC1` Given that a download is in progress, when I view the lesson, then the system shows an accurate in-progress state.
- [ ] `US-030-AC2` Given that a download completes, when verification succeeds, then the system shows a completed state.
- [ ] `US-030-AC3` Given that a download fails, when the failure is detected, then the system shows a failed state with a retry action and does not mark the asset ready.

**Business rules and quality constraints**

- **NFR-012** (Download integrity): The system shall detect incomplete or failed audio downloads and shall not report them as successfully available offline.

**Backlog notes:** —

### US-031 — Verify Downloaded Audio Integrity

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-029, US-030

> As a registered learner, I want the application to verify that downloaded audio is complete before offering it offline, so that I do not rely on a corrupt recording.

**Functional requirements**

- **FR-034** (Should Have): The system shall verify that a downloaded audio asset is complete before marking it available offline. *Verification:* Incomplete/corrupt downloads are not treated as ready.

**Acceptance criteria**

- [ ] `US-031-AC1` Given that an audio download finishes, when integrity verification runs, then only a complete and valid asset is marked available offline.
- [ ] `US-031-AC2` Given that the downloaded file is incomplete or corrupt, when verification fails, then the asset is rejected, the failure is shown, and retry is offered.
- [ ] `US-031-AC3` Given that a previously valid asset becomes unreadable, when I attempt playback offline, then the system reports the problem and does not present it as playable.

**Business rules and quality constraints**

- **NFR-012** (Download integrity): The system shall detect incomplete or failed audio downloads and shall not report them as successfully available offline.

**Backlog notes:** —

## E. Implementation Tasks

In this order:

1. **Database (Room):** download manifest: asset, lesson, version, path, expected size and hash, state.
2. WorkManager download to a temporary file, resume or restart, storage pre-check, size and SHA-256 verification, atomic rename, then `READY`.
3. UI for queued, downloading with percentage, verifying, ready, failed with retry, and removal.
4. Extend the resolver: verified local file first, otherwise stream; buffering and retry.
5. Re-check file validity before offline playback; reconcile the manifest at startup.

## F. Technical Requirements

- States: `NOT_DOWNLOADED, QUEUED, DOWNLOADING, VERIFYING, READY, FAILED`. Only `READY` is offered offline.
- Honour `downloadable`; refresh expired signed URLs.
- Downloads are unique per asset (no duplicate jobs) and survive process death.
- Delete partial and corrupt files. Store in app-private storage.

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

- Interrupted transfer, truncated file, wrong hash, insufficient storage, expired URL, process death, later corruption, offline press on a non-downloaded asset.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-028-AC1 | | | |
| US-028-AC2 | | | |
| US-028-AC3 | | | |
| US-029-AC1 | | | |
| US-029-AC2 | | | |
| US-029-AC3 | | | |
| US-030-AC1 | | | |
| US-030-AC2 | | | |
| US-030-AC3 | | | |
| US-031-AC1 | | | |
| US-031-AC2 | | | |
| US-031-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

`DownloadRepository` with observable per-asset state and verified local paths.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
