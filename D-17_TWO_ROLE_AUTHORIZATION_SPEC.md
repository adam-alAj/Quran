# D-17 — Two-Role Authorization Specification

**Status:** Owner-approved 2026-12-26  
**Approver:** Project owner (explicit decision in chat; name not supplied)  
**Scope:** Application roles, administrative authorization, learner ownership, and content workflow responsibility. This specification does not resolve other pending decisions.

## 1. Approved role model

The application has exactly two role values:

| Role | Responsibility |
|---|---|
| `ADMIN` | Full administrative and management operations: user/account and role management, content and curriculum authoring, lesson and media management, JSON import/export, draft/review/approval/publication/unpublication/retirement, reciter and media metadata, supported CMS configuration, available reports/analytics, audit-log viewing, and other administrative functions required by the SRS. |
| `LEARNER` | Learner-facing account and settings functions; browse Published content; study lessons; play available recitations; download supported learning materials; and access personal learning progress and other own-user data. |

No `CONTENT_MANAGER`, `REVIEWER`, `SYSTEM_ADMIN`, publisher role, guest role, or separately assignable permission group exists. Do not emulate those roles with claim sets, permission bundles, or user-specific grants. Constants may name protected actions for code clarity, but they are not roles and cannot be independently assigned.

Whether one account may hold both `ADMIN` and `LEARNER` is not specified by this decision. D-19 remains pending on the remaining dual-role governance questions. Do not infer a combined-role policy in registration, account management, database constraints, or UI until that question is resolved. The bootstrap account is `ADMIN`.

## 2. Authorization matrix

| Operation | Required role or rule |
|---|---|
| Any `/admin/**` API or CMS action | `ADMIN` on the server for every request. UI visibility is not an authorization control. |
| Create/edit/order/retire content; media and reciter management; content JSON import/export | `ADMIN`; validate state, input, source/provenance, rights metadata and approved workflow rules server-side. |
| Submit, review, approve, reject, publish, unpublish, or retire a content version | `ADMIN`; enforce valid state transitions and write an audit event. Only an explicit ADMIN action can change state. |
| Manage users, assign/remove `ADMIN` or `LEARNER`, view administrative audit and approved aggregate reports | `ADMIN`; role assignments and privileged actions are audited. |
| Learner catalog and lesson content | Return Published versions only. Unpublished content and administrative drafts are never returned to learners. |
| `/me/**` profile, preference, progress, favorite, download metadata, and other learner-owned data | Require the authenticated subject to own the target record. Ignore or reject client-supplied owner identity that differs from the subject. |
| Learner attempt to call an administrative API or access unpublished content | Deny server-side, regardless of client navigation state or request body. |
| Role revocation or change | Load effective role assignments from the server-side store on each protected request; a change applies on the next request. Do not authorize from a stale client claim alone. |

ADMIN's administrative authority does not create an unrestricted read of another learner's private data. Any administrative data access must have an approved SRS purpose and follow the privacy/retention decision. D-25 remains pending.

## 3. Content lifecycle

The ADMIN role owns the full application workflow:

```text
Draft → Review (UNDER_REVIEW) → Approved → Published → Retired
                         └── reject → Draft
```

- Only `ADMIN` can perform administrative lifecycle transitions.
- Submission to Review, approval, rejection, publication, and retirement are explicit actions. Import, account bootstrap, and ordinary editing never approve or publish content automatically.
- Only Approved content may become Published. The published content hash/version must be the exact approved version; post-approval edits create a new Draft.
- There is no separate reviewer, author, or publisher role. D-17 excludes mandatory multi-person approval and role-based separation of content entry from approval.
- The ADMIN who performs a transition is identified in the audit and review records. Approval is not an automatic consequence of ADMIN status.
- BR-003's requirement for qualified verification of Qur'anic text and Tajweed educational content remains. The two-role decision does not establish anyone's qualifications or make content accurate. The appropriate owner/qualified expertise must govern the verification. D-19 remains pending for qualification/evidence standards and rejection-workflow details. Do not add a third role or invent qualification fields or a quorum.
- `Retired` is a supported lifecycle state. The effect on offline copies and restoration behavior remains subject to D-28.

