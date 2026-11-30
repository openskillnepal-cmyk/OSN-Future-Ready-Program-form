# Development Log

## Phase 0 — Repository Discovery & Planning
- Inspected empty workspace, verified 2026 stable package baselines, and documented the 14-entity PostgreSQL ER diagram, 50-seat concurrency strategy, bilingual EN/NE architecture, and AWS deployment topology.

## Phase 1 — Foundation
- Installed Node.js `v26.13.1` LTS, initialized Git (`main` branch), configured Next.js `16.4.6`, React `19.3.1`, TypeScript `5.8.3` (`strict`), Tailwind CSS `4.3.5`, Zod `4.6.7`, bilingual EN/NE i18n, and `GET /api/health`.

## Phase 2 — Database & Backend
- Provisioned Neon Lakebase Postgres (`production` branch), configured Prisma `7.10.1` + `@prisma/adapter-pg`, created the 14-entity schema (omitting gender, enforcing `<18` guardian consent), applied initial migration `20261130124700_init`, seeded Wards 1–9 + 3 roles + 4 evaluation criteria, and implemented `/api/applications` & `/api/applications/status`.

## Phase 3 — Public Website
- Built the 12-section bilingual landing page (`/`), `/apply`, `/application-status`, and `/privacy`.
- Added mandatory `email`, `citizenshipNumber`, `fatherName`, `motherName`, and `grandfatherName` fields with migration `20261130144948_add_applicant_family_citizenship_required_email`.
- Integrated official bilingual Urlabari Municipality banners and expanded the 12-section EdTech homepage content.

## Phase 4 — Administration
- Implemented AWS Cognito OAuth2 PKCE + JWKS verification (`jose`), RBAC (`SUPER_ADMIN`, `COORDINATOR`, `REVIEWER`), row-locked 50-seat selection service (`SELECT ... FOR UPDATE`), explicit online assignment, CSV export, cohort & bilingual settings management, and `AuditLog`.

## Phase 5 — Communication
- Integrated `@aws-sdk/client-ses` with modular `AwsSesEmailAdapter` + `DevConsoleLoggerAdapter`, 5 transactional email templates, and cohort broadcast API.

## Phase 6 & 6.1 — Testing, Security & Closure
- Created isolated Neon test branch `test-phase6`, added CSP & security headers, admin mutation Origin/CSRF validation, CSV formula-injection neutralization, Vitest unit/integration/concurrency/E2E suite (17/17 passing), and Playwright responsive/bilingual browser suite (2/2 passing).

## Phase 7 — AWS Deployment Preparation
- Added `apprunner.yaml`, production `Dockerfile`, `DEPLOYMENT.md`, `DEVELOPMENT_LOG.md`, and `CHANGELOG.md`.
