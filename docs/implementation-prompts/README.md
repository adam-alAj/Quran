# QRL Version 1 — Implementation Prompt System

A sequential set of prompts for OpenAI Codex to build the Quran Recitation Learning Application, generated from QRL-SRS-001 v1.0 and QRL-US-V1-001 v1.0.

## Before you start

1. Copy this folder into the repository as `docs/implementation-prompts/` and put both source `.docx` files in `docs/source/`.
2. Open `02_DECISION_REGISTER.md`. Every decision is `PENDING`; Codex stops where it needs one.
3. Start collecting the long-lead content now: approved curriculum, verified verse source, reciters and usage rights.
4. Skim `01` §2: it lists conflicts and backlog defects you should correct.

## Execution sequence

`03 → 04 → 05 → 28 (Part A) → 06 … 25 → 26 → 27 → 28 (Part B) → 29 → 30 → 31 → 32`

Prompts 26, 27 and 28 Part B run only if assessments are approved (D-00); otherwise record them as skipped.

## Prompts

| # | File | Objective | Must complete first | Decisions |
|---|---|---|---|---|
| 00 | `00_PROJECT_MASTER_GUIDE.md` | Master guide: Permanent rules | — | — |
| 01 | `01_ARCHITECTURE_AND_REQUIREMENTS_ANALYSIS.md` | Architecture and requirements analysis: Design and findings | 00 | — |
| 02 | `02_DECISION_REGISTER.md` | Decision register: Owner approvals | 00 | — |
| 03 | `03_PHASE0_PROJECT_UNDERSTANDING.md` | Phase 0: understanding: Inspect, confirm, raise blockers | 00–02 | — |
| 04 | `04_PHASE1_REPOSITORY_SETUP.md` | Phase 1: repository setup: Monorepo and tooling | 03 | D-10, D-23, D-27 |
| 05 | `05_PHASE2_CORE_INFRASTRUCTURE.md` | Phase 2: core infrastructure: Data, security, shared services | 04 | D-17 |
| 06 | `06_EP-01_registration_authentication.md` | EP-01 Registration and Authentication | 05 | D-01, D-02 |
| 07 | `07_EP-02_profile_preferences.md` | EP-02 User Profile and Preferences | 06 | D-03, D-04 |
| 08 | `08_EP-17_cms_access.md` | EP-17 Content Management System | 05, 06 | D-17 |
| 09 | `09_EP-18_content_authoring.md` | EP-18 Educational Content Creation and Editing | 08 | D-06, D-12, D-18, D-28, D-30 (all approved) |
| 10 | `10_EP-19_review_approval.md` | EP-19 Content Review and Approval Workflow | 09 | D-19, D-17 |
| 11 | `11_EP-23_roles_permissions.md` | EP-23 System Administration and Permissions | 10 | D-17 |
| 12 | `12_EP-20_publication_updates.md` | EP-20 Content Publication and Updates | 10, 11 | D-28 (approved) |
| 13 | `13_EP-03_curriculum_navigation.md` | EP-03 Learning Curriculum and Navigation | 12, 06 | D-10 |
| 14 | `14_EP-04_lesson_content.md` | EP-04 Lesson Details and Educational Content | 13 | D-22 (D-06 approved) |
| 15 | `15_EP-06_quran_visualization.md` | EP-06 Quranic Verses and Tajweed Visualization | 14 | D-10, D-29 |
| 16 | `16_EP-05_text_to_speech.md` | EP-05 Text-to-Speech | 14, 15 | D-08 |
| 17 | `17_EP-07_recitation_player.md` | EP-07 Human Recitation Audio Player | 15, 16 | D-12 (approved; D-11 rights inputs remain) |
| 18 | `18_EP-08_streaming_downloading.md` | EP-08 Audio Streaming and Downloading | 17 | D-07 (D-12 approved) |
| 19 | `19_EP-09_offline_learning.md` | EP-09 Offline Learning | 18 | D-07 |
| 20 | `20_EP-13_progress_resume.md` | EP-13 User Progress Tracking | 14, 19, 06 | D-14 |
| 21 | `21_EP-14_levels_rewards.md` | EP-14 Levels and Rewards | 20 | D-15 |
| 22 | `22_EP-15_favorites.md` | EP-15 Favorites | 20 | — |
| 23 | `23_EP-16_tajweed_dictionary.md` | EP-16 Tajweed Dictionary | 12, 14 | D-16, D-30 |
| 24 | `24_EP-21_advertisements.md` | EP-21 Advertisement Management | 15, 17, 06 | D-20, D-25 |
| 25 | `25_EP-22_basic_analytics.md` | EP-22 Basic Analytics | 20, 11 | D-21, D-25 |
| 26 | `26_EP-10_assessments_CONDITIONAL.md` | EP-10 Lesson Assessments and Quizzes | 09, 10, 12, 20 | D-00, D-13 |
| 27 | `27_EP-11_results_retry_CONDITIONAL.md` | EP-11 Assessment Results and Retry | 26 | D-00, D-13 |
| 28 | `28_EP-12_scope_decision_and_progression.md` | EP-12 Lesson Unlocking and Learning Progression | Part A: 05. Part B: 27 | none for Part A; D-00 and D-13 for Part B |
| 29 | `29_INTEGRATION_AND_E2E.md` | Integration and end-to-end: Journeys, deferred criteria | 06–28 | — |
| 30 | `30_SECURITY_QUALITY_PERFORMANCE_AUDIT.md` | Security, quality, performance audit: NFR evidence | 29 | D-24 |
| 31 | `31_DEPLOYMENT.md` | Deployment: Staging, production, store release | 30 | D-23, D-24, D-25 |
| 32 | `32_FINAL_ACCEPTANCE_AND_DOCUMENTATION.md` | Final acceptance and documentation: Release verdict | 31 | — |
| 33 | `33_TRACEABILITY_MATRIX.md` | Traceability matrix: Reference | — | — |

Files 00, 01, 02 and 33 are references, not build steps. The requested initial setup prompt is 04. Final integration and testing is 29, the audit 30, deployment 31 and acceptance with documentation 32.

**Why this order differs from the Epic numbers:** content must be authorable, reviewable and publishable (EP-17, 18, 19, 23, 20) before learner screens can consume it. EP-06 precedes EP-05 so that Qur’anic content types exist before TTS exclusion is built.

## Starting a new Codex session

```text
Read docs/implementation-prompts/00_PROJECT_MASTER_GUIDE.md, IMPLEMENTATION_STATUS.md (if present)
and 02_DECISION_REGISTER.md. Then execute docs/implementation-prompts/<NN_file>.md.
Inspect the repository first. Stop and tell me if a required decision is PENDING.
```

Use one session per prompt where possible.

## Continuing after context loss

```text
Context was lost. Read AGENTS.md, the master guide, IMPLEMENTATION_STATUS.md and the decision register.
Inspect git log and the working tree, run the tests, and compare them with the status file.
Report differences, then continue from “Next execution step” without redoing completed work.
```

## Verifying that an Epic is complete

1. Every row of its traceability table names real code and a real test or manual evidence.
2. Run the recorded test commands yourself; do not rely on the report.
3. Search tests for the criterion IDs, for example `US-021-AC2`.
4. Only the listed deferred criteria are open.
5. No `PENDING` decision is listed for that prompt.
6. Try one negative case by hand (for example, a learner calling an admin endpoint).

A review prompt you can use in a fresh session:

```text
Audit prompt <NN> independently. For each criterion, find the implementation and run its test.
List anything claimed but unverified. Do not change code until I approve.
```
