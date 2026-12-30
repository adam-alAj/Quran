# QRL Decision Approval Package

**Prepared:** 25 December 2026  
**Purpose:** Group the pending project decisions by the type of input and validation they need.  
**Approval state (updated 30 December 2026):** D-01 through D-04, D-06, D-10, D-12, D-17, D-18, D-23 (software stack only), D-27, D-28 and D-30 are approved to the exact scope recorded in the authoritative Decision Register. D-19 remains partially approved. Other preliminary choices remain proposals, not approvals. D-06, D-12, D-18 and D-28 no longer block Prompt 09. Provider selection, qualified content review, privacy/legal review and other unresolved inputs remain pending. The owner name was not supplied.

## Owner decisions recorded

The following approvals supersede the blank approval fields in the original advisory entries below. The project owner approved D-10, D-23 and D-27 in chat on 2026-12-25, D-17 on 2026-12-26, and D-30 on 2026-12-30; no approver name was supplied.

- **D-10 — APPROVED:** `minSdk 26 (Android 8.0); target latest stable Google Play-compliant API at release (API 37 if stable and compliant); test API 26 small-width phone, API 33–35 mainstream phone, API 37 current phone, and API 35–37 tablet of 600dp+ width; test RTL and 1.3x/2.0x text scaling.`
- **D-23 — APPROVED WITH AMENDMENTS, software stack only:** `Android Kotlin + Jetpack Compose; backend NestJS + TypeScript; database PostgreSQL + Prisma; admin CMS React + Vite; API documentation OpenAPI 3.` AWS is excluded. Almost-zero budget applies. Hosting, database and media provider selection remains pending; compare realistic free-tier limits and sustainable cost across Supabase, Cloudflare, Neon, Render and other suitable alternatives. Production email and deployment region remain pending. Use an email adapter and portable provider interfaces.
- **D-27 — APPROVED WITH CONTENT-RELATED RESERVATIONS:** Calm, respectful, clear and encouraging identity; proposed light/dark palettes; Arabic-first scalable typography; Material 3; RTL-first layouts; restrained motion; high contrast and non-color state indicators. Quranic font selection, Tajweed color conventions and any visual treatment affecting Quranic text remain pending qualified review.
- **D-17 — APPROVED:** Exactly two roles, `ADMIN` and `LEARNER`. `ADMIN` has all administrative/management capabilities, including content entry, review, approval, publication, user/role management, supported configuration, reports and audit viewing. `LEARNER` has learner-facing functions and own-data access. No separate Content Manager, Reviewer, System Admin, publisher role or separately assignable permission group. Backend authorization requires `ADMIN` for all administrative endpoints, enforces ownership on learner data and serves learners Published content only. No mandatory multi-person approval. Reviewer qualification/rejection governance and the other pending decisions remain outside D-17.
- **D-30 — APPROVED:** Minimal CMS screens for rules, dictionary entries, reciters and disclaimer using the reviewed content workflow; versioned reward configuration through audited admin commands; aggregate read-only analytics endpoint and export; no dashboard; no seed content or predefined reward values. Approved 2026-12-30.

The owner-approved values are not approval of any provider, deployment, procurement, or pending qualified-review item.

- **D-06 — APPROVED:** References/resources are optional and display only when supplied and approved. Supplied resources require their approved metadata; do not fabricate missing references and their absence does not block publication. Approved 2026-12-30; owner name not supplied.
- **D-12 — APPROVED:** AAC-LC/M4A, mono, 128 kbps, maximum 10 MB per asset, one delivery rendition. Validate an actual converted sample before release for preserved clarity/recitation; flag oversize items for review and never silently degrade quality. This does not establish reciter identity or rights evidence. Approved 2026-12-30; owner name not supplied.
- **D-18 — APPROVED:** Always require verse reference, Tajweed rule name, span and explanation; require audio metadata when audio is supplied and resource metadata when a resource is supplied. Do not create placeholders or infer qualification/rights. Approved 2026-12-30; owner name not supplied.
- **D-28 — APPROVED:** ADMIN may temporarily hide/disable published content while preserving version/history/audit; hidden content is not served as Published. Reactivation requires review and approval. Emit tombstones on next successful sync; disconnected devices cannot receive them until reconnect. No new version is required solely for each reactivation. Approved 2026-12-30; owner name not supplied.

## Owner preliminary choices (not approvals; 2026-12-30)

The following owner choices are preliminary. The current status and exact wording are maintained in `implementation-prompts/02_DECISION_REGISTER.md`; no item below changes to APPROVED unless the owner later explicitly confirms it.

