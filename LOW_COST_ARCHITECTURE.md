# Low-Cost V1 Architecture

**Status:** Advisory provider comparison. The owner approved the software stack only under D-23; no hosting, database, media, email or region provider is approved. Prepared 25 December 2026.

## Constraints and comparison approach

AWS is completely excluded. D-23 approves Kotlin/Compose, NestJS/TypeScript, PostgreSQL/Prisma, React/Vite and OpenAPI 3, but explicitly does not approve a hosting, database or media provider; the owner preliminarily chose to defer providers on 2026-12-30. This document compares candidates and portability constraints; it does not select a provider. Almost-zero budget is a constraint, but no numeric ceiling was supplied. Adults are the preliminary intended audience, not a final D-25 approval; launch geography, residency, audience size, availability, recovery targets, billing ownership and team skills remain unresolved.

| Concern | Proposed V1 choice | Reason |
|---|---|---|
| Android learner app | Kotlin + Jetpack Compose, native Android | Preserves the source architecture and offline/audio capabilities. |
| API | NestJS modular monolith in TypeScript, one container | One deployable reduces operational work; no V1 requirement justifies microservices. |
| Relational data | PostgreSQL + Prisma | Fits curriculum versions, review workflow, roles, progress and audit data. |
| Admin | React + Vite, Arabic RTL by default; Cloudflare Pages static hosting | Static admin avoids a continuously running web server; it calls the API. |
| API hosting | **Pending provider comparison**; keep a container deployable on more than one host | Render paid web services, other managed container hosts and Cloudflare Workers are candidates with different costs and operational constraints. |
| Database | **Pending provider comparison**; PostgreSQL remains the approved database technology | Compare Supabase, Neon, Render and other managed PostgreSQL offerings for free caps, suspension, backup, recovery, sustainable cost and migration path. |
| Media | **Pending provider comparison**; keep storage behind a private object-storage interface | Cloudflare R2 is a candidate for its free allowance and no-egress model; validate lifecycle, recovery, signed URL and overage behavior against requirements before selection. |
| Email | Provider remains pending D-25 and owner approval; implement an email adapter | A low-cost candidate is Resend, but its published 30-day message retention requires privacy review. No production email provider is selected here. |
| Local development | Docker Compose: PostgreSQL, MinIO, Mailpit | $0 recurring service cost; reproducible local dependencies and no provider account needed. |

## Alternatives considered

| Alternative | Fit and tradeoff |
|---|---|
| Supabase Pro | Managed PostgreSQL, auth and storage in one service, published from $25/month. It is a reasonable simplification if owner prefers one platform. It may duplicate the NestJS auth/API responsibilities, so use it for PostgreSQL/storage only unless D-23 explicitly changes the backend boundary. Free projects pause after inactivity and have no automatic backups; not a production baseline. |
| Neon + Render API | Neon Free is useful for development/previews and has usage caps; compute suspends at its limits. Launch usage billing can be low for intermittent use, but database/API are split across vendors and recovery/SLA expectations need validation. |
| Cloudflare Workers + D1 | Low entry cost and integrated edge deployment, but D1 is SQLite, has per-database limits and changes the selected NestJS/PostgreSQL architecture. This is a deliberate architecture rewrite, not a drop-in hosting choice. |
| Firebase | Fast mobile services, but Firestore is a NoSQL model unlike the selected relational workflow; storage/functions require billing-plan considerations. It would also move responsibility away from the NestJS/Postgres design. |
| All-free cloud production | Attractive apparent $0, but common free services pause, expire, omit automatic backups or have resource caps. Not acceptable as the only store for learner accounts and authored content. |

## Cost model

Prices below are the providers’ published USD list prices observed for this review, not quotes. Taxes, domain, payment method, region, outbound traffic, add-ons and future price changes are excluded. Check the live pricing pages before purchase.

### Near-zero development

Local Compose services cost **$0/month in provider fees** (hardware, electricity and developer time excluded). Disposable cloud previews may use free tiers, with synthetic/non-sensitive data only. No production learner data should depend on a pausing or expiring free database.

### Small production baseline

Illustrative starting configuration: Render Hobby workspace, one $7/month 0.5 CPU/512 MB web service, one $6/month PostgreSQL compute instance plus 5 GB at $0.30/GB-month, Cloudflare Pages free static hosting, R2 usage within the published free allowance, and no selected email provider. The arithmetic is **about $14.50/month** before domain, tax, overages and optional services. Render documents a 5 GB workspace bandwidth allowance on Hobby and $0.15/GB overage; confirm current account terms. This is not a service-level or capacity estimate.

