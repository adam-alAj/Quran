# 01 — Architecture and Requirements Analysis

Everything in §3 onward is an **implementation decision** made by the planner, not an SRS requirement. Change it only through the decision register.

## 1. Requirement inventory

- Functional: FR-001 to FR-062. 57 confirmed; FR-035 to FR-039 conditional.
- Non-functional: NFR-001 to NFR-024. Business rules: BR-001 to BR-010. SRS acceptance: AC-001 to AC-020.
- Backlog: 23 Epics, 65 stories (43 Must, 14 Should, 8 Could), 205 acceptance criteria.
- Full mapping: `33_TRACEABILITY_MATRIX.md`.

## 2. Conflicts, defects and gaps found in the source documents

### 2.1 Conflicts
| # | Issue | Handling |
|---|---|---|
| C-1 | Q27 says no assessments; the brief requires mandatory, gating assessments (OI-01) | Not built unless D-00 approves it |
| C-2 | Q35 says no material documentation; the brief asks for references (OQ-008) | Support references as optional content (D-06) |

### 2.2 Backlog defects (correct these in the backlog at its next revision)
| # | Defect | Handling in this plan |
|---|---|---|
| B-1 | Historical source defect: US-050 and US-062 listed undefined **US-066** | RESOLVED 2026-12-26. US-050 depends on US-002; US-062 depends on US-040 and US-063. US-050 already requires authorized access under FR-050/NFR-008; US-063 supplies the existing system-administration role controls. No story was added. |
| B-2 | **Circular dependency**: US-034 → US-038 → US-036 → US-034 | Implement US-034 → US-036 → US-037 → US-038; unlocking is not a precondition for taking an assessment |
| B-3 | US-015 lists US-017 and US-060 as dependencies (TTS and ad stories), which looks wrong | Treated as depending on publication (US-056 to US-058) |
| B-4 | Traceability row FR-001 cites US-001 and US-064; §10.1 and the story metadata indicate US-001 (with US-002 for authentication) | Matrix uses story metadata |
| B-5 | Coverage text says every story except US-039 maps to an FR, but US-064 maps to NFR-001 and US-065 to BR-009 | Matrix shows the real source IDs |
| B-6 | Some criteria depend on later Epics (for example US-002-AC4 needs favorites) | Tracked as deferred criteria |

### 2.3 Capability gaps (needed by a requirement but no story covers authoring or viewing)
| # | Gap | Proposed handling (D-30) |
|---|---|---|
| G-1 | Authoring dictionary entries, Tajweed rules, reciters, disclaimer | Minimal CMS screens using the same review workflow, because BR-003 requires review and learners need the data |
| G-2 | Configuring levels and rewards | Versioned configuration loaded by an admin command; no UI |
| G-3 | Viewing analytics | Aggregate read-only endpoint and export; no dashboard |
| G-4 | Account deletion (in OI-09, no FR or story) | Not implemented without approval. **Release risk:** app stores, including Google Play, require deletion for apps with account creation. Verify the current policy and decide (D-25) |

### 2.4 Additional ambiguities
- Can offline content open when the session has expired? Does sign-out remove downloads? (D-07)
- “Retire” (FR-051) is not one of the four workflow states. (D-28)
- A highlight on a single combining mark cannot be reliably coloured apart from its base letter. (D-29)
- Are children in the launch audience (NFR-024)? This affects ads, analytics and store policy. (D-25)
- All numeric performance, availability and recovery targets are TBD (OI-18, D-24).

## 3. System architecture

```
Android app ──HTTPS──┐
                     ├── NestJS API (modular monolith) ── PostgreSQL
Admin web ──HTTPS────┘              │
                                    └── S3-compatible storage (signed URLs)
```
Android TextToSpeech runs on the device. The ad SDK sits behind an app interface.

A modular monolith fits one small team, one database and unspecified scale (NFR-019): the API stays stateless so it can run as several instances.

## 4. Module boundaries

**Backend modules:** `auth`, `users`, `access` (RBAC), `audit`, `content` (items, versions, workflow), `publication`, `catalog` (learner read API), `quran` (verse source and import), `media` (audio assets), `progress`, `favorites`, `rewards`, `dictionary`, `analytics`, `assessment` (only if approved). Modules call each other through exported services, never each other’s tables.

**Android:** `app`; `core:model`, `core:network`, `core:database`, `core:datastore`, `core:designsystem`, `core:audio`; one `feature:*` module per area (auth, profile, curriculum, lesson, downloads, progress, favorites, dictionary, ads). Layers: Compose screen → ViewModel (`StateFlow<UiState>`) → repository → remote/local source. Room is the local source for downloaded content, pending progress and favorites.

**Admin web:** `features/{auth,curriculum,lesson-editor,media,review,publish,roles,dictionary}`, a generated or typed API client, and server state managed by a query library.

## 5. Data model