| Decision | Preliminary choice |
|---|---|
| D-00 | Gated assessments; each unlocks after its specifically configured prerequisite lessons. Do not require all prior lessons or points. ADMIN configures prerequisites. |
| D-05 | Progressive curriculum structure; source and exact pedagogical order remain unresolved. |
| D-06 | References/resources optional, shown only when supplied and approved; approved 2026-12-30. |
| D-07 | Text-only offline downloads; remaining expiry/sign-out details unresolved. |
| D-08 | Native Android TTS with a specified, device-tested Arabic voice; offline operation not required; explanation text only. |
| D-09 | Defer verified Qur'anic source selection to qualified/content owners. |
| D-11 | Licensed recitation recordings; identities and rights evidence remain to be supplied. |
| D-12 | AAC-LC/M4A mono, 128 kbps, maximum 10 MB, one rendition; approved 2026-12-30. |
| D-13 | Limited assessments; no assessment types or scoring rules selected. |
| D-14 | Keep the existing proposed completion/resume behavior. |
| D-15 | Points-based rewards; thresholds and catalogue undefined. |
| D-16 | Internal approved dictionary; diacritics ignored for matching only, displayed text preserved. |
| D-18 | Core metadata plus conditional audio/resource metadata; approved 2026-12-30. |
| D-19 | Preliminary governance: qualified ADMIN manages the content lifecycle; owner verifies qualifications before granting ADMIN. Verification procedure/evidence remain undocumented. |
| D-20 | Contextual banners only on approved curriculum/list screens; no interstitials/pre-roll; privacy approval required. |
| D-21 | Four existing basic events, aggregate reports only, proposed 12-month retention; privacy approval required before collection. |
| D-22 | First-run disclaimer placement; approved Arabic wording still required. |
| D-23 | Defer infrastructure-provider decisions; AWS remains excluded. |
| D-24 | Defer performance and recovery targets. |
| D-25 | Adults are the preliminary intended audience; legal/privacy review and launch-country decision remain necessary. |
| D-26 | Public launch, conditional on readiness; readiness is not established. |
| D-27 | Preserve approved visual direction; Qur'anic font, Tajweed conventions and verse presentation need qualified review. |
| D-28 | Temporary hide/disable with history and audit retained; review/approval before reactivation; approved 2026-12-30. |
| D-29 | Highlight the complete grapheme cluster, subject to qualified review. |

## How to use this package

Each decision below appears once, in the category that should lead its review. Earlier alternatives and recommendations are retained as historical analysis. D-01 through D-04, D-06, D-10, D-12, D-17, D-18, D-23 (software stack only), D-27, D-28 and D-30 have owner outcomes recorded above and in the Decision Register; D-19 remains partially approved. Other decisions remain proposals or pending decisions, and preliminary selections are not approvals. D-30's analytics endpoint/export approval does not authorize event collection; D-21 collection remains subject to privacy approval. For any later decision, record the exact value, approver and date in the Decision Register.

Some decisions require more than one kind of sign-off. A project owner remains the approver of record; qualified educational/religious reviewer and privacy/legal/financial/cloud review fields are included where needed. A recommendation is not an approval.

## 1. Technical decisions

These decisions primarily determine security behavior, application compatibility, data contracts, or technical implementation. The owner should approve the product-facing behavior after reviewing the stated risks.

### D-01 â€” Sign-in and registration

**Meaning and importance.** Defines account identifier, credentials, registration fields, verification and password rules. It affects learner access, account security and the authentication API.

**Alternatives.** Email/password is compatible with the SRS and recovery workflow, with familiar account behavior but a password and email-delivery burden. Phone/OTP avoids passwords but adds SMS cost and regional deliverability. Federated sign-in reduces password handling but adds identity-provider coupling and may not fit all learners. Passwordless email links depend on email for every sign-in.

**Recommendation and exact proposed value.** Email and password; email verification required; minimum password length 10 characters. Hash passwords with Argon2id; rate-limit sign-in, registration and recovery; use non-enumerating errors; keep refresh tokens hashed and rotate them. These controls follow the projectâ€™s security rules and do not replace a fuller password policy.

**Dependencies and risks.** Recovery channel, email provider and sender-domain setup; privacy/retention and account deletion. Ten characters is only a minimum, not a complete credential policy. Do not store plaintext passwords or expose whether an account exists.

**Owner approval**  
Proposed value: `Email and password; email verification required; minimum password length 10 characters; Argon2id password hashing; rate-limited authentication/recovery; non-enumerating errors; refresh tokens stored as hashes and rotated.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-02 â€” Recovery

**Meaning and importance.** Defines how a learner proves control of an account after losing access and how recovery credentials expire.

**Alternatives.** A single-use emailed link is low-friction and fits email accounts but depends on deliverability and email security. An emailed code is convenient on mobile but must resist replay and guessing. Support-mediated recovery adds staff effort. No recovery risks permanent loss of account-bound progress.

**Recommendation and exact proposed value.** Use a single-use emailed link expiring after 30 minutes. Store only its hash, consume it once, invalidate/rotate relevant sessions according to the auth policy, and return the same request response for existing and non-existing accounts.

**Dependencies and risks.** Sign-in choice, email sender provider, domain configuration, rate limits and privacy policy. Email compromise can compromise the learner account.

**Owner approval**  
Proposed value: `Single-use emailed recovery link; expires in 30 minutes; store only a token hash; consume once; account-existence-neutral response.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-07 â€” Offline policy

**Meaning and importance.** Defines what is downloaded, when downloads are allowed, refresh behavior, session expiry, sign-out and local data handling.

**Alternatives.** Manual per-lesson download limits storage and gives learner control. Whole-curriculum automatic download is convenient but can consume bandwidth/storage. Short-lived cache reduces stale-content exposure but undermines offline learning. Per-block or audio-only downloads are finer-grained but add UI and state complexity.

**Recommendation and exact proposed value.** Manual per-lesson download of text and audio; no expiry; offer refresh when a newer version exists; require a signed-in user to download; allow an expired-but-not-signed-out session to read downloaded lessons; on sign-out hide downloads and clear personal data.

**Technical concern to resolve in the approval.** â€œHide downloadsâ€ and â€œclear personal dataâ€ do not explicitly say whether cached lesson/audio bytes are physically deleted immediately or retained in inaccessible app-private storage. The project owner must choose the deletion behavior. The safe default for account separation is to purge user-scoped metadata and downloaded bytes on sign-out; if retaining shared content bytes is desired, it must be inaccessible to the signed-out user and excluded from account data, with the retention behavior documented. No server can revoke content while a device is disconnected.

**Dependencies and risks.** Audio format/size, published-version refresh and retirement behavior, privacy retention and sign-out. Offline content can remain on a device until reconnect unless it is deleted locally.

