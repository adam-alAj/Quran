# Unresolved project items

This file contains open source or process inconsistencies that need an owner decision, followed by resolved issue history. No product decision is approved here.

## Resolved issue history

### U-001 — Missing story dependency target (resolved 2026-12-26)

The source backlog's actual dangling references were US-050 → US-066 and US-062 → US-066. US-002 and US-040 were already valid dependencies in those two stories; neither story referenced US-066. The SRS contains no US-066 requirement. The backlog now records US-050 → US-002 and US-062 → US-040, US-063. This preserves authentication and progress prerequisites, uses the existing role-controls story for administrator analytics access, and avoids a cycle from US-050 to US-063 (US-063 already depends on US-050). No new user story or requirement was invented. See `US_066_DEFECT_RESOLUTION.md`.

### U-004 — Two-role authorization decision synchronized (partially resolved 2026-12-26)

The project owner explicitly approved exactly two application roles, `ADMIN` and `LEARNER`, with no separate reviewer, content-manager, publisher, system-administrator role, or assignable permission group. ADMIN performs all administrative/CMS operations; LEARNER receives learner functions and own-data access. The backend must enforce ADMIN-only administration, ownership checks, published-only learner content, audited role changes, and protection of the last active ADMIN. D-17 is approved. D-19 remains pending only for qualified-review evidence/qualification governance, rejection workflow, and whether one account may hold both approved roles; it cannot add a third role or mandatory multi-person approval. See `D-17_TWO_ROLE_AUTHORIZATION_SPEC.md`.

The primary SRS and backlog DOCX files are currently locked by Word and were not modified. The mirrored SRS at `docs/source/` was updated, but the mirrored backlog remains unchanged because Word also holds that file. The Word window was not exposed to UI automation, so the DOCX synchronization is incomplete and requires the owner to save/close or make the documents available for editing. No application authorization code was added: the Prompt 04 gate remains blocked by unavailable Android SDK/emulator, Docker/PostgreSQL, Playwright browser runtime, dependency audit endpoint, and CI execution. See `PROMPT_04_COMPLETION_AND_D17_REPORT.md`.

## Open items

### U-002 — Prompt sequence wording

The README execution sequence and Prompt 03 prerequisite require Prompt 03 to pass before Prompt 04. The README also says “The requested initial setup prompt is 04,” which can be read as bypassing Prompt 03. Use the explicit execution sequence (03, then 04) until the README wording is corrected.

### U-003 — Conditional assessment dependency cycle (resolved 2026-12-26)

The backlog dependency US-034 → US-038 was removed because it was an unnecessary reverse prerequisite: SRS FR-036 and FR-037 define assessment presentation and gated progression as separate conditional behaviors, and US-034's acceptance criteria do not require next-lesson unlocking. The supported order is US-034 → US-036 → US-038; US-038 retains its US-039 signed-decision dependency. No story behavior or acceptance criterion changed. Assessment/progression scope remains conditional on the existing owner decision under OI-01/OQ-015. See `U_003_DEPENDENCY_INVESTIGATION.md`.