## 4. Backend enforcement requirements

1. Keep the role source in trusted server-side persistence. Use a closed enum/allow-list containing only `ADMIN` and `LEARNER`.
2. Apply a deny-by-default server guard to protected routes. Public routes are explicit; learner routes require authentication and the appropriate learner role; every admin endpoint requires `ADMIN`.
3. Check ownership in application services or query predicates for every learner-owned record. Never rely only on IDs supplied by the client or on frontend route checks.
4. For learner reads, scope content queries through the current published-version pointer and exclude unpublished or retired items according to the approved retirement policy.
5. Centralize role names and route action metadata. Action constants must not become independently assignable permissions or a third role model.
6. Read role assignments on each request or use an invalidation strategy proven to apply a change on the next request. Access tokens alone must not preserve a removed ADMIN role.
7. Validate role-assignment inputs against the exact two-value set. Only ADMIN can assign/remove roles. Log grants and revocations without recording passwords, tokens, or other secrets.
8. Protect the last active ADMIN. In one database transaction with concurrency-safe locking, reject demotion, removal, or deactivation that would leave zero active ADMIN accounts. Provide an explicit operational recovery procedure rather than weakening the invariant.
9. Keep audit records append-only at the database privilege boundary for the application role. Record actor, action, target, decision/state transition, timestamp and request ID; omit secrets and unnecessary personal data.
10. Bootstrap the first ADMIN through an explicit operator-invoked command. Accept credentials through a secure prompt/environment mechanism; never ship a default password or create a predictable credential. Hash credentials with the approved password primitive, make repeated invocation safe, and audit bootstrap/role changes without logging credentials.

These requirements establish the D-17 policy. Authentication method, credential rules, recovery behavior, and production account lifecycle remain D-01/D-02 and are not approved here.

## 5. Tests required when authorization implementation is built

- Enumerate and assert the role value set is exactly `{ADMIN, LEARNER}`.
- Verify `ADMIN` can use each declared administrative operation and `LEARNER` is denied every administrative route, including direct HTTP requests.
- Verify learners receive Published content only and cannot read Draft, Under Review, Approved-but-unpublished, or retired content.
- Verify owner-matching `/me` operations succeed and attempts to read/write another learner's resource are denied.
- Verify missing identity, missing role, unknown role, stale/revoked ADMIN role, and malformed role-assignment requests fail closed.
- Verify role grants/revocations are audited and become effective on the next request.
- Verify last-active-ADMIN demotion/removal/deactivation is rejected under concurrent requests; a second ADMIN can be assigned and then the first can be removed.
- Verify lifecycle transitions require an explicit ADMIN action, reject invalid transitions, never auto-approve on import/bootstrap, and retain actor/decision/time/hash in an append-only audit record.
- Verify role assignment cannot introduce obsolete or unknown role values.

## 6. Out of scope and pending decisions

- D-19 remains pending for reviewer qualification/evidence and rejection workflow. D-17 already settles that no separate reviewer role and no mandatory multi-person approval may be introduced.
- D-25 remains pending for privacy, personal-data access, retention, and child-audience requirements.
- D-28 remains pending for retirement effects on offline copies and restoration.
- D-01/D-02 remain pending for authentication, registration, passwords, verification and recovery.
- D-09/D-18 remain pending for Qur'anic source, editorial governance, and required content metadata.
- This specification does not approve educational content, a reciter, a source, a license, or a religious interpretation.

## 7. Implementation status

At the time this specification was prepared, the backend contained only the Prompt 04 service probe and health/configuration skeleton. There was no user-role enum, account schema, authentication guard, administrative API, role-checking frontend, or role seed/fixture to migrate. The D-17 decision and specification are recorded, but authorization code, persistence, and D-17 tests remain for implementation after the Prompt 04 acceptance gate passes. No synthetic role or mock authorization implementation is represented as production behavior.
