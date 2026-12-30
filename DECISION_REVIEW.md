> **Decision update (2026-12-25):** The project owner approved D-10, D-27 with content-related reservations, and the D-23 software stack with amendments. D-23 infrastructure-provider selection remains pending. AWS is completely excluded. The former AWS recommendation is withdrawn; use `DECISION_APPROVAL_PACKAGE_ENGINEERING_FINAL.md` and `LOW_COST_ARCHITECTURE.md` for the current provider comparison. The owner name was not supplied.

# QRL Decision Review

> **Owner-choice update (2026-12-30):** The project owner supplied preliminary selections for D-00, D-05 through D-09, D-11 through D-16, D-19 through D-26 and D-29; those remain proposals, not approvals. D-06, D-12, D-18 and D-28 were subsequently explicitly approved on 2026-12-30, and D-30 remains approved. The authoritative statuses and wording are in `implementation-prompts/02_DECISION_REGISTER.md`. Historical “Exact approval” snippets below are templates only where the register does not record approval; approved decisions supersede conflicting recommendations.

> **Owner decision update (2026-12-26):** The project owner explicitly approved D-17 with exactly two application roles, `ADMIN` and `LEARNER`. ADMIN owns all administrative and CMS operations; LEARNER has learner-facing functions and own-data access. No separate Content Manager, Reviewer, System Admin, publisher role, permission group, or mandatory multi-person approval is authorized. This decision supersedes the earlier four-role recommendation below. Qualified content verification remains a governance requirement; D-19's qualification/evidence and rejection details remain pending. See `D-17_TWO_ROLE_AUTHORIZATION_SPEC.md`.

**Prepared:** 25 December 2026  
**Purpose:** Owner review of the 31 pending entries in `implementation-prompts/02_DECISION_REGISTER.md`.  
**Decision state:** Recommendations only. Nothing in this document approves a decision or edits the register.

## Basis and limits

I reviewed the SRS, User Stories Backlog, master guide, architecture and requirements analysis, traceability matrix, implementation sequence, and all rows in the Decision Register. The sources count 62 functional requirements, 24 non-functional requirements, 10 business rules, 65 stories, and 205 story acceptance criteria. The SRS additionally has 20 SRS-level acceptance criteria. The backlog's US-066 dependency defect was resolved on 2026-12-26: US-050 now depends on US-002, and US-062 depends on US-040 and US-063. No story was added. See `US_066_DEFECT_RESOLUTION.md`.

The current product facts support an Arabic-first Android app, a responsive web CMS, a single backend team, a modular monolith, PostgreSQL, private object storage, human recitation audio, offline learning, and server-side authorization. They do not specify a cloud account or cloud skills, monthly budget, launch geography, data-residency rule, expected learner count, audio library size or egress, or device-distribution evidence. The owner preliminarily selected adults as the intended audience on 2026-12-30, but D-25 remains pending legal/privacy review and launch-country decisions. Those omissions prevent a reliable cost estimate or final region choice. Recommendations below use the projectâ€™s stated V1 scope and label the choices that still require owner or qualified-specialist input.

