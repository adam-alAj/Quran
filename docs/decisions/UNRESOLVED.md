# Unresolved project items

This file contains open source or process inconsistencies that need an owner decision, followed by resolved issue history. No product decision is approved here.

## Resolved issue history

### U-001 — Missing story dependency target (resolved 2026-12-26)

The source backlog's actual dangling references were US-050 → US-066 and US-062 → US-066. US-002 and US-040 were already valid dependencies in those two stories; neither story referenced US-066. The SRS contains no US-066 requirement. The backlog now records US-050 → US-002 and US-062 → US-040, US-063. This preserves authentication and progress prerequisites, uses the existing role-controls story for administrator analytics access, and avoids a cycle from US-050 to US-063 (US-063 already depends on US-050). No new user story or requirement was invented. See `US_066_DEFECT_RESOLUTION.md`.

## Open items

### U-002 — Prompt sequence wording

The README execution sequence and Prompt 03 prerequisite require Prompt 03 to pass before Prompt 04. The README also says “The requested initial setup prompt is 04,” which can be read as bypassing Prompt 03. Use the explicit execution sequence (03, then 04) until the README wording is corrected.

### U-003 — Conditional assessment dependency cycle (resolved 2026-12-26)

The backlog dependency US-034 → US-038 was removed because it was an unnecessary reverse prerequisite: SRS FR-036 and FR-037 define assessment presentation and gated progression as separate conditional behaviors, and US-034's acceptance criteria do not require next-lesson unlocking. The supported order is US-034 → US-036 → US-038; US-038 retains its US-039 signed-decision dependency. No story behavior or acceptance criterion changed. Assessment/progression scope remains conditional on the existing owner decision under OI-01/OQ-015. See `U_003_DEPENDENCY_INVESTIGATION.md`.
