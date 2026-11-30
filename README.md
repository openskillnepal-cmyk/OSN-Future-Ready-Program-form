# OSN Future Ready Programme 2026 â€” Application & Promotional Portal

**Project Owner:** Open Skill Nepal Pvt. Ltd.  
**Municipal Partner:** Urlabari Municipality, Morang, Nepal (Wards 1â€“9)  
**Primary Domain:** `openskillnepal.com`

---

## Overview

Unified bilingual (English / Nepali) promotional and participant application platform for **OSN Future Ready Programme 2026** (*"Preparing Students to Build the Future with AI."*).

- **Public Portal:** Landing page (`/`), Application form (`/apply`), Application status tracker (`/application-status`), Privacy policy (`/privacy`).
- **Admin Dashboard:** Protected administration portal (`/admin`) backed by AWS Cognito, RBAC (`SUPER_ADMIN`, `REVIEWER`, `COORDINATOR`), 50-seat transactional physical selection enforcement, and explicit online pathway assignment.

## Technology Stack

- **Runtime:** Node.js 26 LTS
- **Framework:** Next.js `16.4.6` (App Router, TypeScript `strict`)
- **UI & Styling:** React `19.3.1`, Tailwind CSS `4.3.5`, `lucide-react`
- **Validation:** Zod `4.6.7`
- **Database (Phase 2):** PostgreSQL 16 + Prisma ORM `7.10.1`
- **Cloud (Phase 7â€“8):** AWS App Runner, RDS PostgreSQL, Cognito, SES, Secrets Manager

## Local Development Setup (Phase 1)

1. Copy `.env.example` to `.env.local`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npm run dev
   ```
4. Verify TypeScript and production build:
   ```bash
   npm run typecheck
   npm run build
   ```
5. Health check endpoint: `GET /api/health`
