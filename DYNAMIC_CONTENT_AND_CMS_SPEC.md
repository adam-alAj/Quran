# Dynamic Content and CMS Specification

**Decision status note (2026-12-30):** The owner approved D-06, D-12, D-18 and D-28 on 2026-12-30; D-30 was already approved. They are not Prompt 09 decision blockers. Other preliminary choices remain unapproved. The authoritative values and statuses are in `implementation-prompts/02_DECISION_REGISTER.md`.

**Status:** V1 technical proposal for owner and qualified reviewer approval. No lesson content, Qur’anic text, provider, or workflow decision is approved by this document.

## Purpose and content boundary

The CMS is the source of truth for curriculum and lesson content. A content editor must be able to author, review, publish, revise and retire content without rebuilding or republishing the Android application when the content uses an already supported block type. New content renderer behavior, a new block type or a new client capability requires a compatible app release; a CMS cannot add executable presentation behavior to an installed client.

The project guide prohibits freehand Qur’anic text entry. The CMS therefore accepts verse references and approved source selections, not arbitrary verse text. Exact text is imported from an approved, versioned source through a controlled import. The system stores the source identifier, source version, exact imported bytes/text, checksum and provenance. It must not normalize, rewrite, “correct,” or silently substitute imported text. D-05, D-09, D-11, D-19 and D-29 remain pending; D-18 metadata requirements are approved. No source, religious ruling, curriculum, reciter or reviewer qualification is invented here.

## Roles and authorization

The API is authoritative for authorization. D-17 is owner-approved: the only roles are `ADMIN` and `LEARNER`. Each administrative API checks the current server-side role; every `/admin/**` operation requires `ADMIN`. Learner-owned APIs check record ownership, and learner catalog responses contain Published content only. The admin UI may hide routes for usability but cannot grant access.

| Capability | D-17 authorization |
|---|---|
| All content authoring, media management, validation, submission, review, approval, rejection, publication, retirement, supported configuration, user/role management, reports, analytics and audit viewing | `ADMIN` |
| Browse published learning content and access personal learner functions | `LEARNER`; private data is scoped to the authenticated learner |
| Read or mutate another learner’s private data | Denied unless a separate approved SRS/privacy purpose explicitly defines it; no blanket ADMIN data-read permission is inferred |

Action constants may name API operations, but they are not separately assignable permission groups or roles. D-17 excludes mandatory multi-person approval and separate author, reviewer, or publisher roles. D-19's one-role-per-account rule is approved. Qualification and rejection governance remain pending under D-19; ADMIN status does not certify religious or educational expertise.

## Content model

Use stable IDs and immutable content versions. PostgreSQL is authoritative; JSONB holds versioned block payloads while normalized columns support identity, status, ordering and queries.

| Entity | Minimum fields |
|---|---|
| `content_item` | Stable ID, type (stage/topic/lesson/rule/dictionary/disclaimer/resource), parent ID, stable slug, status, created/updated timestamps |
| `content_version` | Version ID, item ID, monotonically increasing version, schema version, JSON payload, canonical hash, author ID, created time, publication pointer/metadata |
| `review_record` | Version ID, reviewer ID, outcome, comment, timestamp, reviewed hash |
| `quran_source` | Approved source ID/version, provenance, import metadata, source hash, reviewer/approval reference |
| `verse` | Source ID, stable verse reference, exact text, checksum, approved publication status; no manual text edits |
| `media_asset` | Stable asset ID, private object key, media type, size, SHA-256, duration, source/provenance/rights reference, upload status, immutable flag |
| `audit_event` | Actor, action, target, before/after references or hashes, request ID, timestamp; append-only access controlled |
| `learner_progress` / `favorite` | Learner-owned state separated from published curriculum versions |

Each block payload carries a stable block ID and order. V1 block families should be limited to what the source requirements and app can render: heading/intro, explanation, Tajweed rule reference, Qur’anic example reference, note/callout, approved media reference and section/container. D-18 requires verse reference, Tajweed rule name/span/explanation; audio metadata only when audio is supplied; resource label/URL/rights status only when a resource is supplied. Authoring scope for rules, dictionary entries, reciters and disclaimer is approved under D-30.

