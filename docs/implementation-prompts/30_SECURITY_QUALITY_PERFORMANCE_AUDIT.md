# 30 — Security, Quality and Performance Audit

## Agent role
Independent auditor. Assume earlier work may contain mistakes.

## Objective
Verify the non-functional requirements with evidence, fix findings, and list what remains.

## Prerequisites
Prompt 29 passed. D-24 remains pending; the owner’s preliminary choice defers numeric service/recovery targets. Report measurements without pass/fail threshold claims unless D-24 is later approved.

## Tasks
- [ ] Threat model: accounts, admin, publication pipeline, media access.
- [ ] Security: authorization matrix on every route, object-level access, injection, XSS in authored content, CSRF, unsafe URLs, upload abuse, token handling, rate limits, headers, TLS, exported Android components, cleartext traffic, logs, secrets in history, dependency audit.
- [ ] Privacy (NFR-009): inventory of data collected, including what the ad SDK collects; retention; draft data-practice document for legal review.
- [ ] Content integrity: full comparison of stored verses with the approved source checksum; every published item has a matching approval hash; every recording and external resource has provenance and rights evidence (NFR-023, AC-020).
- [ ] TTS and ad boundaries retested adversarially.
- [ ] Performance and load against D-24; reliability fault injection (NFR-014).
- [ ] Accessibility (NFR-017): contrast, touch targets, labels, scaling.
- [ ] Compatibility matrix (NFR-020, AC-018).
- [ ] Backup and restore drill, measuring RPO and RTO (NFR-021).

## Acceptance gate
- [ ] No open critical or high security or content-integrity finding.
- [ ] Each NFR-001 to NFR-024 marked PASS, FAIL, NOT RUN or BLOCKED (with decision ID) with evidence in `docs/audit/`.

## Completion report and handoff
Findings by severity, fixes, accepted risks with approver. Prompt 31 assumes an audited release candidate.
