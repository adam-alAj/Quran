# US-066 Dependency Defect Resolution

**Status:** Resolved by documentation correction on 2026-12-26  
**Decision:** Option A — correct the two invalid dependency references; do not create a new story.

## Finding

The source backlog defines 65 stories, US-001 through US-065. It contains no US-066 story, and the SRS contains no US-066 requirement or use case. The actual dangling dependency rows are:

| Existing story | SRS link | Original dependencies | Corrected dependencies |
|---|---|---|---|
| US-050 — Access the Administrative Content Interface | FR-050; NFR-008 | US-002, US-066 | US-002 |
| US-062 — Collect Basic Usage and Learning Analytics | FR-058; NFR-009 | US-040, US-066 | US-040, US-063 |

US-002 is the existing sign-in prerequisite for US-050. US-040 is the existing lesson-completion/progress prerequisite for US-062. Neither story itself referenced US-066; both appeared beside the invalid reference in a dependency list.

## Traceability analysis

US-050 is the content-manager access capability. Its acceptance criteria already require an authenticated authorized administrative role, deny learners, and require re-authentication after session expiry. FR-050 and NFR-008 provide the supporting requirements. The architecture and Prompt 05 also provide shared RBAC enforcement and initial administrator bootstrap. US-063 depends on US-050, so adding US-063 as a dependency of US-050 would create a cycle. US-050 therefore keeps its valid US-002 dependency and does not depend on the later role-management story.

US-062 is an administrator-facing analytics capability and already depends on US-040 for learning activity. US-063 is the existing role-controls story for administrative operations, mapped to FR-062 and NFR-008. Adding US-063 to US-062 makes administrator authorization traceable without creating a cycle: US-063 depends on US-050 and US-055, and neither depends on US-062.

The SRS defines analytics collection (FR-058) and administrator access controls (FR-062), but it does not define a separate missing analytics-view, administrator-login, or role-provisioning requirement. US-062 has its own acceptance criteria for approved events, non-blocking failures, and event allow-listing. No separate acceptance criteria or independent user capability can be attributed to the absent US-066 from the source evidence.

## Options considered

### Option A — Correct the existing references

**Advantages:** Retains all existing stories and acceptance criteria; maps the analytics authorization prerequisite to US-063; preserves US-002 and US-040; avoids a dependency cycle; matches the SRS and the prompt sequence; leaves requirement scope unchanged.

**Disadvantages:** US-050's administrative authorization is delivered as part of the access story and shared RBAC foundation rather than through a separate story dependency. This is consistent with its existing acceptance criteria and Prompt 05 architecture, but the backlog does not break out RBAC bootstrap as a standalone story.

### Option B — Create US-066

Creating a story would require deciding what missing capability it represents. The SRS has no additional requirement for that capability. A story about role-based access would duplicate US-063 and introduce a dependency cycle if US-050 depended on it; a story about viewing analytics or provisioning administrator accounts would add behavior not required by the SRS. Creating US-066 would therefore risk invented scope or duplicate coverage.

## Selected correction

Option A is the better-supported correction. It preserves the functional behavior already required by US-050 and US-062. The reference on US-050 was removed because its existing acceptance criteria and shared NFR-008/RBAC foundation already cover authorized access, while a US-063 prerequisite would be circular. The reference on US-062 was replaced with US-063 because it is the existing, non-circular administrative authorization story. No acceptance criterion, SRS requirement, business rule, priority, or story ID was changed.

## Documentation changed

- Updated the dependency cells for US-050 and US-062 in both repository copies of `QRL_V1_User_Stories_Backlog.docx` (`DOCUMENTS/` and `docs/source/`).
- Updated US-050 and US-062 dependency text and context in the EP-17 and EP-22 implementation prompts, including their mirrored copies under `docs/implementation-prompts/`.
- Marked B-1/U-001 resolved in the architecture analysis and unresolved-issues history.
- Corrected the stale defect description in the project-understanding report, decision review, decision approval packages, dynamic CMS spec, and implementation status.
- Added this resolution report. The traceability matrix's FR-to-story mapping did not need a row change: FR-058 remains mapped to US-062 and FR-062 remains mapped to US-063. The new US-062 → US-063 dependency is recorded in the source backlog and EP-22 prompt.
- Did not modify the SRS, Decision Register, story acceptance criteria, or application code.

## Validation

- Source backlog has 65 unique stories and 205 Given/When/Then acceptance criteria; counts are unchanged.
- Source backlog dependency declarations contain no US-066 target.
- All 82 declared dependency edges resolve to one of the 65 defined story IDs.
- Corrected dependencies are US-050 → US-002 and US-062 → US-040, US-063.
- No cycle was introduced by the US-066 correction: US-050 does not depend on US-063; US-063 already depends on US-050 and US-055; US-062 depends on US-063. At the time of this defect report, the full backlog also had the conditional-assessment cycle US-034 → US-038 → US-036 → US-034, recorded as U-003. A later SRS-backed investigation removed the unsupported US-034 → US-038 prerequisite; see `U_003_DEPENDENCY_INVESTIGATION.md` for the updated graph validation.
- Compared the affected acceptance criteria with US-063: US-050 covers the admin interface/session boundary, US-063 covers role-permission enforcement and revoked roles, and US-062 covers analytics event collection and failure behavior. The criteria are related but do not duplicate one another.
- The SRS contains no US-066 reference.
- No new acceptance criteria or requirements were added. Existing SRS and backlog coverage counts remain unchanged.
- `git diff --check` passed for tracked text changes. Word opened the updated backlog in Protected View; it showed the first page. Full-page rendering was unavailable because the bundled document renderer and LibreOffice are not installed in this environment.

## Remaining uncertainty

No requirement-level uncertainty remains about the dependency correction. Detailed administrative permissions, analytics metric definitions, consent, and retention remain open under the existing OQ-020 and OQ-024; this correction does not resolve those product decisions.
