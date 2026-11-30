# Changelog

All notable changes to the **OSN Future Ready Programme 2026** portal are documented in this file.

## [0.7.0] — Phase 7: AWS Deployment Preparation
- Added AWS App Runner build/run manifest (`apprunner.yaml`) and multi-stage standalone `Dockerfile`.
- Added `DEPLOYMENT.md`, `DEVELOPMENT_LOG.md`, and `CHANGELOG.md`.

## [0.6.1] — Phase 6 & 6.1: Testing, Security & Closure
- Added explicit `Origin`/`Referer` and `Sec-Fetch-Site` CSRF validation on all admin mutations and logout.
- Added `Content-Security-Policy` and `X-DNS-Prefetch-Control` headers in `next.config.ts`.
- Added Vitest unit, integration (50-seat concurrent lock), RBAC, mocked SES, and E2E suites (17/17 passing) plus Playwright desktop/mobile EN/NE browser tests (2/2 passing).

## [0.5.0] — Phase 5: Communication
- Added modular `AwsSesEmailAdapter` and `DevConsoleLoggerAdapter` with 5 notification templates and admin cohort broadcast API.

## [0.4.0] — Phase 4: Administration
- Added AWS Cognito PKCE authentication, RBAC (`SUPER_ADMIN`, `COORDINATOR`, `REVIEWER`), `/admin` dashboard, row-locked 50-seat selection service, explicit online training assignment, CSV export, and `AuditLog`.

## [0.3.0] — Phase 3: Public Website
- Built 12-section bilingual EN/NE homepage with official Urlabari Municipality banners, `/apply` (with `<18` minor consent, citizenship, and family fields), `/application-status`, and `/privacy`.

## [0.2.0] — Phase 2: Database & Backend
- Implemented 14-entity Prisma `7.10.1` schema, migrations, seed script (Urlabari Wards 1–9), and public application/status APIs.

## [0.1.0] — Phase 1: Foundation
- Initialized Next.js `16.4.6`, TypeScript `5.8.3`, Tailwind CSS `4.3.5`, bilingual i18n, and `/api/health`.
