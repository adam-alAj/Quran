# 06 — EP-01: Registration and Authentication

**Stories:** US-001, US-002, US-003, US-004  
**Depends on prompts:** 05  
**Decisions required:** D-01, D-02 (file 02)

## A. Agent Role
You are the senior full-stack engineer who owns EP-01 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners can register, sign in, stay signed in, sign out and recover an account on Android, backed by server sessions that can be revoked. No guest path exists.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Prompt 05 provides the `users`, `sessions`, `user_roles` and `recovery_tokens` tables, password hashing, token primitives, auth guard, error format, rate limiter, mailer interface and the Android network and secure-storage modules. Traces FR-001 to FR-004, NFR-008, NFR-009.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 05.

## D. Scope

### US-001 — Create a Learner Account

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** None

> As a new learner, I want to create an account using the approved authentication method, so that my progress, favorites, and preferences can be saved to me.

**Functional requirements**

- **FR-001** (Must Have): The system shall allow a learner to create an account using an approved authentication method. *Verification:* Successful account creation; method TBD.

**Acceptance criteria**

- [ ] `US-001-AC1` Given that I am on the authentication screen, when I choose to create an account, then the system presents only the authentication method approved for V1.
- [ ] `US-001-AC2` Given that I submit valid registration details, when the system validates them, then an account is created and I am taken to the learner area.
- [ ] `US-001-AC3` Given that I submit missing or invalid details, when I continue, then the system blocks registration and shows a clear Arabic validation message.
- [ ] `US-001-AC4` Given that I am offline, when I attempt to register, then the system explains that a connection is required and does not create a partial account.

**Business rules and quality constraints**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Backlog notes:** Authentication provider and credential fields are unresolved (OQ-001, OQ-002).

### US-002 — Sign In to the Application

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-001

> As a registered learner, I want to sign in with my credentials, so that I can access my account-bound progress and synchronized learning data.

**Functional requirements**

- **FR-002** (Must Have): The system shall authenticate registered learners before accessing account-bound progress and synchronization features. *Verification:* Valid credentials grant access; invalid credentials are rejected.

**Acceptance criteria**

- [ ] `US-002-AC1` Given that I have a registered account, when I enter valid credentials, then the system authenticates me and opens the learner area.
- [ ] `US-002-AC2` Given that I enter invalid credentials, when I submit them, then access is denied and a non-revealing error message is shown.
- [ ] `US-002-AC3` Given that my session has expired, when I open a protected screen, then the system asks me to authenticate again.
- [ ] `US-002-AC4` Given that authentication succeeds, when the session is established, then my saved progress and favorites are retrieved.

**Business rules and quality constraints**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Backlog notes:** Exact sign-in methods are TBD (OQ-001).

### US-003 — Sign Out Securely

- **Role:** Registered Learner
- **Priority:** Must Have
- **Backlog dependencies:** US-002

> As a registered learner, I want to sign out, so that another person using my device cannot access my account or learning records.

**Functional requirements**

- **FR-003** (Must Have): The system shall provide a secure sign-out function. *Verification:* Session is invalidated on sign-out.

**Acceptance criteria**

- [ ] `US-003-AC1` Given that I am signed in, when I choose sign out, then the system invalidates my session and returns me to the signed-out state.
- [ ] `US-003-AC2` Given that I have signed out, when I open a protected screen, then the system requires authentication.
- [ ] `US-003-AC3` Given that I sign out while audio is playing, when the session ends, then playback stops and no account data remains visible.

**Business rules and quality constraints**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Backlog notes:** —

### US-004 — Recover a Learner Account

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-001, US-002

> As a registered learner who cannot sign in, I want to recover my account through the supported method, so that I can regain access without creating a duplicate account.

**Functional requirements**

- **FR-004** (Should Have): The system shall provide an account recovery process when the selected authentication method supports it. *Verification:* Recovery method and verification TBD.

**Acceptance criteria**

- [ ] `US-004-AC1` Given that the selected authentication method supports recovery, when I request recovery, then the system starts the approved verification process.
- [ ] `US-004-AC2` Given that I complete verification successfully, when I reset my access credentials, then I can sign in with the new credentials.
- [ ] `US-004-AC3` Given that verification fails or expires, when I submit the recovery step, then the system denies the reset and explains the next valid action.

