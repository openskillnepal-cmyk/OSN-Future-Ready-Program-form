# Project Architecture

## 1. Architectural Pattern

The portal is built as a **Next.js App Router modular monolith** targeting AWS App Runner (`output: "standalone"`). All public pages, admin pages, Server Actions, and Route Handlers live in a single deployable codebase with strict module boundaries under `src/lib/`.

## 2. Directory Structure

- `src/app/` â€” App Router pages and API Route Handlers (`/api/health`, `/api/applications`, `/api/admin`, `/api/auth`).
- `src/i18n/` â€” Bilingual English (`en`, default) and Nepali (`ne`) dictionaries, cookie-persisted `I18nProvider`, and locale utilities.
- `src/components/` â€” Reusable UI primitives (`ui/`), layout chrome (`layout/`), public sections (`public/`), and admin modules (`admin/`).
- `src/lib/config/` â€” Typed Zod environment configuration supporting `development`, `staging`, and `production`.
- `src/lib/db/` *(Phase 2)* â€” Prisma client singleton and transactional helpers.
- `src/lib/selection/` *(Phase 4)* â€” Row-locked PostgreSQL transaction enforcing `SELECTED_PHYSICAL <= 50`.
- `src/lib/email/` *(Phase 5)* â€” Modular `EmailAdapter` (AWS SES + Dev console logger).

## 3. Environment Separation

- **Development:** `.env.local`, `DevConsoleLogger` email adapter, local PostgreSQL (Phase 2+).
- **Staging:** AWS App Runner + AWS Secrets Manager (`osn/staging/*`), private RDS, Cognito staging pool, SES sandbox.
- **Production:** AWS App Runner (`openskillnepal.com`) + AWS Secrets Manager (`osn/prod/*`), private RDS, Cognito production pool, SES production.