R2 currently publishes 10 GB-month storage, one million Class A and ten million Class B operations in its free allowance, with no egress charge. New pay-as-you-go subscriptions created on/after 1 January 2027 have a published standard-storage rate of $0.0185/GB-month after allowance; pricing differs for existing subscriptions. At the date of this document, that upcoming date is close enough that a buyer must verify the applicable rate.

Resend publishes a $0 tier capped at 3,000 messages/month and 100/day with 30-day retention; Pro is $20/month at 50,000/month, also with 30-day retention. These figures do not resolve whether message retention is acceptable for account verification and recovery. D-25 review and vendor terms control selection.

### Growth illustration (not a forecast)

For planning sensitivity only: Render Pro workspace ($25/month), API instance ($25/month), PostgreSQL compute ($19/month), 20 GB database storage ($6/month), 50 GB workspace outbound bandwidth with 25 GB included and 25 GB overage at $0.15 ($3.75), R2 100 GB-month with 10 GB allowance at $0.0185 for 90 GB ($1.67), 20 million R2 Class B reads with 10 million allowance ($3.60), and Resend Pro ($20) totals approximately **$104/month**. This is a constructed scenario; exact Render plan allowances, R2 operation classification, account age and email tier must be confirmed. Audio egress volume and request pattern can move costs materially.

## Data, deployment and security boundaries

- Keep PostgreSQL as the system of record. API validates configuration on startup, logs structured events with request IDs, exposes health/readiness and generates OpenAPI.
- Use TLS for all external traffic. Keep database non-public where the selected provider supports it; restrict credentials and rotate them. Do not commit secrets.
- R2 bucket is private. API issues short-lived signed GET/PUT URLs; treat every URL as a bearer credential. Never publish permanent media URLs or overwrite an immutable published object key.
- Use a backend email port so the selected provider can change without changing account workflows. Do not send passwords or raw reset tokens to logs. Store only token hashes; single-use and expiry rules remain subject to D-01/D-02 approval.
- Keep admin authorization server-side. Re-check current role permissions per request and audit role changes, publication and deletion actions.
- Advertising and analytics are not included in this architecture choice. D-20/D-21 remain pending D-25 privacy, age-audience and consent decisions.
- Static admin hosting is not an authorization boundary. The API enforces all access control.

## Backup and disaster recovery

Render documents point-in-time recovery windows by plan (3 days on Hobby and 7 days on Pro+ in the cited documentation); verify the selected plan and region at purchase. Database recovery does not restore R2 objects. A database backup plus an independently retained, encrypted logical export and periodic restore exercise is the proposed engineering shape, but destination, retention, encryption-key ownership, recovery objectives and cost require D-24/D-25 approval. Media objects need their own inventory, checksum validation and separate recovery/copy policy. Do not claim RPO/RTO achievement until a restore drill demonstrates it.

## Dependencies and open risks

1. D-25: legal/privacy review, preliminary adult audience, launch countries, data residency, provider retention and account deletion.
2. D-24: availability, latency, RPO/RTO, backup cadence and capacity. Confirm Render plan recovery limits against owner-approved targets once D-24 is approved.
3. D-23 owner approval: provider, region, billing owner and allowed recurring ceiling.
4. Audio size, expected library and playback/download volume are unknown; media cost and capacity cannot be forecast yet.
5. D-01/D-02 must settle password and recovery behavior; D-17 must settle admin roles; D-07/D-28 must settle offline deletion and retirement behavior.
6. Provider terms, regional availability and pricing change. Revalidate before procurement and deployment.

## Official references

- [Render pricing](https://render.com/pricing), [web service plans](https://render.com/hosting/web-apps), [free services](https://render.com/docs/free), [PostgreSQL backups](https://render.com/docs/postgresql-backups)
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/), [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- [Supabase pricing](https://supabase.com/pricing), [free project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [backups](https://supabase.com/docs/guides/platform/backups)
- [Neon pricing](https://neon.com/pricing), [Neon plans](https://neon.com/docs/introduction/plans)
- [Firebase Firestore pricing](https://firebase.google.com/docs/firestore/pricing), [Firebase Storage plan changes](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
- [Resend pricing](https://resend.com/pricing)
