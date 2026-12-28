---
decision_id: D-00
status: PENDING
approved_value: pending
approved_by: pending
approved_on: pending
---

# ADR-000 — Assessment and Gated Progression Scope

## Status

**PENDING — owner decision required.** Assessments and assessment-gated progression are not confirmed V1 behavior and are not release conditions while this decision is pending. Do not implement or enable them.

## Conflict to resolve

The supplied SRS records two conflicting inputs:

1. **Project brief, §3 (as cited by SRS §3.9 and BR-008):** mandatory assessment after every lesson and assessment-gated unlocking.
2. **Project answers questionnaire, Q27 option D (as recorded by SRS §3.9 and Appendix A):** no assessments in the first release.

The source copy `docs/source/Quran_Recitation_Learning_Application_SRS.docx` records the conflict in §3.9 and states that the MVP baseline must not assume mandatory quizzes until stakeholder approval. The original project brief and `answers.docx` are not separately present in `docs/source`; their statements above are recorded as cited by the supplied SRS. No wording has been inferred from the questionnaire's unmarked options.

## Decision to be signed by the project owner

Choose exactly one value:

- `include`: approve assessments for V1. This does not set passing threshold or retry policy; D-13 remains required before Part B is implemented.
- `exclude`: exclude assessments and gated progression from V1; follow an approved non-gated progression policy.

| Field                                   | Current value           |
| --------------------------------------- | ----------------------- |
| Decision status                         | PENDING                 |
| Approved value (`include` or `exclude`) | Pending                 |
| Project owner / signer                  | Pending owner signature |
| Approval date (YYYY-MM-DD)              | Pending owner signature |

The owner must update the frontmatter above and this table together. Engineering must not fill in the signer, date, or decision value.

## Behavior while pending

- `QRL_ASSESSMENTS_ENABLED` defaults to `false` for the release-scope check.
- An enabled assessment flag fails the release check unless D-00 is `APPROVED`, its value is `include`, and signer/date are present.
- Assessment completion or passing is not an MVP completion or release condition.
- US-039-AC1 is recorded as **AWAITING DECISION**. US-038 belongs to Part B and remains unimplemented.

## Procedure when the decision changes

1. The project owner signs this ADR by choosing `include` or `exclude`, entering the signer and approval date, and changing the status to `APPROVED`.
2. Update D-00 in `implementation-prompts/02_DECISION_REGISTER.md` to the same approved value, signer, and date. Do not let the ADR and register disagree.
3. Revise affected SRS/backlog stories and acceptance criteria, the traceability evidence, and dependent prompt records; submit changed requirements for owner re-approval. Preserve locked DOCX sources unless the owner separately authorizes changes and their synchronization requirements are met.
4. Run `npm run test:assessment-scope` and `npm run check:assessment-scope`. If the value is `include`, Part B remains blocked until D-13 and its required policy inputs are approved.
5. Only then may a release job set `QRL_ASSESSMENTS_ENABLED=true` for an included assessment build. An `exclude` decision must keep the flag false.

## Decision history

No approval has been recorded. This ADR is a pending decision record, not an approval.