Example shape is illustrative and contains no Qur’anic text:

```json
{
  "schemaVersion": 1,
  "blocks": [
    {"id":"b-01","type":"explanation","order":1,"text":"Reviewer-approved explanatory content"},
    {"id":"b-02","type":"quranExample","order":2,"verseRef":{"sourceId":"approved-source-id","verseId":"stable-verse-id","sourceHash":"sha256:…"},"annotations":[{"startCodePoint":0,"endCodePoint":1,"ruleId":"stable-rule-id"}]}
  ]
}
```

The placeholder offsets above are not valid editorial data. The actual annotation span and whether a whole grapheme cluster is highlighted depend on D-29 review. Offset conventions must be defined against the exact imported source string and tested with combining marks. Never use normalized text as the offset basis.

## Version and review lifecycle

Lifecycle roles are settled by D-17; the approved D-28 retirement behavior applies, while remaining review governance stays subject to D-19:

```text
DRAFT -> UNDER_REVIEW -> APPROVED -> PUBLISHED -> RETIRED
   ^          |              |
   |          +-- reject ----+
   +-- edit published content creates a new DRAFT version
```

- A submitted version is frozen. Edits create a new draft version.
- An `ADMIN` explicitly approves or rejects the exact canonical hash under review. Approval is not automatic and the decision, ADMIN actor, time, request ID, version and hash are audited. BR-003 still requires qualified verification before publication; ADMIN role membership does not itself establish that expertise. Rejection-comment behavior remains subject to D-19.
- Publication points to an immutable approved version. Never mutate content behind a published version ID.
- Every transition records actor, timestamp, request ID, version and hash in the audit log.
- ADMIN may temporarily hide/disable published content while preserving version/history/audit; it is not served as Published. Reactivation requires review and approval. Emit a tombstone on the next successful sync. A disconnected device cannot receive the tombstone until reconnect; D-07's separate offline policy remains in force.
- Role assignment, review, publication and retirement are audited. Do not allow a client-supplied role claim to authorize an operation.

## Safe import and validation

Imports are versioned, deterministic and run as dry-run first. Accept a documented JSON schema version; reject unknown fields (`additionalProperties: false` at controlled object boundaries), invalid references, duplicate stable IDs, hierarchy cycles, invalid order, missing mandatory metadata, unapproved sources, wrong hashes, unsafe URLs and unsupported media types. Validate annotation offsets against exact imported Unicode code points and grapheme boundaries without normalization. Return actionable JSON Pointer errors. Commit all related rows atomically; failed imports create no partially published content. Keep the original input artifact, its checksum, who imported it and the validation report according to an owner-approved retention policy.

An approved Qur’anic source import must have a provenance record and a qualified reviewer’s approval according to D-09/D-19. Text from an unapproved source remains unavailable to learners. A content import cannot turn a `DRAFT` item into `PUBLISHED` by setting a status field.

## Audio upload and delivery

1. An `ADMIN` requests an upload session from the API with declared type, size, checksum and rights/provenance fields.
2. API checks permission and constraints, then returns a short-lived signed PUT URL through the private object-storage adapter. A provider-specific key/URL stays behind that adapter. The URL is a bearer credential. It is never logged or stored in content.
3. Client uploads directly to object storage.
4. Client calls completion. API verifies object existence, size, allowed MIME, checksum and supplied metadata, then records a quarantined/unreviewed asset.
5. An `ADMIN` checks the asset and rights evidence and performs the explicit workflow approval; the ADMIN role does not certify qualification or licensing. Publishing references an immutable object key.
6. Learner API returns only published content and issues short-lived signed GET URLs through the object-storage adapter. Cache downloaded audio only according to approved D-07 behavior.