**Owner approval**  
Proposed value: `Manual per-lesson text/audio download; no expiry; offer refresh when a newer version exists; signed-in download; expired but not signed-out session may read downloads; sign-out hides downloads and clears personal data. Owner to specify whether sign-out immediately deletes downloaded file bytes or only hides them for later purge.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-08 â€” TTS

**Meaning and importance.** Selects speech provider, voice and controls for educational explanations. A strict boundary protects Qurâ€™anic text from synthesis.

**Alternatives.** Android platform TTS works on-device and can work offline when an Arabic voice is installed, but quality varies. Cloud TTS may offer consistent voice quality but needs network, incurs cost and sends text to a provider. No TTS removes a stated Must Have.

**Recommendation and exact proposed value.** Android platform TextToSpeech, Arabic installed voice, play/stop controls. When an Arabic voice is unavailable, show a clear unavailable state. Never pass verse text to TTS and never use synthetic recitation as fallback.

**Dependencies and risks.** Lesson content types must separate explanation from Qurâ€™anic text. A cloud option would add privacy and data-transfer review.

**Owner approval**  
Proposed value: `Android platform TextToSpeech; Arabic installed voice; play and stop controls; Qurâ€™anic text is excluded from TTS input.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-10 â€” Android compatibility

**Meaning and importance.** Sets the oldest installable Android version and the device/OS test matrix. Lower minimums increase reach and compatibility work; higher minimums reduce legacy support while excluding older devices.

**Alternatives.** API 26 (Android 8.0) matches the registerâ€™s proposed default and preserves the broadest reach among these choices, but creates a longer legacy-device test tail. API 28 removes two older platform generations but excludes Android 8.x without source evidence that those learners are unimportant. API 29 or higher further narrows support and test burden but excludes more low-cost/older phones without a stated requirement.

**Recommendation and exact proposed value.** `minSdk 26`. Target the latest stable Android API permitted by Google Play at each release; API 37 is the proposed initial target if stable and policy-compliant. Test a small-width phone at the minimum API, a mainstream phone at API 33â€“35, a current phone at API 37, and a 600dp+ tablet at API 35â€“37. Include RTL, font scales 1.3x/2.0x, resizing, offline behavior and audio failures. Select exact models from the ownerâ€™s intended market and available test devices; none are specified.

