# Unresolved project items

This file contains open source or process inconsistencies that need an owner decision, followed by resolved issue history. No product decision is approved here.

## Resolved issue history

### U-001 — Missing story dependency target (resolved 2026-12-26)

The source backlog's actual dangling references were US-050 → US-066 and US-062 → US-066. US-002 and US-040 were already valid dependencies in those two stories; neither story referenced US-066. The SRS contains no US-066 requirement. The backlog now records US-050 → US-002 and US-062 → US-040, US-063. This preserves authentication and progress prerequisites, uses the existing role-controls story for administrator analytics access, and avoids a cycle from US-050 to US-063 (US-063 already depends on US-050). No new user story or requirement was invented. See `US_066_DEFECT_RESOLUTION.md`.

### U-004 — Two-role authorization decision recorded; DOCX synchronization remains incomplete (2026-12-26; rechecked 2026-12-27)

The project owner explicitly approved exactly two application roles, `ADMIN` and `LEARNER`, with no separate reviewer, content-manager, publisher, system-administrator role, or assignable permission group. ADMIN performs all administrative/CMS operations; LEARNER receives learner functions and own-data access. The backend must enforce ADMIN-only administration, ownership checks, published-only learner content, audited role changes, and protection of the last active ADMIN. D-17 is approved. D-19's one-role-per-account rule is also approved; qualification/evidence governance and rejection workflow remain pending. The owner preliminarily directed that the project owner verify prospective ADMIN qualifications before grant and that a qualified ADMIN manages the content lifecycle, but the procedure and evidence remain undocumented and are not approved. D-19 cannot add a third role or mandatory multi-person approval. See `D-17_TWO_ROLE_AUTHORIZATION_SPEC.md` and the authoritative Decision Register.

The primary SRS and backlog DOCX files were not modified. A read-only comparison on 2026-12-27 found 1,693 paragraphs in both SRS files with 38 differing text positions, and 2,391 paragraphs in both backlog files with no differing text positions. The mirrored SRS contains D-17 wording, while the primary SRS retains earlier role wording. One mirrored SRS paragraph says ADMIN cannot self-approve unless separately authorized as reviewer, which conflicts with D-17's ban on separately assignable permission groups. Do not copy this wording to the primary SRS until the source conflict is dispositioned. No application authorization code was added. Prompt 04 is recorded PASS based on the project owner's manual verification; this does not resolve the separate SRS/D-19 items. See `PROMPT_04_COMPLETION_AND_D17_REPORT.md`.

### U-005 — SRS self-approval wording conflicts with D-17 (open; found 2026-12-27)

The mirrored SRS says: “ADMIN cannot self-approve unless separately authorized as reviewer.” D-17 approves only `ADMIN` and `LEARNER`, disallows separately assignable permission groups, and excludes mandatory multi-person approval. The current review prompt also says not to add an authorization-only self-review prohibition. The primary SRS still has earlier content-manager/reviewer wording at the corresponding location. Record the intended SRS wording and confirm whether any non-authorization governance condition is intended before synchronizing the primary SRS. No DOCX was modified during this check.

## Open items

### U-002 — Prompt sequence wording

The README execution sequence and Prompt 03 prerequisite require Prompt 03 to pass before Prompt 04. The README also says “The requested initial setup prompt is 04,” which can be read as bypassing Prompt 03. Use the explicit execution sequence (03, then 04) until the README wording is corrected.

### U-003 — Conditional assessment dependency cycle (resolved 2026-12-26)

The backlog dependency US-034 → US-038 was removed because it was an unnecessary reverse prerequisite: SRS FR-036 and FR-037 define assessment presentation and gated progression as separate conditional behaviors, and US-034's acceptance criteria do not require next-lesson unlocking. The supported order is US-034 → US-036 → US-038; US-038 retains its US-039 signed-decision dependency. No story behavior or acceptance criterion changed. Assessment/progression scope remains conditional on the existing owner decision under OI-01/OQ-015. See `U_003_DEPENDENCY_INVESTIGATION.md`.