| Table | Key columns |
|---|---|
| `users` | id, email (unique), password_hash, status, created_at |
| `user_profiles` | user_id, display_name, preferences (jsonb) |
| `user_roles` | user_id, role (`ADMIN` or `LEARNER` only), granted_by, granted_at |
| `sessions` | id, user_id, refresh_hash, expires_at, revoked_at |
| `recovery_tokens` | user_id, token_hash, expires_at, used_at |
| `audit_log` | id, actor_id, action, entity_type, entity_id, data, at (append only) |
| `content_items` | id, type (STAGE, TOPIC, LESSON, TAJWEED_RULE, DICTIONARY_ENTRY, DISCLAIMER), published_version_id, retired_at |
| `content_versions` | id, item_id, number, state (DRAFT, UNDER_REVIEW, APPROVED, PUBLISHED), payload (jsonb), content_hash, author_id, lock_version, timestamps |
| `review_records` | id, version_id, actor_id (ADMIN), decision, comment, content_hash, at |
| `quran_sources` | id, name, edition, riwayah, checksum, imported_at, approval_ref |
| `quran_verses` | id, source_id, surah_no, surah_name_ar, ayah_no, text (exact), text_sha256 |
| `reciters` | id, name_ar, display_approved |
| `audio_assets` | id, reciter_id, object_key, sha256, bytes, duration_ms, mime, provenance_type (HUMAN only), source, rights_ref, downloadable, withdrawn_at (file immutable) |
| `lesson_progress` | user_id, lesson_id, completed_at, position_block_id, position_version_id, updated_at |
| `favorites` | user_id, lesson_id, created_at (unique pair) |
| `reward_rules`, `earned_rewards` | rule config version; user_id, rule_id, earned_at (unique) |
| `analytics_events` | id, name, user_ref (pseudonymous), lesson_id, at |

Superseded published versions keep state PUBLISHED for history; `published_version_id` says which one is live.

**Lesson payload**
```jsonc
{ "parentId": "topic-uuid", "position": 3, "titleAr": "…", "objectives": ["…"],
  "blocks": [ {"id":"b1","type":"EXPLANATION|DEFINITION|CONDITIONS|TYPES|EXAMPLES|COMMON_MISTAKES","textAr":"…","termLinks":[]},
              {"id":"b2","type":"QURAN_EXAMPLE","exampleId":"e1"} ],
  "examples": [ {"id":"e1","verseIds":["…"],"verseHashes":["…"],"audioAssetIds":["…"],
                 "annotations":[{"id":"a1","verseId":"…","startCp":0,"endCp":4,"ruleId":"…","explanationAr":"…"}]} ],
  "resources": [ {"id":"r1","labelAr":"…","url":"https://…","rightsRef":"…"} ] }
```
Qur’anic text is **never typed into a payload**; examples reference imported verses.

### Text and highlight contract
- Offsets are **Unicode code points**, `startCp` inclusive and `endCp` exclusive, within one verse’s exact text.
- Boundaries must fall on grapheme cluster boundaries. Server and clients validate this with shared test vectors.
- Kotlin and JavaScript strings are UTF-16: convert offsets explicitly.
- Render highlights so that they do not split shaping runs (draw behind the text using layout geometry); verify on the device matrix.

### Versioning and approval
A submitted version is immutable. Its SHA-256 covers canonical JSON of the payload (stable key order, no Unicode normalization) plus referenced verse hashes and asset hashes. Approval records that hash. Publication recomputes and compares it. Any edit of Approved or Published content creates a new Draft.

State transitions are performed by `ADMIN`: `DRAFT → UNDER_REVIEW`, `UNDER_REVIEW → APPROVED` or `→ DRAFT` with a recorded rejection, `APPROVED → PUBLISHED`, and temporary hide/disable of published content under approved D-28. Preserve version/history/audit, suppress hidden items from Published learner responses, and require review and approval before reactivation. Emit a tombstone on the next successful sync; disconnected devices cannot receive it until reconnect. There is no separate author, reviewer, or publisher role and no mandatory multi-person approval. A deliberate transition is required; bootstrap or import never auto-approves content. BR-003 still requires qualified verification before publication; ADMIN authorization does not itself attest to religious or educational qualification. Qualification and rejection governance that does not conflict with D-17 remains subject to D-19.

## 6. Authorization model (D-17, owner-approved 2026-12-26)

Exactly two user roles exist: `ADMIN` and `LEARNER`. This is not a set of assignable permission groups. Route/action constants may name operations, but they do not create more roles or grants.

| Capability | ADMIN | LEARNER |
|---|---|---|
| All administrative APIs and CMS functions: user/account and role management, content authoring and organization, media, review/approval/publication/retirement, supported configuration, reports, analytics and audit viewing | ✔ | |
| Access unpublished content in the administration workflow | ✔ | |
| Learner-facing access to Published curriculum and lesson content | | ✔ |
| Personal profile, preferences, progress, favorites and other `/me` data | Only where separately defined by an approved product/privacy requirement; no implicit access to another learner's private records | Own records only |

