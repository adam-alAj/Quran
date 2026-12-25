# U-003 — Assessment Dependency Investigation

**Status:** Supported backlog correction applied 2026-12-26  
**Scope:** US-034, US-036, US-038 and their direct source/issue records only

## Finding

The original dependency declarations formed this cycle:

```text
US-034 → US-038 → US-036 → US-034
```

These arrows mean “the story on the left depends on the story on the right.” The cycle is not a genuine functional dependency. It combines one valid assessment/result dependency, one valid result/unlock dependency, and one unsupported reverse dependency from assessment-taking to next-lesson unlocking.

The corrected dependency chain is:

```text
US-034 → US-036 → US-038
```

US-034 retains its existing US-033 dependency. US-038 retains its US-039 dependency. The assessment and progression stories remain conditional; this correction does not approve or activate them.

## Story and acceptance-criteria review

### US-034 — Take a Lesson Assessment

Mapped to FR-036, Could Have, and originally depended on US-033 and US-038. It allows a registered learner to complete an assessment when assessments are approved.

- AC1 displays configured questions after approval and lesson-content completion.
- AC2 evaluates submitted required answers and records/displays a result.
- AC3 identifies unanswered questions and does not finalize an incomplete attempt.
- AC4 presents no mandatory assessment when assessments are not approved.

The behavior described here ends at assessment attempt evaluation and result display. No criterion requires next-lesson unlocking to exist before a learner can take an assessment.

### US-036 — View Assessment Results

Mapped to FR-036, Could Have, and depends on US-034. It displays the outcome of an assessment attempt.

- AC1 displays score and pass/fail per the approved scoring policy.
- AC2 indicates a passing outcome.
- AC3 explains a failing outcome and the approved next action.

This is a direct functional dependency: the result view requires the assessment attempt/result from US-034.

### US-038 — Unlock the Next Lesson After Passing

Mapped to FR-037, Could Have, and depends on US-036 and US-039. It makes the next lesson available after passing only if gated progression is approved.

- AC1 makes the next lesson available after a passing result is confirmed, if gated progression is approved.
- AC2 keeps the next lesson locked before a pass, with an explanation.
- AC3 follows the signed-off non-gated policy if gated progression is not approved.

The pass/fail outcome is produced and displayed by US-034/US-036, so the US-038 → US-036 dependency is supported. US-039 is the owner-decision story that records whether assessment/pass is a release or progression condition.

## SRS and business-rule evidence

- **FR-036:** if mandatory assessments are approved, present an assessment at the end of each lesson. It is proposed and requires approval.
- **FR-037:** if assessment-gated progression is approved, unlock the next lesson only after the learner passes the preceding assessment. It is separately proposed and requires approval.
- **FR-040:** do not treat assessment completion or passing as an MVP release condition until the Q27 conflict is resolved.
- **BR-008:** Q27 says no assessments in the first release while the brief requires mandatory assessments; stakeholder resolution is mandatory before progression behavior is finalized.
- **OI-01 / OQ-015:** assessment scope and progression scope conflict and require a signed owner/academic decision before implementation.
- **OQ-016:** passing score, question count, retry limit, cooldown and written-answer evaluation remain undefined.

FR-036 and FR-037 express separate conditional behaviors. Neither says assessment presentation or submission requires that gated unlocking already be delivered. FR-037 does require a passing result before unlocking, which supports US-038 depending on US-036. The SRS does not support the reverse US-034 → US-038 edge.

The backlog also states that assessment-related stories US-033 through US-038 are conditional and must not enter confirmed release scope until OI-01/OQ-015 is resolved. That gate remains intact.

## Why each original edge existed

| Original dependency | Likely rationale in the story text | Assessment |
|---|---|---|
| US-034 → US-038 | US-034’s story says “before progressing,” which may have been read as requiring the unlock story first. | Unsupported as a prerequisite. This phrase describes the learner’s goal; AC1–AC4 do not require unlocking functionality. FR-036 is independent of FR-037. |
| US-038 → US-036 | Unlocking requires knowing whether the learner passed; US-036 presents the result. | Supported functional dependency. A result/pass outcome must exist before US-038 can act on it. |
| US-036 → US-034 | A result exists only after the learner submits an assessment attempt. | Supported functional dependency. US-034 creates/evaluates the attempt and records/displays its result. |

The cycle is therefore an incorrectly modeled backlog dependency caused by treating the “before progressing” wording as an implementation prerequisite. The unsupported edge is also redundant: the required causal order is already represented by US-034 → US-036 → US-038.

## Corrections considered

1. **Keep the cycle unchanged.** This preserves the literal source links but makes topological planning impossible and treats unlock functionality as a prerequisite to assessment-taking without support from FR-036 or US-034’s criteria. Not recommended.
2. **Remove only US-034 → US-038.** Preserves all functional stories, acceptance criteria and remaining prerequisites; leaves the evidence-supported assessment → result → unlock sequence. Recommended.
3. **Replace US-038 with US-039 on US-034.** This would make the assessment depend on the owner decision story. Although the conditional wording requires approval before activation, the backlog does not currently declare this dependency, and adding it would be a separate backlog-modeling change. Not needed to resolve the cycle; no new edge was added.
4. **Remove more edges or merge stories.** This would erase valid sequencing or alter story structure without SRS support. Not recommended.

## Applied change and impact

Removed `US-038` from the US-034 dependency list. US-034 now depends on US-033 only. The cycle is removed while the valid result and unlock dependencies remain. No story text, acceptance criterion, SRS requirement, business rule, priority, owner decision, story ID or functional scope changed.

The correction does not settle whether assessments or gated progression belong in V1. OI-01/OQ-015 and the signed decision remain blockers to activating the conditional assessment stories; OQ-016 remains a blocker to finalizing scoring behavior. D-00 remains pending and no decision has been approved here.

## Records updated

- `DOCUMENTS/QRL_V1_User_Stories_Backlog.docx`: US-034 dependency list corrected.
- `implementation-prompts/26_EP-10_assessments_CONDITIONAL.md`: US-034 dependency list corrected.
- `docs/implementation-prompts/26_EP-10_assessments_CONDITIONAL.md`: mirrored issue/prompt record corrected.
- `docs/decisions/UNRESOLVED.md`: U-003 moved to resolved issue history with rationale and remaining scope gate.
- `IMPLEMENTATION_STATUS.md`: records the correction and keeps assessment scope pending.

The mirrored source file `docs/source/QRL_V1_User_Stories_Backlog.docx` was open in Microsoft Word Protected View and remained file-locked during this update. It has not been modified. Close the Word document and synchronize this same US-034 dependency correction into that mirror before relying on `docs/source/` as the current copy. The primary source under `DOCUMENTS/` and both issue/prompt records above contain the correction.

## Validation

- Read the full US-034, US-036 and US-038 story text and all of their acceptance criteria in the source backlog.
- Read SRS FR-036, FR-037 and FR-040, BR-008, OI-01 and OQ-015/OQ-016; confirmed the dependency rationale against their conditions and unresolved status.
- Confirmed the edited `DOCUMENTS/` backlog XML contains the US-034 dependency value `US-033` and no longer contains `US-033, US-038`.
- Confirmed by source extraction that the three stories’ mapped requirement IDs, story descriptions and acceptance criteria remain unchanged.
- Fresh whole-backlog graph validation: 65 stories, 205 Given/When/Then criteria, 81 dependency edges, zero dangling targets, and Kahn topological ordering visited all 65 stories (zero cyclic residual). This confirms the dependency graph is acyclic after the correction.
- No application code, SRS, Decision Register or unrelated story was changed.
