# 29 — Cross-Epic Integration and End-to-End Testing

## Agent role
Integration and QA lead.

## Objective
Prove that the Epics work together and close every deferred criterion.

## Prerequisites
Prompts 04 to 25 passed; 26 to 28 passed or recorded as skipped. Use real services in staging or local containers, with no mock production paths.

## Tasks
- [ ] Automate backlog journeys A (learner lesson), B (offline), C (content authoring) and D (review and publication), including US numbers per step. Journey A step 12 only if assessments are approved.
- [ ] One full chain: import → author → submit → reject → fix → approve → publish → learner sees it → update → re-review → learner and offline copy updated → retire.
- [ ] Cross-cutting: sign-out during TTS, recitation and download; session expiry mid-action; role revoked mid-session; network loss during sync, publish and download; recitation with TTS and ads; two devices.
- [ ] RTL, 200% font, rotation and screen reader on the D-10 device matrix.
- [ ] Verify every row in the deferred register and in `docs/traceability/EVIDENCE.md`.
- [ ] Contract check: Android and web against the committed OpenAPI file.
- [ ] Fix defects with a regression test each.

## Acceptance gate
- [ ] All journeys pass. No open critical or high defect. No deferred criterion open.
- [ ] Manual results recorded with device, build, tester and date; anything unrun is NOT RUN.

## Completion report and handoff
Results, defects and fixes, remaining issues. Prompt 30 assumes a functionally complete release candidate.