Googleâ€™s current platform documentation identifies Android 17 as API 37. Google Playâ€™s published policy requires new apps and updates to target API 36 or higher from 31 August 2026; API 37 is the current target recommendation here, subject to rechecking the Play rule at submission time. [Android 17 release](https://developer.android.com/blog/posts/android-17-is-here), [Google Play target API policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-US-u-mu-fahrenhe).

## Executive recommendations

| Decision | Recommendation in brief | Gate / dependency |
|---|---|---|
| D-23 | Keep the specified app/API/database/admin stack; proposed low-cost hosting is paid Render API + PostgreSQL, Cloudflare Pages and private R2; email and region stay pending owner/privacy review. | D-24/D-25, budget, audience geography and traffic inputs remain required. See `DECISION_APPROVAL_PACKAGE_ENGINEERING_FINAL.md` and `LOW_COST_ARCHITECTURE.md`. |`r`n| D-10 | `minSdk 26` (Android 8.0); target API 37 at release if stable and Play compliant. Test minimum API, common phone, current phone, tablet, RTL and large text. | Owner confirms that preserving the registerâ€™s broad compatibility recommendation is preferred to a higher security/maintenance floor. Validate against actual audience device data when available. |
| D-27 | Calm academic identity: deep navy, warm ivory, restrained accessible gold; Arabic-first typography; verse rendering isolated behind D-09 approval; responsive, low-distraction layouts. | Owner approves palette/personality; reviewer/content lead approves Qurâ€™anic font and highlighting presentation under D-09/D-29. |

## D-23 — Technology stack and providers

The owner approved the existing Kotlin/Compose, NestJS/TypeScript, PostgreSQL/Prisma, React/Vite and OpenAPI 3 software stack. No hosting, database or media provider was approved. AWS is excluded. Compare Supabase, Cloudflare, Neon, Render and other suitable options against free-tier limits, sustainable cost, backups/recovery, data location and portability. Production email and deployment region remain pending. See `DECISION_APPROVAL_PACKAGE_ENGINEERING_FINAL.md` and `LOW_COST_ARCHITECTURE.md` for the recorded scope.
## D-10 â€” Android compatibility

### Meaning and project impact

D-10 fixes the oldest Android API the app supports and what devices/OS versions the team must test. A lower minimum reaches more older and lower-cost phones but increases compatibility testing and runs on operating systems that may no longer receive vendor security updates. A higher minimum reduces the test surface and legacy defects but excludes learners. `minSdk` controls installation compatibility; `targetSdk` controls behavior/policy compatibility and is separate.

### Options

| Option | Advantages | Disadvantages |
|---|---|---|
| API 26 (Android 8.0) | Matches the registerâ€™s proposed default; broadest reach among the considered modern Android choices; fits Media3, Compose and offline features without a known requirement for a newer floor. | Long-lived older OS/device support burden; vendor patches and performance vary; oldest physical test hardware may be hard to source. |
| API 28 (Android 9) | Removes two older platform generations; modestly narrows testing and legacy behavior. | Excludes Android 8.x learners; no source requirement demonstrates the tradeoff is worthwhile. |
| API 29 (Android 10) or higher | Shorter legacy support tail and potentially better device security/behavior baseline. | Greater exclusion of low-cost/older devices; no audience distribution evidence or required Android API justifies the loss. |

### Recommendation and test matrix

Recommend **minSdk 26**, **targetSdk 37** for the first public release if API 37 is stable for the release toolchain and remains Play-compliant. Reconfirm Google Playâ€™s target rule before submission; as of the cited policy, API 36 is the minimum for new submissions from 31 August 2026. Keep target SDK updates on a yearly maintenance track.

Practical matrix:

| Lane | Device class | OS/API | What it covers |
|---|---|---|---|
| Minimum floor | Small-width phone; emulator plus a physical low-cost device if available | API 26 | Install/start, RTL navigation, scalable text, audio, Room/offline, low-memory and lifecycle behavior. |
| Common phone | Medium-width mainstream phone | API 33â€“35 | Main learner flows, audio focus/background behavior, downloads, current WebView/TTS variation and supported RTL fonts. |
| Current phone | Current Pixel or equivalent | API 37 | Latest target behavior, permissions, modern media behavior, and Play-target regression. |
| Tablet | 600dp+ tablet in portrait and landscape | API 35â€“37 | Adaptive layout, content reading, split/expanded widths and large text. |

Run automated emulator checks at API 26, API 33/35 and API 37. Keep at least one real phone and one real tablet in the manual release pass. For every lane, verify Arabic RTL, font scale 1.3x and 2.0x, orientation/resize, offline access, and playback/download failure states. Exact models should be selected from the ownerâ€™s intended market and available test devices; none are named in the source documents.

Android guidance recommends adaptive layouts and layered, unidirectional data flow; the proposed Compose/MVVM design supports that direction. [Android architecture guidance](https://developer.android.com/topic/architecture).

### Risks and exact owner approval requested

There is no store-install base, user device survey, launch-market definition or device lab inventory. Therefore the API 26 reach benefit is plausible but not measured. If an audience/device survey shows that API 26 is immaterial or creates unacceptable support burden, revise before implementation.

`D-10 = APPROVED â€” minSdk 26 (Android 8.0); target the latest stable Android API permitted by Google Play at each release (API 37 for the planned initial release if stable and policy-compliant); test a small-width phone at the minimum API, a mainstream phone at API 33â€“35, a current phone at API 37, and a 600dp+ tablet at API 35â€“37, including RTL and 1.3x/2.0x text.`

## D-27 â€” Visual identity

### Meaning and project impact

D-27 sets the appâ€™s visual tone, reusable colors, typography and component behavior. It affects trust, Arabic reading comfort, accessibility, consistency between learner app and admin, and whether Tajweed markings remain legible. The identity must keep the lesson and verse as the visual focus; it must not imply that decorative treatment is religious content or alter Qurâ€™anic characters.

### Options

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. Quiet academic, warm neutral with navy and restrained gold â€” recommended** | Supports focused study and trust; clear hierarchy for lesson text; gold can signal selected/important actions without coloring every screen; works for learner and admin interfaces. | Can feel formal if spacing, illustrations and motion are too sparse; gold must be tested against each background. |
| B. Traditional ornamental identity with extensive calligraphy/patterns | Strong cultural cue and brand distinctiveness. | Risks distracting from instruction, complicates localization/layout and risks mixing decorative glyphs with approved Qurâ€™anic rendering. Requires approved artwork and careful contrast. |
| C. Bright gamified identity | Can make progress and rewards immediately visible. | Risks making recitation feel like a game, encouraging competition, and shifting attention from content; conflicts with a calm learning aid and rewards are not yet defined (D-15). |

### Recommended visual system

**Personality:** calm, respectful, clear, encouraging and teacherly. Use restrained motion; no celebratory effects over verse content, audio controls or reading flows. Use illustration only when it explains navigation or learning state.

**Palette:**

| Token | Light | Dark | Use |
|---|---|---|---|
| Primary navy | `#132B4A` | `#E5C56B` | Primary action/brand in light mode; warm-gold primary action in dark mode. |
| Accent gold | `#765A13` | `#E5C56B` | Secondary emphasis, progress, selected state; never the only cue. |
| Background | `#F7F5EF` | `#101826` | Warm neutral light canvas; deep blue-charcoal dark canvas. |
| Surface | `#FFFFFF` | `#192538` | Cards, dialogs and reading containers. |
| Main text | `#17212B` | `#F3F4F6` | Primary lesson/UI text. |
| Secondary text | `#435160` | `#CBD5E1` | Supporting labels and explanations. |

The suggested foreground/background pairs have calculated WCAG contrast above 4.5:1 (main/secondary text in light and dark; gold on white; white on navy; gold on dark surface). Validate actual component states, disabled text, borders and focus indicators when tokenized. Do not communicate success/error/current selection using color alone. Use text, icon and state shape as well.

**Typography:** use a legible Arabic UI family such as Noto Sans Arabic/system Arabic for navigation, controls and educational explanation; use platform-scalable system sizing and generous line height. Keep Latin numerals/technical labels aligned with the chosen locale rules. For Qurâ€™anic text, do not select a font or substitute glyphs here: D-09 must approve the source/edition and the qualified reviewer must validate the actual font and rendering with imported approved text. Preserve text bytes/code points and diacritics; do not normalize, trim, transform, or use font-driven substitutions.

**Layout and interaction:** Arabic is the default locale and root direction is RTL; use logical start/end. Use Material 3 components with an owned token layer. Prefer a single clear primary action, readable lesson blocks, a persistent but unobtrusive player, and explicit loading/empty/offline/error states. Tablet layouts should widen content carefully rather than stretching line lengths. Support system font scaling and screen readers. Verse text and highlights need a dedicated high-contrast reading surface and must remain unobscured by ads.

**Tajweed highlights:** follow approved annotation colors/labels from content; give every rule a non-color cue such as an accessible label or legend. Verify light/dark contrast and Arabic shaping. D-29 decides whether a diacritic-only annotation expands to the whole grapheme cluster.

### Dependencies and exact owner approval requested

The UI language defaults to Arabic per the guide; additional locales are unknown. Adults are the owner’s preliminary intended audience, but D-25 is not approved and legal/privacy plus launch-country decisions remain open. Qurâ€™anic script/font is explicitly dependent on D-09; detailed highlighting depends on D-29; ad slots depend on D-20/D-25. The palette above does not approve any Qurâ€™anic text styling or Tajweed rule color.

`D-27 = APPROVED â€” quiet academic identity with light background #F7F5EF, white surfaces, navy #132B4A, restrained gold #765A13, text #17212B/#435160; dark background #101826 and surface #192538 with text #F3F4F6/#CBD5E1 and gold #E5C56B; Arabic-first scalable typography, Material 3, RTL start/end layouts, calm motion, accessibility-first contrast and non-color state cues. Qurâ€™anic font and rule colors remain subject to D-09/D-29 approval.`

## Remaining pending decisions

The following recommendations do not change any register status. Religious/editorial decisions remain with the qualified reviewer/content lead; privacy/legal decisions remain with qualified privacy/legal counsel.

### D-00 â€” Assessments and gated unlocking

- **Meaning / why:** whether assessment authoring, quizzes and pass-gated lesson progression enter V1. This is the documented Q27-versus-brief conflict and changes content operations, curriculum behavior, schema, UI and tests.
- **Options:** include assessments and gating, include assessments without gating, or exclude both from V1. Including them supports formative checks but costs more and requires assessment rules/content; gating can block learning and offline progression. Excluding them preserves the confirmed baseline and avoids unresolved religious/educational rules.
- **Recommendation:** exclude assessment authoring and gated unlocking from V1; keep US-039â€™s scope decision record. This matches the conditional scope and the instruction not to build while D-00 is pending.
- **Dependencies / risks:** D-13, D-05, reviewer-authored question content and progression rules. Any later inclusion requires a controlled scope revision.
- **Exact approval:** `D-00 = APPROVED â€” exclude assessments and assessment-gated unlocking from V1.`

### D-01 â€” Sign-in and registration

- **Meaning / why:** account identifier, credential type, required fields, verification and password rules determine authentication UX and security implementation.
- **Options:** email/password; phone/OTP; federated sign-in; passwordless email link. Email/password matches current SRS and recovery flow, uses a known backend security model, and has no external identity dependency; it adds password support and email deliverability. Phone adds SMS cost and number coverage; social login adds providers and policy coupling; passwordless depends on email delivery each time.
- **Recommendation:** email/password, email verification required, minimum 10 characters as the register proposes. Keep passwords Argon2id-hashed, auth rate-limited and errors non-enumerating; do not use a client-only identity source.
- **Dependencies / risks:** D-02 email recovery; D-23 email provider/domain; D-25 retention and deletion. Minimum length alone is not a complete credential policy.
- **Exact approval:** `D-01 = APPROVED â€” email and password; email verification required; minimum password length 10 characters.`

### D-02 â€” Recovery

- **Meaning / why:** establishes how a locked-out learner proves account control and how long recovery credentials remain valid.
- **Options:** emailed single-use link (low friction, email dependency); emailed code (easy on mobile but phishable/replay-prone if poorly implemented); support-mediated recovery (high operations burden); no recovery (unacceptable for account-bound progress).
- **Recommendation:** single-use emailed link expiring after 30 minutes; store only a hash, consume once, invalidate old sessions as policy specifies, and show the same request response whether an address exists.
- **Dependencies / risks:** D-01, D-23 sender configuration/deliverability, D-25. Email compromise remains account compromise risk.
- **Exact approval:** `D-02 = APPROVED â€” single-use emailed recovery link, expires in 30 minutes.`

### D-03 â€” Profile fields

- **Meaning / why:** determines which learner personal data is collected and maintained.
- **Options:** no profile, optional display name, or additional demographic/learning fields. More fields can personalize but increase privacy, validation and deletion work with no stated V1 need.
- **Recommendation:** optional display name; email shown read-only. Do not collect age, location, gender or other fields without an approved requirement.
- **Dependencies / risks:** D-25 privacy/deletion and D-01 account identity.
- **Approved value (owner-confirmed 2026-12-29; name not supplied):** Optional editable display name; email visible read-only; no additional profile fields beyond approved requirements.

### D-04 â€” Preferences

- **Meaning / why:** identifies learner-controlled settings and what must sync or persist.
- **Options:** no stored preferences; theme; font size; playback speed; notification settings; language. Each additional setting adds UI, data and test paths. The guide requires Arabic default; the project does not specify alternate locales or notification behavior.
- **Recommendation:** no stored learner preferences in V1; retain a settings framework only. Respect Android system font scaling and system dark mode without inventing app-level preference fields.
- **Dependencies / risks:** D-27 theme system. If accessibility needs are unmet by system settings, bring a concrete requirement back before implementation.
- **Approved value (owner-confirmed 2026-12-29; name not supplied):** No customizable learning preferences in V1; retain the settings framework for future extensibility; no additional V1 preference controls.

### D-05 â€” Curriculum

- **Meaning / why:** approved source, ordered stages/topics/lessons, segmentation and teaching depth define the educational product itself.
- **Options:** qualified reviewer/content lead supplies an authored curriculum; adopt an existing licensed/approved curriculum; build an owner-approved hybrid. Engineers cannot decide order or Tajweed teaching content.
- **Recommendation:** no engineering default. The qualified reviewer and Content Lead must supply a versioned, approved curriculum and rights/provenance before content release. The engineering framework may support ordering, but it must not ship invented lessons.
- **Dependencies / risks:** D-09 verified verse source, D-11 audio, D-18 metadata, D-19 review governance. This is release-content input, not a reason to invent synthetic educational content.
- **Exact approval:** `D-05 = APPROVED â€” [approved curriculum source/version, ordered stages/topics/lessons, segmentation and depth], by qualified reviewer/content lead.` The bracketed content must be supplied by those owners.

### D-06 â€” References and citations

- **Meaning / why:** says whether a lesson can carry citations/resources and what evidence an editor must provide.
- **Options:** no references; optional references; required references on every lesson; in-text citations plus references. No references reduces authoring burden but conflicts with the brief; mandatory citations add burden without source requirement.
- **Approved value (2026-12-30):** references/resources are optional and shown only when supplied and approved. Supplied resources carry approved metadata; do not fabricate a reference and its absence does not block publication.
- **Dependencies / risks:** D-18 metadata and D-30 authoring. Q35 conflict is documented; owner must confirm this resolution.
- **Recorded approval:** Optional references/resources; display only supplied and approved references. Approved 2026-12-30.

### D-07 â€” Offline policy

- **Meaning / why:** decides package granularity, device storage, refresh, authentication and sign-out behavior for offline lessons/audio.
- **Options:** manual per-lesson download; automatic whole-curriculum sync; individual blocks/audio only; time-limited encrypted cache. Whole-curriculum downloads increase storage/data use; expiry complicates offline use; per-lesson is predictable.
- **Recommendation:** manual per-lesson text+audio download; no content expiry; offer refresh when a newer version exists; download only while signed in; allow read after session expiry if the user has not signed out; sign-out hides downloads and clears personal data.
- **Dependencies / risks:** D-12 audio size and D-28 approved retirement behavior. Offline storage cannot receive a retirement tombstone until connectivity returns; D-07's other offline details remain pending.
- **Exact approval:** `D-07 = APPROVED â€” manual per-lesson text/audio; no expiry; offer refresh for newer content; signed-in download; expired but not signed-out session may read downloads; sign-out hides them and clears personal data.`

### D-08 â€” TTS

- **Meaning / why:** selects the text-to-speech provider, voice and controls for explanation text.
- **Options:** Android platform TTS (offline-capable if a voice is installed, voice quality varies by device); cloud TTS (consistent voice but network, cost and data transfer); no TTS (removes a Must Have).
- **Recommendation:** Android TextToSpeech, Arabic device voice, play/stop controls. When no Arabic voice is available, show an understandable unavailable state; never send Qurâ€™anic text or use synthetic recitation.
- **Dependencies / risks:** D-25 if any text were sent to cloud; content/API types must keep educational text separate from verse text.
- **Exact approval:** `D-08 = APPROVED â€” Android platform TextToSpeech; Arabic installed voice; play and stop controls; no Qurâ€™anic text input.`

### D-09 â€” Verified Qurâ€™anic source

- **Meaning / why:** identifies the exact approved source/edition and qualified editorial/import process for verse text. This is a content-integrity release gate.
- **Options:** reviewer-approved licensed digital edition; reviewer-verified authoritative print edition transcribed/imported under controlled checks; another source proposed by the qualified reviewer with provenance and license. A generic API is not automatically an approved source.
- **Recommendation:** no source selected by engineering. Qualified reviewer and Content Lead must identify source, edition/riwayah, rights, checksum/import method, editorial verification and correction workflow. Store/transmit exactly; never normalize or reconstruct text.
- **Dependencies / risks:** D-18 metadata, D-29 highlighting, D-27 verse font, D-11 audio alignment. No production verse content until signed approval and checksum evidence exist.
- **Exact approval:** `D-09 = APPROVED â€” [named source, edition/riwayah, license/rights reference, import/checksum and qualified editorial verification process], approved by qualified reviewer and Content Lead.`

### D-11 â€” Reciters and recording rights

- **Meaning / why:** determines human reciters, audio creation model, qualifications/ijazah evidence and rights to distribute/download recordings.
- **Options:** short dedicated recordings per lesson example; full-surah/continuous recordings segmented into lesson references; a licensed existing corpus. Dedicated clips are easier to align and download but cost more production time; a corpus is efficient only if rights and alignment are clear.
- **Recommendation:** dedicated short recordings are technically preferable for lesson examples, but do not select a person or assert ijazah/rights. Content owner supplies reciter names, qualification evidence, source, usage/download rights, and recording/withdrawal terms.
- **Dependencies / risks:** D-12 format/limits, D-18 metadata, D-19 review. No synthetic recitation fallback.
- **Exact approval:** `D-11 = APPROVED â€” [named reciter(s), qualification/ijazah evidence, dedicated-clip or corpus model, source and explicit usage/download rights], by owner and qualified reviewer.`

### D-12 â€” Audio format and limits

- **Meaning / why:** sets the stored/delivered audio encoding, channel count, bitrate, size and rendition strategy.
- **Options:** AAC-LC/M4A mono 128 kbps and 10 MB cap; MP3; Opus; higher bitrate or multiple quality renditions. Higher bitrate improves fidelity but raises storage and downloads; more renditions increase pipeline and QA complexity.
- **Approved value (2026-12-30):** AAC-LC in M4A, mono, 128 kbps, maximum 10 MB per asset, one delivery rendition. Validate an actual converted sample before release for preserved clarity/recitation; flag oversize assets for review and do not silently degrade quality. D-11 identity and rights evidence remain separate and unresolved.
- **Dependencies / risks:** D-11 source recordings and rights; D-07 offline; D-23 storage/egress budget. Very long examples may exceed 10 MB and need explicit review rather than silent transcoding.
- **Recorded approval:** AAC-LC/M4A mono, 128 kbps, maximum 10 MB per asset, one delivery rendition, with sample quality validation and no silent degradation. Approved 2026-12-30.

### D-13 â€” Assessment rules

- **Meaning / why:** if assessments are in V1, defines question mix, passing/retry rules and progression behavior.
- **Options:** not applicable if D-00 excludes; otherwise fixed pass threshold/attempt rules; owner-configurable assessment rules. No source defines thresholds or question authoring constraints.
- **Recommendation:** no approval while D-00 excludes assessments. If D-00 later includes them, qualified educational owner must supply question types/content, pass criteria, attempt/retry rules, feedback and accessibility rules before Prompt 26.
- **Dependencies / risks:** D-00, D-05, qualified review. Do not invent scores, pass marks or question content.
- **Exact approval:** `D-13 = APPROVED â€” not applicable because D-00 excludes assessments from V1.` If D-00 includes them, replace this with owner-supplied rules.

### D-14 â€” Completion and resume

- **Meaning / why:** defines what counts as completion and how devices resolve progress conflicts.
- **Options:** mark complete manually; auto-complete on last block; require every example/audio. Manual is clear and avoids guessing from reading time; auto rules can be convenient but are not supplied.
- **Recommendation:** explicit â€œmark completeâ€; completion only against published lessons; resume by content block; a completed state is never undone by sync; newest position wins for resume. Make tie handling deterministic by server timestamp/version if updates share time.
- **Dependencies / risks:** D-07 offline outbox and D-28 retired content. â€œNewestâ€ requires a server-defined timestamp and idempotency contract.
- **Exact approval:** `D-14 = APPROVED â€” explicit mark complete; only published lessons can be completed; resume by content block; sync never removes completion; newest position wins.`

### D-15 â€” Levels and rewards

- **Meaning / why:** defines level thresholds and the reward catalogue, which affects learner motivation and data/UI models.
- **Options:** owner-defined thresholds/catalogue; no rules in the engine; arbitrary engineering defaults. The third option invents product policy and is unsuitable. An empty engine avoids invention but does not deliver a visible reward experience.
- **Recommendation:** require the owner/content lead to supply the threshold and reward catalogue before release; keep implementation data-driven. Do not invent points or reward names. If the owner cannot supply these, explicitly defer the visible feature rather than presenting empty or fake rewards.
- **Dependencies / risks:** D-14 completion events and D-25 if progress data/age features affect privacy.
- **Exact approval:** `D-15 = APPROVED â€” [owner-supplied level thresholds, qualifying events, reward names/criteria and any reset rules].` Values must be supplied by the product owner.

### D-16 â€” Dictionary source and search

- **Meaning / why:** selects approved dictionary content, search behavior and links from lesson terms.
- **Options:** browse-only; literal search; search ignoring diacritics; external dictionary; owner-authored reviewed entries. Search ignoring marks improves discoverability; external sources bring rights and availability risks.
- **Recommendation:** approved internal entries, indexed for search that ignores Arabic diacritics while preserving the stored/display term exactly; only explicitly configured inline links. This search key applies only to dictionary lookup and never rewrites Qurâ€™anic text.
- **Dependencies / risks:** D-05 terminology, D-19 review and D-30 CMS authoring. Qualified reviewers approve definitions and source rights.
- **Exact approval:** `D-16 = APPROVED â€” approved internal dictionary; search ignores diacritics for matching only; display stored text unchanged; render only configured inline links.`

### D-17 â€” Roles and admin platform

- **Meaning / why:** sets roles, permissions, publisher authority and interface platform; controls every unpublished content operation.
- **Options:** proposed four roles and matrix; one broad administrator role; more granular roles including a distinct publisher. A broad role is simple but weakens separation; more roles add administration and test burden.
- **Recommendation:** use the proposed `LEARNER`, `CONTENT_MANAGER`, `REVIEWER`, `SYSTEM_ADMIN` matrix in file 01 Â§6; responsive web admin. Enforce permissions on the server from current database roles on every request. No implicit review/edit power for system admin; allow only explicitly assigned role unions. Content Manager and System Admin can publish per the matrix.
- **Dependencies / risks:** D-19 reviewer governance, audit log/role change evidence, D-25 privacy, D-30 content authoring. The current matrix has no separate publisher role; owner must affirm that is intended.
- **Exact approval:** `D-17 = APPROVED â€” adopt file 01 Â§6 permission matrix and responsive web admin; no separate publisher role; server checks current DB roles on every request; no implicit System Admin edit/review permissions.`

### D-18 â€” Required content metadata

- **Meaning / why:** defines the minimum data required to create/review/publish content and media so provenance and access rights are auditable.
- **Options:** proposed metadata; smaller minimum with weaker provenance; add every possible authoring field. Smaller metadata risks unreviewable content; expansive metadata increases CMS burden.
- **Approved value (2026-12-30):** always require verse reference, Tajweed rule name, span and explanation. Require audio metadata only when audio is supplied and resource metadata only when a resource is supplied. Do not create placeholders or infer qualification/rights.
- **Dependencies / risks:** D-05, D-09, D-11, D-19. Source/rights evidence must be supplied; application cannot manufacture it.
- **Recorded approval:** Require verse reference, rule name/span/explanation; audio metadata when supplied; resource metadata when supplied. Approved 2026-12-30.

### D-19 â€” Reviewer governance

- **Meaning / why:** sets who qualifies, how many approvals are needed, rejection behavior, and whether one person may hold multiple roles. This protects religious and educational integrity.
- **Options:** one qualified reviewer; two-person quorum; owner-defined role-specific quorum. One reviewer reduces delay and cost; a quorum gives stronger independent checks but needs more qualified people and slows publication. Rejection with a comment is auditable and actionable.
- **Recommendation:** require a qualified reviewer, rejection comment, explicit assignment for dual roles, and no self-approval. One approval is a workable V1 process only if the owner/reviewer defines and signs the qualification standard. Do not let an engineer define religious qualifications.
- **Dependencies / risks:** D-05 curriculum, D-09 text, D-11 recitation, D-17 roles. Single-reviewer errors can propagate; decide whether high-risk verse/audio changes need a second reviewer.
- **Exact approval:** `D-19 = APPROVED â€” [reviewer qualification and evidence standard]; one qualified approval for routine publication; rejection comment required; no self-approval; dual roles only by explicit assignment; [state any content classes requiring a second reviewer].`

### D-20 â€” Advertising

- **Meaning / why:** selects ad vendor, format, placement and consent/pre-roll rules; affects privacy and learning focus.
- **Options:** no ads; contextual banners; personalized ads; interstitial or pre-roll. Banners can fund the service with lower interruption; personalization adds tracking/consent burden; interstitial/pre-roll conflict with the non-interference requirement.
- **Recommendation:** if ads remain in V1, use AdMob contextual/non-personalized banner placements only on curriculum and list screens; no interstitial, pre-roll, verse overlay, or recitation interruption. Do not initialize/serve ads until D-25 defines audience and consent. If D-25 cannot establish a compliant path, launch without ads.
- **Dependencies / risks:** D-25 child audience, consent and privacy; D-17 admin; store policy; ad SDK data collection. The SRS does not identify a consent-management platform or child-directed status.
- **Exact approval:** `D-20 = APPROVED â€” Google AdMob contextual/non-personalized banners on curriculum and list screens only; no interstitial or pre-roll; no display over verse/highlight or during recitation; serving is gated on D-25 privacy/audience approval.`

### D-21 â€” Analytics

- **Meaning / why:** defines tracked events, meanings, consent and retention for product measurement.
- **Options:** no event analytics; minimal pseudonymous events; broad behavioral analytics. More events may answer more questions but increase privacy and misuse risk.
- **Recommendation:** use only `lesson_opened`, `lesson_completed`, `recitation_played`, and `download_completed`, with precise definitions and pseudonymous user reference; 12 months only if D-25 approves that retention. No verse content, audio content, email, or ad identifiers in analytics payloads.
- **Dependencies / risks:** D-25 privacy/age/consent/retention; D-14 completion semantics. Consent must be explicit where required and analytics must fail closed if consent is required but absent.
- **Exact approval:** `D-21 = APPROVED â€” four events only (lesson_opened, lesson_completed, recitation_played, download_completed), definitions documented, pseudonymous IDs, 12-month retention subject to D-25 approval; exclude content text and direct identifiers.`

### D-22 â€” Educational disclaimer

- **Meaning / why:** selects approved wording and where the educational-aid/teacher disclaimer appears.
- **Options:** first-run only; About only; persistent lesson access; all of these. First-run-only can be forgotten; repeated modal display is disruptive; accessible About and lesson-menu access is useful.
- **Recommendation:** show approved wording on first run and provide it in About and the lesson menu. Keep it accessible without a blocking repeated dialog. The words themselves must be supplied/approved, not composed by engineering.
- **Dependencies / risks:** D-19 qualified review if wording touches religious instruction, D-27 UI. Exact language and translation approval are missing.
- **Exact approval:** `D-22 = APPROVED â€” [owner-approved Arabic disclaimer text and any translation]; display on first run, About and lesson menu without repeated blocking modal.`

### D-24 â€” Service targets and recovery

- **Meaning / why:** fixes latency, availability, backup cadence, RPO/RTO and capacity targets; these drive hosting size and cost.
- **Options:** proposed baseline; stronger HA/multi-region targets; best-effort pilot targets. Stronger targets increase cost/operations; weak targets risk learner access and data loss. No user volume or budget is supplied.
- **Recommendation:** use the proposed baseline as the V1 planning target: API p95 under 500 ms, 99.5% monthly availability, daily backup, RPO 24 hours, RTO 8 hours. 99.5% permits about 3.6 hours of unavailability in a 30-day month. Define measurement window, endpoints and exclusions before claiming compliance. Do not deploy multi-region without a requirement.
- **Dependencies / risks:** D-23 region/provider, D-25 data classes, D-07 offline sync and D-14 progress conflict policy. Validate cost and restore procedure; a daily backup does not alone prove an 8-hour RTO.
- **Exact approval:** `D-24 = APPROVED â€” API p95 <500 ms; 99.5% monthly availability; daily backups; RPO 24 hours; RTO 8 hours; capacity baseline measured against an owner-supplied launch cohort.`

### D-25 â€” Privacy, retention, children, deletion and policy

- **Meaning / why:** determines who may use the app, applicable privacy obligations, what data is collected/retained, account deletion and the privacy policy. It gates ads, analytics, email, account lifecycle and deployment region.
- **Options:** adult-only launch; child-inclusive/general audience; defer launch until audience is defined. Data retention can be minimal or purpose-bound; deletion can be user-initiated in-app and on the web, with only legally required records retained. These choices require legal/privacy review and jurisdiction facts.
- **Recommendation:** no legal default. Obtain counsel/owner determination of target age, countries, lawful basis/consent, retention schedules, processors/transfers, deletion workflow, and approved policy. Treat account deletion as a required V1 release feature: Google Play currently requires an in-app deletion path and an external web resource for apps that create accounts, with associated user data deletion subject to clearly disclosed legitimate retention. [Google Play account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).
- **Dependencies / risks:** D-20 ads, D-21 analytics, D-23 region/processors, D-01 account data, D-24 backups, all store submission. Child audience changes SDK/ads and consent rules. No jurisdiction is stated, so this report does not select a law or retention period.
- **Exact approval:** `D-25 = APPROVED â€” [named launch countries and age audience]; [lawful basis and consent rules]; [data categories, retention periods and deletion schedule]; in-app plus external account deletion path; [backup deletion/retention rule]; [approved privacy policy owner and publication URL].` Must be supplied/approved by privacy/legal counsel and owner.

### D-26 â€” Launch cohort, channels and success measures

- **Meaning / why:** defines first users, geography/distribution channel and what indicates a successful launch. It guides support, store preparation and analytics, not core architecture.
- **Options:** closed reviewer/partner pilot; public store release; staged rollout. A pilot limits exposure and gives feedback but delays broad reach; public launch reaches more learners but magnifies content, support and policy risk.
- **Recommendation:** do not invent a cohort or success threshold. After D-05/D-09/D-11 content is approved and D-25 policy is complete, owner should name a pilot cohort/channel and measurable learning/service goals. Keep this separate from implementation acceptance.
- **Dependencies / risks:** content readiness, D-25 and D-21 event/metric definitions. The schedule and metrics are not backed by a market study.
- **Exact approval:** `D-26 = APPROVED â€” [launch cohort/geography], [distribution channel and rollout stage], [named success metrics with definitions and target period].` Owner supplies the values.

### D-28 â€” Retiring published content

The immediate-retirement wording below was a prior recommendation and is superseded by the owner's approved D-28 value recorded on 2026-12-30: ADMIN may temporarily hide/disable published content while preserving version/history/audit; it is not served as Published; reactivation requires review and approval; a tombstone applies on next successful sync. A new version is not required solely for each reactivation.

- **Meaning / why:** determines how a published lesson/version is removed and whether it can return without review.
- **Options:** immediate audited retirement; scheduled sunset; hide only for new requests but preserve existing access. Immediate retirement responds fastest to inaccurate/unsafe content; scheduled retirement helps communication; preserving offline copies can conflict with correction safety.
- **Approved value (2026-12-30):** ADMIN may temporarily hide/disable published content while preserving version/history/audit; it is not served as Published. Reactivation requires review and approval. A tombstone applies on next successful sync, and disconnected devices cannot receive it until reconnect. A new version is not required solely for each reactivation.
- **Dependencies / risks:** D-07 offline with no expiry, D-19 review and audit NFR-022. An offline device cannot receive an emergency withdrawal. Owner/reviewer must define urgent-error severity and communications.

### D-29 â€” Single combining-mark highlighting

- **Meaning / why:** decides whether annotation of one diacritic may color only that mark or must highlight its whole Arabic grapheme cluster.
- **Options:** mark-only overlay; whole grapheme; reject mark-only annotations. Arabic shaping and mark placement can make a diacritic-only color unreliable across fonts/devices; whole-cluster highlight is robust but less visually precise.
- **Recommendation:** highlight the entire grapheme cluster when a single combining mark is annotated, subject to reviewer approval; keep annotation offsets grapheme-safe and use a label/legend to identify the rule.
- **Dependencies / risks:** D-09 approved verse source, D-27 font/display surface. Validate on device and enlarged text; never alter stored verse text.
- **Exact approval:** `D-29 = APPROVED â€” highlight the entire grapheme cluster for a single combining-mark annotation; qualified reviewer approves the visual convention.`

### D-30 â€” CMS authoring, reward config and analytics export

- **Meaning / why:** chooses the minimum administrative capabilities for Tajweed rules, dictionary, reciters and disclaimer; reward configuration; and analytics viewing/export.
- **Options:** full admin screens for all data; minimal screens using the existing review workflow; command/config-only for all; analytics dashboard vs aggregate endpoint/export. Full custom tooling costs more; command-only authoring is difficult to audit and error-prone.
- **Recommendation:** minimal CMS screens for rules, dictionary entries, reciters and disclaimer using the same Draft â†’ Under Review â†’ Approved â†’ Published workflow; versioned reward configuration through an audited admin command/configuration mechanism; aggregate read-only analytics endpoint and export, no dashboard. No new workflow and no data seed values invented.
- **Dependencies / risks:** D-17 roles, D-18 metadata, D-19 review, D-15 owner reward values, D-21/D-25 analytics policy. The command path must be access-controlled and audited.
- **Exact approval:** `D-30 = APPROVED â€” adopt the minimal handling in file 01 Â§2.3: CMS screens for rules/dictionary/reciters/disclaimer on the reviewed content workflow; versioned reward configuration via audited admin command; aggregate read-only analytics endpoint and export; no dashboard.`

## Cross-decision dependencies and unresolved inputs

1. **Privacy precedes external services:** D-25 should be resolved before committing to production region (D-23), ad SDK/placements (D-20), analytics (D-21), or account deletion/retention behavior.
2. **Content governance precedes content release:** D-05, D-09, D-11 and D-19 require qualified educational/religious owners. D-18 metadata and D-29 rendering depend on those inputs.
3. **Offline and retirement interact:** D-28 tombstones take effect on the next successful sync; a disconnected device cannot receive the change. D-07's other offline details remain pending.
4. **Rewards need owner policy:** D-15 cannot be made functional with invented thresholds or labels; D-30â€™s command mechanism only provides a delivery path.
5. **Cost is not yet estimable:** budget ceiling, region, learner count, storage/egress, email volume, backup retention and D-24 availability/RTO/RPO targets are unspecified. The D-23 selection is an architecture recommendation, not a quote.
6. **Resolved source backlog defect:** US-066 was not a defined story. The references were corrected only where the existing SRS, story behavior, prompt architecture, and dependency graph supported the correction. See `US_066_DEFECT_RESOLUTION.md`.
7. **Schedule:** SRS Â§13â€™s 30-day plan is a proposal whose feasibility OI-20 marks unvalidated. This review makes no schedule promise.

## Approval instructions

No decision has been approved by this review. To approve, the owner should update the Decision Registerâ€™s `Status`, `Approved value`, approver name and date, or provide written approval naming each ID and exact value. Religious/educational approvals must include the qualified reviewer; D-25 requires privacy/legal review. Recommendations are not approvals.


