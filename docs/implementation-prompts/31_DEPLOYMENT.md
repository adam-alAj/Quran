# 31 — Deployment Preparation and Production Deployment

## Agent role
Release and operations engineer.

## Objective
A repeatable staging and production deployment, a signed Android release, and tested rollback.

## Prerequisites
Prompt 30 passed. D-23 software stack is approved, but hosting/database/media/email/region providers remain pending; D-24 targets and D-25 privacy/legal decisions also remain pending. Do not treat the owner’s preliminary provider, adult-audience or launch selections as approvals. The owner provides hosting, domain, email, ad and store accounts. **Never deploy to production, publish to a store, or spend money without explicit approval in the current session.**

## Tasks
- [ ] Container images; static admin build; infrastructure configuration for the chosen provider.
- [ ] Secrets in a secret manager; per-environment configuration.
- [ ] TLS, private bucket, database backups, log and error monitoring, uptime check, alerts.
- [ ] Release pipeline: tests → release check (prompt 28 Part A) → migrate → deploy → smoke test.
- [ ] Deploy to staging and run journeys A to D there.
- [ ] Android: signed app bundle (keys outside the repository), shrinking with a tested release build, versioning, production ad IDs.
- [ ] Verify **current** store requirements from official policy pages: target API level, data safety form, privacy policy, ads declaration, account deletion, families policy if children are targeted. Report each gap.
- [ ] Production bootstrap: first administrator, approved verse import with checksum, reviewed content only.
- [ ] Runbooks: deploy, rollback, restore, content withdrawal, incident, key rotation.

## Testing
Staging smoke and journeys; rollback rehearsal; restore rehearsal; release build on physical devices.

## Acceptance gate
- [ ] Staging verified and rollback rehearsed.
- [ ] Production deployed and smoke tested **with owner approval**; otherwise record `READY, NOT DEPLOYED`.

## Completion report and handoff
Environments, versions, results, pending owner actions. Prompt 32 assumes a deployed or deployment-ready system.