Do not allow overwrite of a published asset key. Keep object operations behind a provider-neutral interface compatible with private S3-style storage where available; document differences in presigned URL, lifecycle, checksum and recovery behavior before selecting a provider. No storage vendor is approved by this spec. D-12 approves AAC-LC/M4A mono, 128 kbps, maximum 10 MB per asset, one rendition; validate converted sample clarity before release and flag oversize assets for review without silent degradation. D-18 audio metadata is conditional on an audio asset being supplied. No TTS is generated from or substituted for Qur’anic recitation (D-08/source-guide constraints). Rights and retention rules remain unresolved under D-11/D-25.

## API outline

All routes are under `/api/v1`; OpenAPI is generated from the NestJS API. Use the project’s standardized error envelope and request IDs.

| Route family | Access and behavior |
|---|---|
| `/admin/content-items`, `/versions` | Authorized editors list/create drafts and submit immutable versions |
| `/admin/reviews/{id}/approve`, `/reject` | ADMIN role; bind outcome to exact version hash. Required qualified verification remains a governance condition, not a separate software role. |
| `/admin/publish/{versionId}`, `/retire/{itemId}` | ADMIN authorization; only an approved immutable content version can be published. No separate Publisher role or assignable publisher permission/group exists. |
| `/admin/imports/validate`, `/commit` | Authorized editor; dry-run then atomic validated commit |
| `/admin/media/upload-sessions`, `/complete` | Authorized editor; constrained short-lived upload session and verified completion |
| `/content/catalog`, `/content/items/{id}`, `/content/packages/{id}` | Learner-facing published versions only; include version, hash, schema and ETag |
| `/content/media/{assetId}/url` | Published media only; returns short-lived signed URL |

Every public response excludes draft, rejected and under-review content. Enforce pagination and bounded response sizes. Use ETags/content hashes so the Android client can detect changes and verify cache integrity.

## Android delivery and offline behavior

The app downloads a package with schema version, content item/version IDs, canonical hash, ordered supported blocks, exact approved verse source/text references, annotation basis, media manifest and SHA-256 checksums. It stores package data in app-private storage. The client verifies hashes before marking a download available. If the app does not support a schema/block type, it must fail safely and explain that an app update is needed; the CMS cannot assume all installed app versions can render new behavior.

Published curriculum is server-authoritative. On reconnect, the client checks version/hash and applies published updates or D-28 retirement tombstones. A device disconnected from the network cannot receive revocation or retirement changes. Progress and favorites are separate user-scoped records, with idempotent sync; they are not embedded in content packages. Sign-out byte deletion is unresolved in D-07 and must not be inferred by this spec.

## Privacy, audit and operations

- Keep learner progress, identity and authored content permissions separate. Collect only fields required by approved requirements.
- Do not add ad or analytics SDKs or event export behavior through this specification. D-20, D-21 and D-25 require explicit product/privacy decisions, including age audience and consent.
- Logs contain request IDs, actor identifiers where permitted, outcomes and content/version IDs; never passwords, reset tokens, signed URLs, raw private content or access tokens.
- Configure database/object backups independently. A DB backup does not restore media. Encryption, retention, offsite copies, recovery targets and restore drills require D-24/D-25 approval.
- Audit events are append-only at the application level and access restricted. Retention and deletion interaction require D-25 legal/privacy review.

## Decisions and blockers

This design depends on D-05 curriculum and segmentation; D-09 approved Qur’anic source; D-11 reciter and recording rights; D-19 qualification/evidence and rejection governance; and D-25 privacy/retention. D-06, D-12, D-18 and D-28 are approved. D-30 authoring scope and D-17's two-role model are also approved and recorded in the authoritative register. D-17 does not settle the other decisions or approve any content. Content production cannot start until qualified owners supply the missing content inputs.

The historical **US-066 dependency defect** was resolved on 2026-12-26 in the source backlog: US-050 depends on US-002; US-062 depends on US-040 and US-063. No new story was added. See `US_066_DEFECT_RESOLUTION.md` for the traceability analysis.