**Dependencies and risks.** No device-distribution or launch-market evidence exists. An API 26 reach advantage is plausible but unmeasured. Recheck the Google Play target rule before release. Current references: [Android 17/API 37](https://developer.android.com/blog/posts/android-17-is-here), [Google Play target API policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-US-u-mu-fahrenhe).

**Owner approval**  
Proposed value: `minSdk 26 (Android 8.0); target latest stable Play-compliant API at release (API 37 for the planned initial release if stable and compliant); test small-width minimum-API phone, mainstream API 33â€“35 phone, current API 37 phone and 600dp+ API 35â€“37 tablet; verify RTL and 1.3x/2.0x text.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-12 â€” Audio format and limits

**Meaning and importance.** Defines audio encoding, bitrate, maximum size and rendition count, affecting quality, storage, download cost and device support.

**Alternatives.** AAC-LC/M4A mono 128 kbps with a 10 MB cap gives broad compatibility and controlled downloads. MP3 is widely supported but may be less efficient. Opus can be efficient but adds compatibility/packaging checks. Higher bitrates or multiple renditions may improve quality/choice but increase storage, transcoding and QA work.

**Owner-approved value (2026-12-30).** AAC-LC in M4A, mono, 128 kbps, maximum 10 MB per asset, one delivery rendition. Validate an actual converted sample before release for preserved clarity/recitation. Flag oversize assets for review and never silently degrade quality. Retain a source master only if supplied and permitted. D-11 identity and rights evidence remain separate and unresolved; no recording is thereby approved.

**Dependencies and risks.** Reciter/source rights, offline policy and cloud storage/egress budget. If an approved long example exceeds 10 MB, obtain a content-owner decision rather than silently changing quality.

**Owner approval recorded:** APPROVED. Project owner; name not supplied. Date: 2026-12-30.

### D-14 â€” Completion and resume

**Meaning and importance.** Defines lesson completion and resolution of progress updates from offline or multiple devices.

**Alternatives.** Explicit completion is understandable but requires an action. Auto-completion at the last block is convenient but needs a definition of â€œlast.â€ Requiring every example/audio is stricter and not supported by a supplied rule.

**Recommendation and exact proposed value.** Explicit â€œmark completeâ€; only published lessons can be completed; resume by content block; sync never removes completion; newest position wins. Define deterministic ties using server ordering/version and idempotent writes.

**Dependencies and risks.** Offline outbox, lesson retirement and definition of published content. Conflict rules must be implemented and tested rather than inferred by client time alone.

**Owner approval**  
Proposed value: `Explicit mark complete; only published lessons can be completed; resume by content block; sync never removes completion; newest position wins with deterministic server tie handling.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-16 â€” Dictionary source and search

**Meaning and importance.** Selects dictionary content source, lookup behavior and configured lesson links.

**Alternatives.** Browse-only is simple but less discoverable. Literal search preserves spelling distinctions but can miss a term when a learner omits marks. Search ignoring diacritics improves matching but can collide. External dictionaries introduce rights and availability risks; reviewed internal entries need authoring/review effort.

**Recommendation and exact proposed value.** Use approved internal entries; search ignores Arabic diacritics for matching only; preserve stored/display text exactly; show only configured inline links. This search behavior does not rewrite Qurâ€™anic text.

**Dependencies and risks.** Approved terminology, reviewer workflow and authoring screens. A separate search key/index must be used so display content remains unchanged.

**Owner approval**  
Proposed value: `Approved internal dictionary; search ignores diacritics for matching only; display stored text unchanged; render configured inline links only.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-17 â€” Roles and admin platform

**Meaning and importance.** Defines roles, authority to edit/review/publish, and admin interface. Errors here can expose unpublished religious content or allow unauthorized publication.

**Alternatives considered before approval.** The earlier four-role recommendation separated duties. The owner selected the two-role model below. The earlier alternatives are historical and are superseded for D-17.

**Owner-approved value.** Exactly `ADMIN` and `LEARNER`. `ADMIN` has all administrative/management capabilities; `LEARNER` has learner-facing functions and own-data access. There are no separate Content Manager, Reviewer, System Admin, publisher roles or assignable permission groups. Use responsive web administration, backend checks on every request, current server-side role assignments, learner ownership checks, and Published-only learner catalog. D-17 excludes mandatory multi-person approval. Qualified verification remains a content governance requirement; the ADMIN role does not certify qualification.

**Dependencies and risks.** D-19 qualification/evidence and rejection workflow and D-25 privacy remain pending. D-28 retirement behavior is approved. Negative authorization tests are required. Role assignment and revocation must be audited. The decision is in the Decision Register and `D-17_TWO_ROLE_AUTHORIZATION_SPEC.md`.

**Owner approval recorded**
Proposed value: `Exactly ADMIN and LEARNER; ADMIN has all administrative/management operations; learner has learner-facing functions and own-data access; no other role or assignable permission group; all admin endpoints require ADMIN; learner records are ownership-checked; learners receive Published content only; role changes apply next request; no mandatory multi-person approval; responsive web admin.`
Status: APPROVED
Approver: Project owner (explicit decision in chat; name not supplied)  Approval date: 2026-12-26

### D-28 â€” Retiring published content

**Meaning and importance.** Determines immediate removal, audit behavior and whether retired material can return.

**Alternatives.** Immediate retirement responds quickly to inaccurate or unsafe material. Scheduled sunset allows communication but keeps content live longer. Hiding only from new requests preserves old access but can continue exposing a known issue.

**Owner-approved value (2026-12-30).** ADMIN may temporarily hide/disable published content; preserve version, history and audit, and do not serve it as Published. Reactivation requires review and approval. A tombstone applies at the next successful sync; disconnected devices cannot receive it until reconnect. A new version is not required solely for each reactivation.

**Dependencies and risks.** A disconnected device cannot receive a retirement tombstone until reconnect. D-07's other offline behavior remains pending; this approved D-28 value does not settle it.

**Owner approval recorded:** APPROVED. Project owner; name not supplied. Date: 2026-12-30.

### D-29 â€” Single combining-mark highlighting

**Meaning and importance.** Determines the visual span when a Tajweed annotation points at a single Arabic combining mark. Mark-only color may not render reliably across shaping engines and fonts.

**Alternatives.** A mark-only overlay is semantically precise but can detach from the base letter or render inconsistently. Whole-grapheme highlighting is robust but visually broader. Rejecting mark-only annotations avoids ambiguity but limits authoring.

**Recommendation and exact proposed value.** Highlight the full grapheme cluster for a single combining-mark annotation, subject to qualified reviewer approval; keep offsets grapheme-safe and use a label/legend for the rule.

**Dependencies and risks.** Approved verse source and font, display surface and reviewer validation. Never change stored verse text.

**Owner approval**  
Proposed value: `Highlight the entire grapheme cluster for a single combining-mark annotation; qualified reviewer approves the visual convention.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________  
Qualified reviewer name: _____________________  Reviewer date: __________________

### D-30 â€” CMS authoring, reward config and analytics export

**Meaning and importance.** Sets the minimum admin capabilities for Tajweed rules, dictionary, reciters and disclaimer, reward configuration and aggregate analytics.

**Alternatives.** Full screens for every task are convenient but expensive. Minimal reviewed CMS screens reduce custom work. Command/config-only authoring for all content is difficult to audit and error-prone. A full analytics dashboard costs more than an aggregate endpoint/export.

**Recommendation and exact proposed value.** Minimal CMS screens for rules, dictionary entries, reciters and disclaimer using the existing review workflow; versioned reward configuration via audited admin command/configuration; aggregate read-only analytics endpoint and export; no dashboard. Do not create seed content or reward values.

**Dependencies and risks.** Role permissions, required metadata, review workflow, owner-provided reward catalogue, and privacy-approved analytics. The command path must be access-controlled, repeatable and audited.

**Owner approval**  
Proposed value: `Use minimal CMS screens for rules/dictionary/reciters/disclaimer on the reviewed content workflow; versioned reward configuration via audited admin command; aggregate read-only analytics endpoint and export; no dashboard.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

## 2. Product and content decisions

These decisions define educational scope, curriculum/content, learner-facing behavior, governance or product identity. The owner supplies product values; qualified reviewers supply religious and educational approvals where called out.

### D-00 â€” Assessments and gated unlocking

**Meaning and importance.** Resolves whether assessment creation, quizzes and assessment-gated progression enter V1. The source material has a direct conflict; adding this scope changes content operations, data, UI and acceptance tests.

**Alternatives.** Include assessments and gating; include assessments without gating; exclude both. Inclusion may provide checks but adds unapproved educational rules and cost. Gating can block learner progression. Exclusion preserves confirmed scope while leaving the conditional stories out.

**Recommendation and exact proposed value.** Exclude assessment authoring and assessment-gated unlocking from V1; retain the story that records the scope decision. This follows the conditional scope rule while the decision is pending.

**Dependencies and risks.** Curriculum rules and reviewer-authored content. Any later inclusion requires an explicit scope revision and completed assessment rules.

**Owner approval**  
Proposed value: `Exclude assessments and assessment-gated unlocking from V1.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-03 â€” Profile fields

**Meaning and importance.** Determines what personal profile information is collected.

**Alternatives.** No profile, optional display name, or more learner/demographic fields. Additional fields may personalize but increase privacy and deletion work without a stated V1 requirement.

**Recommendation and exact proposed value.** Optional display name; email shown read-only. Do not add demographics or other profile fields without an approved need.

**Dependencies and risks.** Privacy, retention and account deletion. Avoid collecting unnecessary personal data.

**Owner approval**  
Proposed value: `Optional display name; email shown read-only.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-04 â€” Preferences

**Meaning and importance.** Defines settings that learners can change and that might need persistence/sync.

**Alternatives.** No stored preferences; theme, font size, playback speed, notifications or alternate language. Each setting adds data and test paths. The guide already sets Arabic as the default and supports system text scaling.

**Recommendation and exact proposed value.** No stored learning preferences in V1; retain a settings framework only. Respect Android system font scaling and system dark mode without inventing preference fields.

**Dependencies and risks.** Visual identity and accessibility validation. If system settings do not meet a demonstrated need, owner can add a specific preference.

**Owner approval**  
Proposed value: `No stored learning preferences in V1; retain settings framework only; honor system font scale and theme.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________

### D-05 â€” Curriculum

**Meaning and importance.** Defines approved curriculum source, sequence, segmentation and depth. It is the educational product, not an engineering choice.

**Alternatives.** A qualified reviewer/content lead supplies an authored curriculum; adopt an existing licensed/approved curriculum; use an owner-approved hybrid. Each requires source/provenance and rights review. Engineering cannot invent lesson order or Tajweed content.

**Recommendation and exact proposed value.** No engineering default. Require a versioned approved curriculum from the qualified reviewer and Content Lead before content release.

**Dependencies and risks.** Verified verse source, recitation, metadata and reviewer workflow. Content absence blocks release content, not synthetic engineering fixtures.

**Owner and reviewer approval**  
Proposed value: `[Approved curriculum source/version, ordered stages/topics/lessons, segmentation and depth supplied by the qualified reviewer/content lead.]`  
Project owner name: __________________________  Approval date: __________________  
Qualified reviewer/content lead name: __________________________  Approval date: __________________

### D-06 â€” References and citations

**Meaning and importance.** Determines if lessons may show sources/resources and what metadata authors must provide.

**Alternatives.** No references; optional approved references; references required on every lesson; inline citations. No references conflicts with the project brief. Requiring citations everywhere increases authoring work without an explicit source rule.

**Owner-approved value (2026-12-30).** References/resources are optional and display only when supplied and approved. Supplied resources require their approved metadata; do not fabricate missing references and their absence does not block publication.

**Dependencies and risks.** Required metadata and authoring screens. Do not create a citation or claim a source not supplied.

**Owner approval recorded:** APPROVED. Project owner; name not supplied. Date: 2026-12-30.

### D-09 â€” Verified Qurâ€™anic source

**Meaning and importance.** Identifies exact approved source/edition and qualified editorial/import process. It is a content-integrity release gate.

**Alternatives.** A reviewer-approved licensed digital edition; a reviewer-verified authoritative print edition imported under controlled checks; another source proposed by the qualified reviewer with rights and provenance. A public API or file is not automatically approved.

**Recommendation and exact proposed value.** Do not select a source by engineering judgment. Qualified reviewer and Content Lead supply source, edition/riwayah, rights, checksum/import method, verification and correction process. Store/transmit text exactly; do not normalize, trim, transform or reconstruct it.

**Dependencies and risks.** Font/rendering, highlight spans, audio alignment and required metadata. No production verse content before signed approval and checksum evidence.

**Owner and reviewer approval**  
Proposed value: `[Named source, edition/riwayah, rights reference, import/checksum procedure and qualified editorial verification process.]`  
Project owner name: __________________________  Approval date: __________________  
Qualified reviewer name: _____________________  Approval date: __________________

### D-11 â€” Reciters and recording rights

**Meaning and importance.** Determines human reciters, recording model, qualification/ijazah evidence and permitted use/download rights.

**Alternatives.** Dedicated short recordings per example align directly to lesson spans and are easier to download but need recording effort. A full-surah/corpus model can reduce production overhead but needs segmentation/alignment and rights proof. A licensed existing corpus is viable only if use and download rights are explicit.

**Recommendation and exact proposed value.** Dedicated short clips are technically preferred for lesson examples. Do not name a reciter or assert qualification/rights without owner and qualified reviewer evidence.

**Dependencies and risks.** Audio format/size, metadata and review governance. No synthetic fallback.

**Owner and reviewer approval**  
Proposed value: `[Named reciter(s), qualification/ijazah evidence, dedicated-clip or corpus model, source, and explicit streaming/download rights.]`  
Project owner name: __________________________  Approval date: __________________  
Qualified reviewer name: _____________________  Approval date: __________________

### D-13 â€” Assessment rules

**Meaning and importance.** If assessments enter V1, defines question content/type, pass criteria, retries, feedback and progression.

**Alternatives.** Not applicable if assessments are excluded; otherwise fixed rules or owner-configurable rules. Fixed rules are simpler; configurable rules are adaptable but add authoring and validation work. The source provides no pass thresholds or question content.

**Recommendation and exact proposed value.** Not applicable if the owner excludes assessments. If assessment scope is later approved, obtain qualified educational rules before building them; do not invent score, retry or question content.

**Dependencies and risks.** Assessment scope, curriculum and reviewer-supplied questions.

**Owner approval**  
Proposed value: `Not applicable because the proposed V1 scope excludes assessments.`  
Approve: â˜ Yes  â˜ No  â˜ Amend  
Approver name: ______________________________  Approval date: __________________  
If scope changes, replacement rule values supplied by: __________________________

### D-15 â€” Levels and rewards

**Meaning and importance.** Defines level thresholds and reward catalogue, affecting progress UI and learner motivation.

**Alternatives.** Owner-defined thresholds/catalogue; an engine with no rules; arbitrary engineering defaults. Arbitrary defaults invent policy. An empty engine avoids invention but does not provide a visible reward experience.

**Recommendation and exact proposed value.** Require owner/content lead values and keep rules data-driven. If values are not supplied, defer visible rewards rather than display empty or invented rewards.

**Dependencies and risks.** Completion semantics and privacy around progress. A config/command pathway alone cannot supply product values.

**Owner approval**  
Proposed value: `[Owner-supplied level thresholds, qualifying events, reward names/criteria and reset rules.]`  
Approver name: ______________________________  Approval date: __________________

### D-18 â€” Required content metadata

**Meaning and importance.** Sets minimum authoring data needed for review, provenance, audio rights and resource verification.

**Alternatives.** Use the proposed minimum; reduce fields (less CMS burden but weaker auditability); require expansive metadata (stronger records but more effort). Empty optional resources should remain absent, not receive fake values.

**Owner-approved value (2026-12-30).** Always require verse reference, Tajweed rule name, span and explanation. Require audio metadata when audio is supplied and resource metadata when a resource is supplied. Do not create placeholders or infer qualification/rights.

**Dependencies and risks.** Curriculum, approved verse source, reciters/rights and reviewer process. These values must be supplied by content owners.

**Owner approval recorded:** APPROVED. Project owner; name not supplied. Date: 2026-12-30.

### D-19 â€” Reviewer governance

**Meaning and importance.** Defines qualification, quorum, rejection and dual-role rules for religious/educational content.

**Alternatives.** One qualified reviewer reduces delay and cost but concentrates error risk. A two-person quorum increases independence but requires more reviewers and slows publication. D-17 now explicitly excludes mandatory multi-person approval. The alternatives remain in this historical governance discussion; the qualification standard and rejection workflow remain pending.

**Remaining pending questions.** Define qualification/evidence and rejection workflow. D-17 does not create a reviewer role, separate permission group, or mandatory multi-person approval. No self-approval restriction is added by role-based authorization; ADMIN authorization still does not itself establish content accuracy or qualification.

**Dependencies and risks.** Curriculum, verse source, reciters, roles and audit. Engineering must not define religious qualifications.

**Owner and reviewer approval**  
Proposed value: `[Reviewer qualification/evidence standard]; one qualified approval for routine publication; rejection comment required; no self-approval; dual roles by explicit assignment; [content classes requiring a second reviewer].`  
Project owner name: __________________________  Approval date: __________________  
Qualified reviewer name: _____________________  Approval date: __________________

### D-22 â€” Educational disclaimer

**Meaning and importance.** Sets approved wording and placement for the statement that the app is an educational aid and does not replace a qualified teacher.

**Alternatives.** First-run only is visible initially but can be forgotten. About-only is easy to revisit but not prominent. Repeating a blocking modal is disruptive. First run plus persistent About and lesson-menu access balances visibility and access.

**Recommendation and exact proposed value.** Show owner-approved Arabic wording on first run and provide it in About and the lesson menu, without a repeated blocking modal. Engineering must not author religious wording.

**Dependencies and risks.** Qualified review of wording and visual/accessibility treatment.

**Owner and reviewer approval**  
Proposed value: `[Owner-approved Arabic disclaimer text and any approved translation]; display on first run, About and lesson menu without repeated blocking modal.`  
Project owner name: __________________________  Approval date: __________________  
Qualified reviewer name: _____________________  Approval date: __________________

### D-26 â€” Launch cohort, channels and success measures

**Meaning and importance.** Defines initial audience, geography, rollout/distribution and what counts as launch success.

**Alternatives.** A closed pilot limits exposure and supports feedback but delays reach. A public launch reaches more learners but increases content, support and policy risk. A staged rollout balances these at the cost of rollout coordination.

**Recommendation and exact proposed value.** Do not invent a cohort or success threshold. After content and privacy approvals, owner supplies cohort/geography, channel/stage and measurable goals. This decision does not redefine implementation acceptance.

**Dependencies and risks.** Approved content, privacy and defined analytics. The proposed 30-day schedule is unvalidated and is not a launch commitment.

**Owner approval**  
Proposed value: `[Launch cohort/geography, distribution channel and rollout stage, success metrics with definitions and target period.]`  
Approver name: ______________________________  Approval date: __________________

### D-27 â€” Visual identity

**Meaning and importance.** Establishes product personality, color palette, typography and component principles across learner and admin interfaces.

**Alternatives.** A quiet academic warm-neutral/navy/gold identity supports focus but can feel formal if spacing/motion are poor. Extensive ornament/calligraphy is distinctive but can distract, complicate layout and risk confusing decorative glyphs with approved Qurâ€™anic content. A bright gamified identity emphasizes progress but can make recitation feel competitive and depends on reward rules.

**Recommendation and exact proposed value.** Calm, respectful, clear, encouraging and teacherly. Light palette: background `#F7F5EF`, surface `#FFFFFF`, navy `#132B4A`, restrained gold `#765A13`, text `#17212B`/`#435160`. Dark palette: background `#101826`, surface `#192538`, text `#F3F4F6`/`#CBD5E1`, gold `#E5C56B`. Use Arabic-first scalable typography, Material 3, RTL start/end layouts, restrained motion, high contrast and non-color state cues. Keep Qurâ€™anic font and rule colors pending qualified content approval.

**Dependencies and risks.** Approved Qurâ€™anic source/font and highlighting rules; ad placement; tablet layouts. Suggested text/background pairs have calculated contrast above 4.5:1, but actual disabled, focus, border and selected states still need validation.

**Owner approval**  
Proposed value: `Approve the visual direction and tokens stated above; Qurâ€™anic font and Tajweed rule colors remain subject to qualified reviewer/content approval.`  
Approver name: ______________________________  Approval date: __________________  
Qualified reviewer name (for verse presentation): __________________  Review date: __________________

## 3. Legal and operational decisions

These decisions need privacy/legal review, owner budget/launch information, or provider/operations validation. Technical recommendations here are not legal advice, a cloud quote or authorization to deploy.

### D-20 â€” Advertising

**Meaning and importance.** Selects ad provider, formats, placements and consent/pre-roll behavior. Ads affect privacy, childrenâ€™s safeguards and lesson focus.

**Alternatives.** No ads avoids ad tracking and SDK overhead but removes the proposed revenue source. Contextual/non-personalized banners may fund the service with less interruption. Personalized ads add consent and profiling burden. Interstitial and pre-roll formats interrupt learning and conflict with the non-interference requirements.

**Recommendation and exact proposed value.** If ads remain in V1, Google AdMob contextual/non-personalized banners on curriculum/list screens only; no interstitial or pre-roll; never cover verse/highlight or interrupt recitation. Do not initialize/serve ads until privacy review determines audience and consent. If a compliant path is not approved, launch without ads.

**Dependencies and risks.** Audience age, launch countries, consent, ad SDK data processing and privacy policy. Child-directed status and a consent-management approach are unspecified.

**Owner and privacy/legal approval**  
Proposed value: `Google AdMob contextual/non-personalized banners on curriculum and list screens only; no interstitial/pre-roll; no ad over verse/highlight or during recitation; serving gated on documented privacy/audience approval.`  
Project owner name: __________________________  Approval date: __________________  
Privacy/legal reviewer name: __________________  Review date: __________________

### D-21 â€” Analytics

**Meaning and importance.** Defines event names/meaning, identifiers, consent and retention. It determines privacy exposure and whether product metrics are interpretable.

**Alternatives.** No analytics minimizes data but limits measurement. Minimal pseudonymous events support basic product measurement. Broad behavior analytics offers more detail but increases privacy risk, consent work and misuse surface.

**Recommendation and exact proposed value.** Limit events to `lesson_opened`, `lesson_completed`, `recitation_played`, `download_completed`; define each precisely; use pseudonymous IDs; retain 12 months only if privacy review approves. Exclude verse/audio text, email and ad identifiers. If consent is legally required, fail closed until it is obtained.

**Dependencies and risks.** Audience age, legal basis, consent, completion-event meaning and vendor/region choice. Retention must include backups, exports and deletion handling, not only the primary event table.

**Owner and privacy/legal approval**  
Proposed value: `Four events only (lesson_opened, lesson_completed, recitation_played, download_completed), definitions documented, pseudonymous IDs, 12-month retention subject to privacy/legal approval; exclude content text and direct identifiers.`  
Project owner name: __________________________  Approval date: __________________  
Privacy/legal reviewer name: __________________  Review date: __________________

### D-23 — Technology stack and providers

**Meaning and importance.** Confirms the existing application stack and chooses hosting, database, media storage and transactional email. It determines monthly cost, deployment workload, data location, privacy obligations and how portable the application remains.

**Alternatives.** (A) Preserve the current Kotlin/Compose, NestJS, PostgreSQL/Prisma and React/Vite stack and use a small managed platform footprint. (B) Supabase Pro combines managed PostgreSQL, auth and storage from a published $25/month but may duplicate the NestJS API/auth boundary; free pauses and lacks automatic backups. (C) Neon plus an API host can reduce intermittent database cost but splits providers and requires validating recovery and availability. (D) Cloudflare Workers/D1 has low entry cost but D1 is SQLite and requires changing the selected NestJS/PostgreSQL architecture. (E) Firebase has convenient mobile services but changes the relational data model and billing boundaries. (F) An all-free production stack has low nominal cost but pausing, expiry, backup and cap risks make it unsuitable for learner/account system-of-record data. AWS is excluded by the owner constraint for this review.

**Recommendation and exact proposed value.** The software stack is owner-approved: Kotlin/Jetpack Compose Android; TypeScript strict-mode NestJS modular monolith; PostgreSQL/Prisma; React/Vite Arabic RTL admin; OpenAPI 3. No hosting, database or media provider is approved. Compare Supabase, Cloudflare, Neon, Render and other suitable alternatives on realistic free-tier limitations, sustainable minimum cost, backup/recovery, privacy/data location and migration effort. AWS is excluded. Keep production email provider and region pending; put email behind a backend adapter and keep provider interfaces portable. Local PostgreSQL, MinIO and Mailpit remain local development services only. See `LOW_COST_ARCHITECTURE.md` for the comparison and list-price scenarios; its example costs are not a provider selection.

**Dependencies and risks.** D-25 must settle age audience, countries, lawful basis, retention, provider processing and residency; D-24 must settle SLO, backup, RPO/RTO and capacity. Actual audio size/traffic, learner volume, budget ceiling, account ownership and deployment skills are unknown. Render’s free database expires and free web services sleep; do not use them as production. Render paid recovery windows and R2 object recovery must be checked against owner-approved D-24 targets once set. Resend is only an email candidate: its published 30-day retention requires privacy review. No prices here are a quote or authorization to procure/deploy.

**Owner decision recorded: APPROVED WITH AMENDMENTS (software stack only; 2026-12-25; approver name not supplied).**  
Approved software values: `Android Kotlin + Jetpack Compose; backend NestJS + TypeScript; database PostgreSQL + Prisma; admin CMS React + Vite; API documentation OpenAPI 3.`  
Pending infrastructure value: `No hosting, database or media provider selected. Evaluate Supabase, Cloudflare, Neon, Render and suitable alternatives. Keep production email and deployment region pending. Use an email adapter and portable interfaces.`  
AWS excluded. Provider approval still requires budget, service-target, privacy and geography inputs.
### D-24 â€” Service targets and recovery

**Meaning and importance.** Establishes latency, availability, backups, RPO/RTO and capacity targets. These control database/hosting configuration and ongoing cost.

**Alternatives.** The proposed baseline is API p95 under 500 ms, 99.5% monthly availability, daily backups, RPO 24 hours and RTO 8 hours. Higher availability/faster recovery can improve resilience but costs more and needs more operations. Best-effort targets are cheaper but accept greater outage/data-loss risk. Current user volume and budget are unknown.

**Recommendation and exact proposed value.** Use the proposed baseline for V1 planning. Define measurement window, endpoints and exclusions; 99.5% permits about 3.6 hours downtime in a 30-day month. Run restore drills; daily backups alone do not prove an 8-hour RTO. Do not add multi-region until a requirement justifies it.

**Dependencies and risks.** Hosting region/provider, data classes, offline sync, progress conflict behavior, backup retention and budget. Capacity baseline needs an owner-supplied launch cohort and workload assumptions.

**Owner/operations approval**  
Proposed value: `API p95 <500 ms; 99.5% monthly availability; daily backups; RPO 24 hours; RTO 8 hours; capacity measured against an owner-supplied launch cohort.`  
Project owner name: __________________________  Approval date: __________________  
Operations validator name: ___________________  Validation date: __________________  
Capacity/budget assumptions supplied: _______________________________________________________________

### D-25 â€” Privacy, retention, children, deletion and policy

**Meaning and importance.** Defines intended ages/countries, lawful basis/consent, collected data, retention, account deletion, processors/transfers and privacy-policy ownership. It gates ads, analytics, account lifecycle and hosting region.

**Alternatives.** Adult-only launch; child-inclusive/general audience; defer launch until audience is defined. The owner preliminarily selected adults as the intended audience, but this is not a final approved audience or legal determination. Launch countries and applicable jurisdictions remain undecided. Retention may be minimal or purpose-bound. Deletion may retain only records legally required, with transparent retention. Privacy/legal review, consent, retention, account deletion and jurisdictional requirements remain unresolved.

**Recommendation and exact proposed value.** No legal default. Obtain privacy/legal review for age audience, launch countries, lawful basis/consent, retention schedule, processors/transfers, deletion workflow and privacy policy. Treat account deletion as a release requirement: Google Play requires in-app and external account-deletion request paths for apps that create accounts, plus deletion of associated data subject to disclosed legitimate retention. [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).

**Dependencies and risks.** Advertising, analytics, provider/region, sign-in, backups and store submission. Child audience changes SDK/ads and consent handling. This package does not pick a jurisdiction, age range or retention period.

**Owner and privacy/legal approval**  
Proposed value: `[Launch countries and age audience]; [lawful basis and consent rules]; [data categories, retention periods and deletion schedule]; in-app and external account-deletion path; [backup deletion/retention rule]; [privacy-policy owner and publication URL].`  
Project owner name: __________________________  Approval date: __________________  
Privacy/legal reviewer name: __________________  Review date: __________________

## Dependency order and unresolved inputs

1. Resolve privacy scope, age audience, launch countries and data handling before enabling ads/analytics or selecting a production region.
2. Resolve reviewer/content inputs for curriculum, Qurâ€™anic source, reciters/rights and reviewer qualifications before authoring/releasing real educational content.
3. Resolve content metadata and reviewer workflow before CMS publication; resolve source/font and highlighting together before rendering approved verses.
4. Resolve download/sign-out deletion and retirement behavior together. A disconnected device cannot receive a retirement notice; the owner must explicitly choose local byte deletion semantics.
5. Resolve service targets, region, budget ceiling, traffic and audio egress before committing to a production cloud footprint or cost estimate.
6. Reward configuration depends on owner-supplied thresholds/catalogue; the technical configuration path cannot fill in those values.

### Backlog dependency correction

The historical US-066 defect was resolved on 2026-12-26. The actual dangling dependencies were US-050 → US-066 and US-062 → US-066; US-002 and US-040 were existing valid prerequisites. The backlog now lists US-050 → US-002 and US-062 → US-040, US-063. No new story was created and the 65-story/205-criterion counts are unchanged. See `US_066_DEFECT_RESOLUTION.md`.

### Schedule statement

The SRSâ€™s 30-day schedule is a proposal and OI-20 marks feasibility unvalidated. This package makes no schedule commitment.

## Owner approval section

Use the proposed value under each entry. The fields above are intentionally blank. To approve a value, the owner should mark â€œYes,â€ provide a separate approver name and date, and then record the approval in the Decision Register. Use â€œAmendâ€ and write the replacement exact value if changes are required. Where a qualified reviewer, privacy/legal specialist, cloud validator or finance input is required, their separate name/date fields must also be completed before dependent work starts.

**Package-level owner acknowledgment (not a decision approval):**  
I reviewed this package and understand that recommendations are not approvals.  
Owner name: ______________________________  Date: __________________  
Notes / decisions to amend: ________________________________________________________________________


