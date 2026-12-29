# 02 — Decision Register

The project owner fills this in. It exists as a separate file because it is the one document a human must edit, and Codex must obey it.

**How to approve:** set Status to `APPROVED`, write the value (or “as recommended”), your name and the date. A recommendation is **not** an approval. Codex must never change a status by itself. To approve several at once, tell Codex in writing which IDs you approve; it records your words.

**Needed by** = prompt numbers that cannot pass their gate without the answer.

| ID | Decision | Source | Recommended default | Needed by | Status | Approved value / by / date |
|---|---|---|---|---|---|---|
| D-00 | Assessments and gated unlocking | OI-01, OQ-015, US-039 | No recommendation. While PENDING, they are not built. | 26–28, 32 | PENDING | |
| D-01 | Sign-in method, registration fields, password and verification rules | OQ-001, OQ-002 | Email and password; email verification required; minimum 10 characters | 06 | PENDING | |
| D-02 | Recovery channel and rules | OQ-003 | Single-use emailed link, expires in 30 minutes | 06 | PENDING | |
| D-03 | Profile fields | OQ-004 | Optional editable display name; email visible read-only; no additional V1 profile fields absent an approved requirement | 07 | APPROVED | Optional editable display name; email visible read-only; no additional profile fields beyond approved requirements. Approved by project owner via explicit user confirmation; approver name not supplied; 2026-12-29. |
| D-04 | Supported preferences | OQ-005 | No customizable learning preferences in V1; settings framework may remain for future extensibility | 07 | APPROVED | No customizable learning preferences in V1; retain settings framework for future extensibility; no additional V1 preference controls. Approved by project owner via explicit user confirmation; approver name not supplied; 2026-12-29. |
| D-05 | Curriculum source, ordering, segmentation, depth | OQ-006, OQ-007 | No default: qualified reviewer decides | release content | PENDING | |
| D-06 | Reference and citation policy | OQ-008 | References optional; shown when approved | 09, 14 | PENDING | |
| D-07 | Offline granularity, storage, refresh, sign-out and expired session | OQ-009 | Manual per-lesson download of text and audio; no expiry; offer refresh when a newer version exists; downloads need a signed-in user; an expired but not signed-out session may read them; sign-out hides them and clears personal data | 18, 19 | PENDING | |
| D-08 | TTS provider, voice and controls | OQ-010 | Android TextToSpeech, Arabic voice, play and stop | 16 | PENDING | |
| D-09 | Verified Qur’anic text source and editorial process | OQ-011 | No default: qualified reviewer and Content Lead decide | release content (adapter in 09, font in 15) | PENDING | |
| D-10 | Minimum Android version and device matrix | OQ-012 | minSdk 26; at least one small, one medium phone and one tablet; current Android | 04, 13, 15, 30 | PENDING | |
| D-11 | Reciters, recording model, ijazah and rights evidence | OQ-013, OI-06 | No default; short dedicated recording per example is preferred technically | release content | PENDING | |
| D-12 | Audio format and limits | OQ-014 | AAC-LC in M4A, mono 128 kbps, 10 MB maximum, one rendition | 09, 17, 18 | PENDING | |
| D-13 | Assessment rules (only if D-00 includes them) | OQ-016 | No default | 26–28 | PENDING | |
| D-14 | Completion rule, indicators, resume granularity, sync conflicts | OQ-017 | Explicit “mark complete”; completed over published lessons; resume by content block; completion is never undone by sync; newest position wins | 20 | PENDING | |
| D-15 | Level thresholds and reward catalogue | OQ-018 | No default; engine ships with no rules | 21 | PENDING | |
| D-16 | Dictionary source, search and inline links | OQ-019 | Search on terms ignoring diacritics; configured inline links included | 23 | PENDING | |
| D-17 | Roles, permissions, publisher, admin platform | OQ-020 | Exactly two roles: `ADMIN` and `LEARNER`. `ADMIN` has all administrative/management capabilities, including content entry, review, approval, publication, user/role management, configuration, audit and reports. `LEARNER` has learner-facing functions and own-data access. No Content Manager, Reviewer, System Admin, publisher role or separately assignable permission group. Enforce `ADMIN` on every admin endpoint, ownership on learner data, published-only learner catalog, and role changes effective on the next request. Responsive web admin. No mandatory multi-person approval. Qualified content review remains governance; D-17 does not certify qualifications. | 05, 08, 10, 11 | APPROVED | Project owner (explicit decision in chat; name not supplied); 2026-12-26 |
| D-18 | Mandatory metadata | OQ-021 | Verse reference; rule; span; rule explanation; audio reciter, source, rights reference, provenance; resource label, URL, rights status | 09 | PENDING | |
| D-19 | Reviewer qualifications, rejection workflow, and remaining review governance | OQ-022 | D-17 establishes one role model and excludes mandatory multi-person approval. Qualification/evidence standards and rejection workflow remain pending; no reviewer role or separate permission group may be introduced. | 10 | PARTIALLY APPROVED | One role per account: exactly one of `ADMIN` or `LEARNER` (owner decision in chat; name not supplied; 2026-12-28). Reviewer qualifications, evidence standards, and rejection workflow remain PENDING. |
| D-20 | Ad provider, formats, placements, consent, pre-roll | OQ-023 | Google AdMob banner on curriculum and list screens only; no interstitial or pre-roll | 24 | PENDING | |
| D-21 | Analytics events, definitions, consent, retention | OQ-024 | lesson_opened, lesson_completed, recitation_played, download_completed; 12 months | 25 | PENDING | |
| D-22 | Disclaimer placement and wording approval | OQ-025 | First run, About screen, lesson menu | 14 | PENDING | |
| D-23 | Technology stack, hosting, storage, email provider | OI-17 | Stack in file 00 §3; hosting and email provider chosen by owner | 04, 31 | PENDING | |
| D-24 | Numeric performance, availability, backup, RPO/RTO, capacity | OI-18 | Proposed: API p95 under 500 ms; 99.5% monthly; daily backup; RPO 24 h; RTO 8 h | 30, 31 | PENDING | |
| D-25 | Privacy, retention, child audience, account deletion, privacy policy | OI-11, NFR-024 | No default: Security/Legal decide | 24, 25, 31, 32 | PENDING | |
| D-26 | Launch cohort, channels and success metrics | OI-15, OI-16 | Owner decision; no engineering impact | 32 | PENDING | |
| D-27 | Visual identity | OI-14 | Clean academic theme, dark navy and gold, Material 3 | 04 | PENDING | |
| D-28 | Retiring published content | FR-051 | Publisher may retire at once, audited; restoring needs a new review | 09, 12 | PENDING | |
| D-29 | Highlighting a single combining mark | FR-022 | Highlight the whole grapheme cluster, subject to reviewer approval | 15 | PENDING | |
| D-30 | Authoring screens for rules, dictionary, reciters, disclaimer; reward config; analytics export | FR-048, FR-052, BR-003 | Approve the minimal handling in file 01 §2.3 | 09 | PENDING | |

## Who must answer
Religious and educational items (D-05, D-09, D-11, D-19, D-29) need the qualified reviewer. D-25 needs legal or privacy advice. Do not let an engineer or agent decide these.
