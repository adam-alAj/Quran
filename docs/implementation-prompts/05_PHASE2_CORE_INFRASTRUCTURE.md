# 05 — Phase 2: Core Infrastructure

## Agent role
Backend and platform architect.

## Objective
Shared persistence, security primitives, authorization, audit and client core services that every Epic uses. Feature screens and endpoints belong to the Epics.

## Prerequisites
Prompt 04 passed. D-17 approved.

## Tasks
- [ ] Database: Prisma setup and migrations for `users`, `user_profiles`, `user_roles`, `sessions`, `recovery_tokens`, `audit_log`. Content, media and learning tables are added by their Epics following file 01 §5.
- [ ] Security primitives: Argon2id hashing, access and refresh token service with rotation and reuse detection, auth guard.
- [ ] Authorization: exactly `ADMIN` and `LEARNER`, a deny-by-default backend guard, admin route enforcement, and ownership checks for `/me` routes. Route action constants are not separately assignable permission groups.
- [ ] Bootstrap command: create the first `ADMIN` and assign/remove only `ADMIN` or `LEARNER`. Preserve at least one active ADMIN. No default password in code.
- [ ] Audit service (append only; the application database role cannot update or delete audit rows).
- [ ] Input validation pipeline, rate limiting, security headers, CORS allowlist.
- [ ] Storage and mailer interfaces with local adapters; signed URL helper.
- [ ] Android: network client, error mapping, encrypted token store, Room and DataStore bases, connectivity monitor, dispatcher injection.
- [ ] Backup and restore scripts for local and staging use.

## Testing
Token expiry, rotation and reuse; guard denies undeclared routes; permission matrix unit tests; audit immutability; migrations from empty; rate limit; storage round trip against the container.

## Acceptance gate
- [ ] All tests pass and are recorded. Migrations apply cleanly.
- [ ] Roles assignable by command and enforced on a test-only protected route that is not shipped.
- [ ] Documentation and `.env.example` updated; status file updated.

## Completion report
Interfaces created, migrations, test results, decisions, deviations.

## Handoff
Stable: auth guard, `requirePermission`, `AuditService.record`, storage and mailer interfaces, error format, Android core modules. Next: run **Part A of prompt 28**, then prompt 06.
