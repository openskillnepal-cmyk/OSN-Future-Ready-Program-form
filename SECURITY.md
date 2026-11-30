# Security Architecture & Controls

## 1. Administrator Authentication & RBAC
- **AWS Cognito Hosted UI (OAuth2 Authorization Code + PKCE):** Production and staging administrators authenticate via Cognito; ID tokens are verified against Cognito JWKS (`jose`).
- **No Public Admin Registration:** Only pre-provisioned active `Administrator` records in PostgreSQL are permitted to sign in.
- **Role-Based Access Control:** `SUPER_ADMIN`, `COORDINATOR`, and `REVIEWER` roles enforced server-side via `requireAdmin(permission)` on every `/api/admin/*` route and `/admin` page.
- **Session Cookies:** Signed HTTP-only `SameSite=Lax` cookies (`Secure` in staging/production).
- **Development Guard:** Local dev sign-in (`/api/auth/dev-login`) is strictly disabled whenever `APP_ENV !== "development"` or Cognito is configured.

## 2. Public Endpoint Hardening
- **Validation:** All inputs validated with Zod (`applicationSubmissionSchema`, `applicationStatusLookupSchema`).
- **Rate Limiting:** Sliding-window rate limits on `POST /api/applications` and `POST /api/applications/status`.
- **Status Lookup Privacy:** Requires both `referenceNumber` and `mobileNumber`; returns only sanitized applicant-owned fields.
- **Data Minimization:** Gender field omitted; minor applicants (`< 18`) require guardian contact & consent.

## 3. Database & Concurrency Integrity
- **SQL Injection Prevention:** Parameterized Prisma ORM queries across all endpoints.
- **50-Seat Physical Capacity Lock:** `applySelectionDecision()` acquires `SELECT ... FOR UPDATE` on `Programme` inside a PostgreSQL transaction before approving `SELECTED_PHYSICAL`.
- **CSV Formula Neutralization:** Exported CSV cells neutralize leading `=`, `+`, `-`, `@`.

## 4. Auditability & Secrets
- All admin mutations, logins, selections, settings updates, and CSV exports write immutable rows to `AuditLog`.
- `.env*` files are excluded via `.gitignore`; production secrets are managed via AWS Secrets Manager.
