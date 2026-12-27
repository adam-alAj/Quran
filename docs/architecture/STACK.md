# Foundation stack and versions

**Selected for Prompt 04:** 2026-12-25; tooling correction checked 2026-12-26. Versions below are exact pins unless a range is shown. AWS remains excluded. D-23 approves the technologies, not a production provider. Local Compose services are development-only. Review dependency upgrades through lockfile changes and CI.

## Runtime and web/API

| Component | Version | Notes |
|---|---:|---|
| Node.js | 26.15.1 LTS | `.nvmrc`, `engines` and CI pin. Verified locally using the checksum-verified Node distribution in ignored `.tools/node26`. |
| npm | 11.x | `package-lock.json` pins the resolved graph. |
| NestJS | 12.7.6 | ESM-compatible; packages kept on the same Nest major. |
| Nest CLI / schematics | 12.1.0 / 12.1.0 | ESM/Vitest project toolchain. |
| Nest Config / Swagger | 12.1.2 / 12.2.0 | Standard Schema-era config package; OpenAPI 3 generation. |
| TypeScript | 6.0.3 | Strict settings in both projects; within typescript-eslint 8.77 supported range. |
| React / React DOM | 19.3.1 | Static Arabic RTL admin shell. |
| Vite / React plugin | 8.4.6 / 6.4.0 | Vite 8 supports current Node LTS. |
| Prisma ORM / client / PostgreSQL adapter | 7.10.1 | Stable maintained 7.x line selected for the initial skeleton; use generated client and PostgreSQL driver adapter. Root npm overrides pin Prisma's transitive `effect` to 3.22.1 and `mysql2` to 3.25.0 to clear current advisories. Keep overrides until Prisma's dependency pins include patched versions. Re-evaluate Prisma 8 separately due its new query API. |
| Vitest | 5.1.2 | Backend unit and PostgreSQL integration tests; web component tests. |
| Playwright | 1.66.1 | Browser test runner; CI installs Chromium. |
| ESLint / Prettier | 10.17.0 / 3.10.3 | JavaScript/TypeScript lint and format. |

## Android

| Component | Version | Notes |
|---|---:|---|
| JDK | 17 minimum; 21 CI | AGP supports JDK 17+; CI uses a current LTS. |
| Android Gradle Plugin | 9.4.1 | Officially supports API 37. |
| Gradle wrapper | 9.6.0 | AGP 9.4 minimum/default Gradle line. |
| Kotlin | 2.5.0 | AGP 9 built-in Kotlin integration; Compose compiler plugin matches Kotlin. |
| Compose BOM | 2026.09.00 | Stable BOM documented by Android Developers. |
| compileSdk / targetSdk / minSdk | 37 / 37 / 26 | target 37 follows approved D-10, subject to Google Play rule at release. |
| Hilt | 2.61 | Hilt Gradle plugin + KAPT for app DI skeleton. |
| Compose Navigation | 2.9.7 | Compose destination/navigation skeleton. |
| ktlint / detekt | 13.1.0 / 1.23.8 | Android style and static analysis tasks. Detekt 1.23.8 is the latest version listed by the Gradle Plugin Portal; verify compatibility when the Android SDK build environment is available. |

## Local services

PostgreSQL 17 Alpine, PGSTY SILO `RELEASE.2026-12-26T00-00-00Z`, and Mailpit `v1.29.2`. SILO is an independent, community-maintained MinIO-derived S3 server and is not affiliated with, endorsed by, or sponsored by MinIO, Inc. Credentials in Compose are explicitly local-only placeholders. These are not production provider choices. See `infra/README.md` for compatibility and volume handling.

## Sources checked on 2026-12-25; SILO references checked on 2026-12-28

- [Node.js releases](https://nodejs.org/en/about/previous-releases)
- [NestJS releases](https://github.com/nestjs/nest/releases), [Nest CLI](https://www.npmjs.com/package/%40nestjs/cli), [Nest configuration](https://github.com/nestjs/config/releases), [nestjs-pino](https://www.npmjs.com/package/nestjs-pino)
- [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3), [Vite 8.4 announcement](https://vite.dev/blog), [TypeScript 6 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html), [Prisma ORM 7 releases](https://github.com/prisma/orm/releases)
- [AGP 9.4.0 release notes/API compatibility](https://developer.android.com/build/releases/agp-9-4-0-release-notes), [Gradle/AGP compatibility](https://developer.android.com/build/releases/about-agp), [Kotlin releases](https://kotlinlang.org/releases.html), [Compose BOM setup](https://developer.android.com/develop/ui/compose/bom), [Hilt Gradle setup](https://dagger.dev/hilt/gradle-setup)
- [PGSTY SILO project](https://github.com/pgsty/silo), [download/container guide](https://silo.pgsty.com/download/), [MinIO compatibility and migration notes](https://silo.pgsty.com/compatibility/), [native healthcheck](https://silo.pgsty.com/compatibility/feature/healthcheck/)

## Lockfiles

`package-lock.json` is the npm workspace lockfile. `android/gradle/wrapper/gradle-wrapper.properties` pins the Gradle distribution; `android/gradle/libs.versions.toml` pins Android and Kotlin plugins/libraries.
