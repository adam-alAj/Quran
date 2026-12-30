# Phase 0 â€” Project Understanding

Date: 2026-12-25
Repository HEAD inspected: `b7a1dc2` (`first commit`)

## What exists

The repository is not empty, but it is an application-code-free project starter. It contains the full implementation prompt set, the two source DOCX files, and the continuity instructions. There are no Kotlin, TypeScript, JavaScript, Gradle, npm, Docker Compose, CI, or test project files. No application tests or build commands exist to run. Git history contains one commit, `b7a1dc2` (`first commit`).

Prompt set and source documents have been copied to `docs/implementation-prompts/` and `docs/source/` respectively.

## Scope and architecture understanding

QRL V1 is an Arabic-first RTL Android learning application for progressive Qurâ€™anic recitation and Tajweed education, with a backend and responsive web administration interface. Confirmed scope includes accounts, ordered curriculum and lessons, TTS for educational explanations only, approved fully vocalized verse content and Tajweed highlighting, human recitation audio, online/offline access, progress and resume, levels/rewards, favorites, dictionary, reviewed and published CMS content, non-intrusive ads, analytics, and server-enforced role-based access.

Assessment authoring and assessment-gated progression remain conditional. D-00 is PENDING, so prompts 26â€“28 Part B must not be implemented unless the owner approves inclusion. Other non-V1 exclusions and the Qurâ€™anic text, recitation, TTS, publication, security, and content-governance restrictions remain as written in the master guide.

The proposed architecture is a Kotlin/Compose Android client, a TypeScript/NestJS modular monolith backed by PostgreSQL and S3-compatible storage, and a TypeScript/React/Vite admin web client in a monorepo. No current application code exists against which to compare it, so there is no compatibility conflict to resolve in Phase 0. Its technologies and provider choices remain subject to the register, especially D-23.

## Requirement inventory check

Both DOCX sources were read as complete document text. Counts extracted from the SRS: 62 FRs (FR-001â€“FR-062), 24 NFRs (NFR-001â€“NFR-024), 10 BRs (BR-001â€“BR-010), and 20 SRS acceptance criteria (AC-001â€“AC-020). Counts from the backlog: 65 story definitions (US-001â€“US-065) and 205 Given/When/Then acceptance criteria.

| Inventory | Source count | Prompt 01 Â§1 | Difference |
|---|---:|---:|---:|
| Functional requirements | 62 | 62 | None; 57 confirmed and FR-035â€“FR-039 conditional |
| Non-functional requirements | 24 | 24 | None |
| Business rules | 10 | 10 | None |
| User stories | 65 | 65 | None |
| Story acceptance criteria | 205 | 205 | None |

The SRSâ€™s separate 20 acceptance criteria are also present; Prompt 01â€™s â€œ205â€ refers to backlog story criteria, not those SRS-level criteria.

## Risks, conflicts, and defects

- SRS conflict C-1: Q27 says no assessments in the first release while the project brief requires mandatory assessments and gated progression. D-00 controls this; no assessments are in approved scope while it is PENDING.
- SRS conflict C-2: Q35 says no material-level documentation while the brief asks for lesson references/resources. This report was prepared 2026-12-25, when D-06 was pending; the owner approved optional supplied/approved references on 2026-12-30 (see authoritative Decision Register).
- Historical backlog dependency defect U-001 is resolved. The source backlog now records US-050 â†’ US-002 and US-062 â†’ US-040, US-063. US-002 and US-040 were existing prerequisites, not references to the missing ID. See `US_066_DEFECT_RESOLUTION.md`.
- The backlog and Prompt 01 already call out the circular assessment dependencies, the questionable US-015 dependency, the traceability and coverage wording defects, and deferred acceptance criteria. They remain conditional/deferred per the prompt system.
- Prompt ordering text is inconsistent: README sequence and Prompt 03 prerequisite say 03 before 04, while one README sentence calls 04 the initial setup prompt. See U-002; follow the explicit sequence and prerequisite.
- The proposed 30-day schedule in SRS Â§13 depends on parallel engineering, educational content, qualified review, and testing. OI-20 explicitly labels feasibility unvalidated and the schedule not guaranteed. No delivery commitment is made.
- Long-lead release inputs include an approved curriculum, verified verse source and editorial process, reciters, and usage rights. Their absence blocks release content, not engineering with synthetic fixtures.
- Other release and engineering blockers include reviewer governance, privacy/account deletion, hosting/email choices, and numeric service targets as listed in the decision register.

## Decisions needed next

All listed items remain PENDING. The first blockers are:

| Decision | Needed for | Owner input required |
|---|---|---|
| D-23 | Prompt 04 | Approve the stack and select hosting and email provider |
| D-10 | Prompt 04 | Approve minimum Android version and device matrix |
| D-27 | Prompt 04 | Approve visual identity |
| D-17 | Prompt 05 | Approve roles, permissions, publisher, and admin platform |
| D-01 | Prompt 06 | Approve sign-in, registration, password, and verification rules |
| D-02 | Prompt 06 | Approve recovery channel and rules |

Request early content decisions/inputs for D-05 (curriculum), D-09 (verified Qurâ€™anic text source/editorial process), and D-11 (reciters and recording rights). Qualified reviewers must decide religious/educational matters; engineering must not supply those decisions.

## Handoff

Prompt 03 acceptance work is complete. Prompt 04 is next, but it cannot pass its decision gate until D-23, D-10, and D-27 are approved. No decisions were approved or requirements invented in this phase. No application code was written. No builds or tests were run because no application projects exist.