**Business rules and quality constraints**

- **BR-009**: The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher.

**Backlog notes:** Recovery channel and verification rules are TBD (OQ-003).

### Criteria deferred from this prompt

Build the part possible now, record `DEFERRED`, and close later.

| Criterion | Closed in prompt |
|---|---|
| US-002-AC4 | 22 |
| US-003-AC3 | 17 |

## E. Implementation Tasks

In this order:

1. **Backend:** register, verify (if D-01 requires), login, refresh with rotation and reuse detection, logout, recovery request and confirm; email adapter with a local development inbox.
2. **Database:** add only what D-01 needs (for example `email_verified_at`, verification tokens).
3. **Android:** auth navigation graph; register, sign-in and recovery screens; encrypted token storage; an authenticator that refreshes once and retries; a global session state that routes to sign-in when the session is invalid.
4. **Sign-out:** revoke server session, clear tokens and account-bound local data, and publish a `SessionEnded` event that players, sync and caches subscribe to.
5. **Onboarding hook:** leave a slot for the disclaimer (US-065, prompt 14).
6. **Offline sign-out:** clear locally at once and queue revocation.

## F. Technical Requirements

- `AuthRepository`, `SessionManager.state: StateFlow<SessionState>`, `SessionEndedListener`.
- Login failure and recovery request return identical responses whether or not the account exists. Registration conflicts must not enable bulk account discovery (with email verification, respond uniformly and notify by email).
- Registration is atomic; a retry after a lost response must not create a duplicate (unique normalized email).
- Recovery tokens: random, hashed, single use, expiring; a password reset revokes all sessions.
- Arabic validation messages mapped from error codes. Social or phone sign-in only if D-01 approves it.

Use the data model, API paths, permission names and error format of file 01. Locate actual files by inspecting the repository; the module names in file 01 §4 are the expected homes. Record any contract change in OpenAPI.

## G. Execution Strategy

1. Inspect the repository and run the existing tests to record a baseline.
2. Understand what earlier prompts built; check their interfaces.
3. Check the decisions listed above. If one is PENDING, report it and stop before dependent work.
4. Write a short plan listing files to create or change.
5. Implement the tasks in order, integrating with existing modules without duplicating them.
6. Run tests after each layer and the full suite at the end; fix regressions.
7. Update documentation.

**Rules**

1. You are the primary implementation owner; work directly in the repository.
2. Inspect before changing. Never assume it is empty. Do not rewrite working code without written justification.
3. Implement only approved scope. No mock data in production paths. No TODO placeholders for required behaviour.
4. Never claim a test passed without running it; unrun checks are NOT RUN. Never suppress errors to get a pass.
5. Follow the architecture and conventions of `00_PROJECT_MASTER_GUIDE.md`. Keep secrets out of source control.
6. Never type, alter or generate Qur’anic text; TTS never receives it.
7. Update documentation, `.env.example` and `IMPLEMENTATION_STATUS.md`.
8. Do not start another Epic until this gate passes.

## H. Testing Requirements

- API integration: each endpoint, duplicate email, weak or missing fields, expired and reused refresh token, reused or expired recovery token, rate limit, identical error bodies.
- Android: view-model states, offline registration creates nothing, expired session redirects, back button after sign-out shows no account data.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-001-AC1 | | | |
| US-001-AC2 | | | |
| US-001-AC3 | | | |
| US-001-AC4 | | | |
| US-002-AC1 | | | |
| US-002-AC2 | | | |
| US-002-AC3 | | | |
| US-002-AC4 | | | |
| US-003-AC1 | | | |
| US-003-AC2 | | | |
| US-003-AC3 | | | |
| US-004-AC1 | | | |
| US-004-AC2 | | | |
| US-004-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Stable: `SessionManager`, `SessionEndedListener`, authenticated HTTP client, server `@CurrentUser` and auth guard. Every later learner feature requires authentication and must register cleanup with `SessionEndedListener`.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
