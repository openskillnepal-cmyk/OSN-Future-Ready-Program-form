# AWS Deployment Architecture & Runbook

**Application:** OSN Future Ready Programme 2026  
**Primary Domain:** `openskillnepal.com`  
**Recommended AWS Region:** `ap-southeast-2` (Mumbai)

---

## 1. Target AWS Architecture

```text
GitHub (main)
  â””â”€â”€â–º AWS App Runner (Next.js Standalone on Port 3000, Health: /api/health)
         â”œâ”€â”€â–º VPC Connector (Private Subnets) â”€â”€â–º Private AWS RDS PostgreSQL 16 (Port 5432, SSL)
         â”œâ”€â”€â–º AWS Cognito (Admin OAuth2 PKCE + JWKS)
         â”œâ”€â”€â–º AWS SES (Transactional Email: noreply@openskillnepal.com)
         â””â”€â”€â–º AWS Secrets Manager (osn/staging/* and osn/prod/*)
```

---

## 2. Private RDS PostgreSQL & VPC Networking

1. Create a VPC with at least **two Private Subnets** across two Availability Zones.
2. Create a **DB Subnet Group** using those Private Subnets and launch **AWS RDS PostgreSQL 16** with `PubliclyAccessible = false`, automated backups enabled (minimum 7-day retention), and storage encryption enabled.
3. Create an **App Runner VPC Connector** attached to the same Private Subnets with security group `AppRunnerConnectorSG`.
4. Configure the RDS security group (`RdsPostgresSG`) inbound rule:
   - **Type:** PostgreSQL (`TCP 5432`)
   - **Source:** `AppRunnerConnectorSG` *(never `0.0.0.0/0`)*
5. Set `DATABASE_URL` with `?sslmode=require` (or `sslmode=verify-full` with AWS RDS CA bundle).

---

## 3. Environment & AWS Secrets Manager Configuration

Store sensitive variables in **AWS Secrets Manager** (`osn/staging/app` and `osn/prod/app`) and map them to App Runner environment variables:

| Variable | Staging | Production (`openskillnepal.com`) |
|---|---|---|
| `NODE_ENV` | `production` | `production` |
| `APP_ENV` | `staging` | `production` |
| `NEXT_PUBLIC_APP_URL` | `https://staging.openskillnepal.com` | `https://openskillnepal.com` |
| `NEXT_PUBLIC_PRIMARY_DOMAIN` | `openskillnepal.com` | `openskillnepal.com` |
| `DATABASE_URL` | RDS Staging URI (`?sslmode=require`) | RDS Production URI (`?sslmode=require`) |
| `AWS_REGION` | `ap-southeast-2` | `ap-southeast-2` |
| `COGNITO_USER_POOL_ID` | Staging Pool ID | Production Pool ID |
| `COGNITO_CLIENT_ID` | Staging Client ID | Production Client ID |
| `COGNITO_CLIENT_SECRET` | Staging Client Secret | Production Client Secret |
| `COGNITO_DOMAIN` | `https://<staging-domain>.auth.ap-southeast-2.amazoncognito.com` | `https://<prod-domain>.auth.ap-southeast-2.amazoncognito.com` |
| `AUTH_SESSION_SECRET` | 64-char random secret | 64-char random secret |
| `EMAIL_ADAPTER` | `ses` | `ses` |
| `SES_FROM_EMAIL` | `noreply@openskillnepal.com` | `noreply@openskillnepal.com` |

---

## 4. AWS Cognito Setup (Administrators Only)

1. Create a Cognito User Pool with **Self-registration disabled** (administrators are invited/created by AWS/OSN operators only).
2. Configure App Client with Authorization Code Grant + `openid`, `email`, `profile` scopes.
3. Set Callback URL: `https://openskillnepal.com/api/auth/callback` and Sign-out URL: `https://openskillnepal.com/admin`.
4. Pre-provision matching `Administrator` rows in PostgreSQL (`email` + `AdminRole`: `SUPER_ADMIN`, `COORDINATOR`, or `REVIEWER`).

---

## 5. AWS SES Setup

1. Verify domain `openskillnepal.com` in AWS SES (`ap-southeast-2`) using DKIM/SPF/DMARC DNS records.
2. Request **SES Production Access** to move out of the SES Sandbox before public launch.

---

## 6. Database Migration Procedure

Run migrations from a secure VPC-connected runner (e.g., AWS CodeBuild in VPC or bastion host) against the private RDS instance before routing production traffic:

```bash
npx prisma migrate deploy
npx tsx prisma/seed.ts
```

---

## 7. Custom Domain (`openskillnepal.com`) & Health Check

1. In App Runner, set Health Check protocol to **HTTP**, path `/api/health`, interval `10s`.
2. Link custom domain `openskillnepal.com` (and `www.openskillnepal.com`), add the ACM DNS validation CNAMEs, and point apex/CNAME records as instructed by App Runner.

---

## 8. Backup & Rollback Strategy

- **Database Backups:** Automated daily RDS snapshots + Point-in-Time Recovery (PITR) enabled. Take a manual RDS snapshot before every schema migration.
- **Application Rollback:** Use App Runner's **Deployments** history to roll back immediately to the previous healthy image/commit.
- **Database Rollback:** Restore from pre-migration RDS snapshot or apply a forward-fix migration (`prisma migrate deploy`); never run `prisma migrate reset` in production.