Every `/admin/**` endpoint requires `ADMIN`, enforced on the backend. Learner-owned resources are checked against the authenticated subject on every operation; a client-supplied owner ID or role is never trusted. Learner catalog APIs return only Published content. Role assignments are read server-side per request so a removal takes effect on the next request. The bootstrap process must create `ADMIN` without an in-code default password and prevent removing or demoting the last active ADMIN. The user-role enum and database constraints may contain only these two values. D-19's one-role-per-account value is approved; its reviewer qualification/evidence and rejection-governance details remain pending.

Content accuracy and religious review are not encoded as a third role. ADMINs are responsible for the content lifecycle, while BR-003's qualified verification requirement remains a governance condition; the software does not infer qualification from the ADMIN role. D-19 remains partially approved: its approved one-role-per-account rule is preserved; qualification/evidence and rejection workflow details remain unresolved. The owner preliminarily proposes verifying a prospective ADMIN's qualifications before granting the role, but the procedure and evidence are not approved or documented. D-17 explicitly excludes mandatory multi-person approval.

## 7. Authentication and sessions (pending D-01)

Recommended: email and password issued by the backend; access token about 15 minutes; rotating refresh token, hashed server-side, with reuse detection. Android keeps tokens encrypted with a Keystore-backed key. Admin web uses an HttpOnly, Secure, SameSite cookie for refresh with CSRF protection. All auth sits behind an interface so another approved method can replace it.

## 8. API surface (`/api/v1`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register, /auth/login, /auth/refresh, /auth/logout, /auth/recovery/request, /auth/recovery/confirm` |
| Me | `GET/PATCH /me/profile`, `GET/PATCH /me/preferences` |
| Catalog | `GET /catalog/curriculum`, `/catalog/topics/{id}/lessons`, `/catalog/lessons/{id}`, `/catalog/disclaimer` |
| Audio | `GET /audio/{id}/access` (signed URL, size, sha256) |
| Progress | `GET /me/progress`, `PUT /me/progress/{lessonId}`, `POST /me/progress/sync` |
| Favorites | `GET /me/favorites`, `PUT/DELETE /me/favorites/{lessonId}` |
| Rewards | `GET /me/achievements` |
| Dictionary | `GET /dictionary?q=`, `GET /dictionary/{id}` |
| Analytics | `POST /analytics/events` |
| Admin (ADMIN only) | `/admin/items`, `/admin/items/{id}/versions`, `/admin/versions/{id}/(submit, approve, reject, publish)`, `/admin/review-queue`, `/admin/items/{id}/retire`, `/admin/verses`, `/admin/audio`, `/admin/reciters`, `/admin/users/{id}/roles`, `/admin/audit`, `/admin/analytics/summary` |

Catalog responses carry `versionId` and ETags.

## 9. Cross-cutting design

- **State:** each screen models loading, content, empty, offline and error explicitly.
- **Offline:** Room manifest plus files in app-private storage; an asset is “ready” only after size and SHA-256 match. Sync uses a client outbox with idempotent writes.
- **Errors:** typed domain errors map to the standard body; transient failures retry with backoff; nothing is shown as saved before the server or local store confirms it.
- **Integrations:** auth email delivery, object storage, device TTS, ads and analytics each sit behind an interface.
- **Deployment:** containerized API and static admin web, managed PostgreSQL and object storage, separate local, staging and production environments, migrations as an explicit release step, backups with a tested restore. Provider: D-23.

## 10. Testing strategy

Unit → integration (real database and storage containers) → contract → UI (Compose, Playwright) → end-to-end journeys (backlog §9) → content-integrity golden tests → device matrix → security → performance against approved targets.

## 11. Non-functional ownership

| NFR | Where built | Where verified |
|---|---|---|
| 001, 002 RTL and diacritics | 04, 14, 15 | 29, 30 |
| 003, 005, 006, 022, 023 accuracy, authenticity, approval, audit, rights | 09, 10, 12, 15, 17 | 30, 32 |
| 004 TTS boundary | 16 | 16, 30 |
| 007 ad non-interference | 24 | 29, 30 |
| 008, 009 security, privacy | 05, 06, 11, 25 | 30 |
| 010, 014 integrity, reliability | 05, 18, 20 | 29, 30 |
| 011, 012 offline, download integrity | 18, 19 | 29 |
| 013, 015, 019, 021 performance, availability, scale, recovery | 05, 31 | 30, 31 |
| 016, 017 usability, accessibility | 04 and all UI | 30, 32 |
| 018 content updates | 12 | 29 |
| 020 compatibility | 04 | 30, 32 |
| 024 child suitability | D-25 | 32 |
