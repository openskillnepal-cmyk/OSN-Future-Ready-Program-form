# Phase 8 Serverless Cost-Optimization Strategy
## OSN Future Ready Programme 2026 — `openskillnepal.com`

**Project ID:** `948588893494` (`OSN-form` profile, `ap-southeast-2` Sydney)  
**AWS Plan State:** `FREE` (`ACTIVE`, `$100.00 USD` credits remaining until `2027-05-26`)  
**Usage Profile:** Occasional-use programme portal (registration campaigns, application review, 50-seat physical & online selection, periodic reporting)  
**Status:** Strategy Proposal — **No AWS resources provisioned; awaiting explicit approval**

---

## 1. Executive Comparison: ECS + ALB + RDS vs. Serverless Lambda Architecture

| Dimension | Previous Proposal: ECS Fargate + ALB + RDS | Recommended: AWS Lambda + CloudFront + Serverless Postgres |
|---|---|---|
| **Idle Cost (Off-Campaign)** | ~\$43 – \$53 / month (24/7 fixed baseline) | **~\$0 – \$2 / month** (pay-per-request + scale-to-zero) |
| **Campaign Cost (Active Months)** | ~\$45 – \$60 / month | **~\$1 – \$5 / month** |
| **Code Rewrite Required** | None | **None** (reuses Next.js standalone `Dockerfile` via AWS Lambda Web Adapter) |
| **HTTPS / Custom Domain (`openskillnepal.com`)** | ALB + ACM (`ap-southeast-2`) | **CloudFront + ACM (`us-east-1`)** → Lambda Function URL (`ap-southeast-2`) |
| **Cold Starts** | None (always-on) | ~1.2 – 2.5 s after idle (acceptable for occasional use) |
| **Free Plan Compatibility** | Supported (`ecs`, `rds`) | Supported (`lambda`, `cloudfront`, `cognito-idp`, `sesv2`, `s3`) |

---

## 2. Component-by-Component Evaluation

### 1. AWS Lambda for Application Hosting (Next.js `16.4.6`)
- **Recommended Packaging:** **Docker Container Image on AWS Lambda (`ap-southeast-2`) with AWS Lambda Web Adapter (`AWS_LWA_PORT=3000`)**.
- **Why Lambda Web Adapter instead of rewriting routes:** It adds a single binary layer to our existing [Dockerfile](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/Dockerfile) and runs `node server.js` unmodified. All 17 Next.js App Router pages, Server Actions, cookies, and API Route Handlers (`/api/applications`, `/api/admin/*`, `/api/auth/*`, `/api/health`) work identically without code rewrites.
- **Cold Start Mitigation:** Allocate `1024 MB` memory (faster vCPU during init) without paying for Provisioned Concurrency.

### 2. AWS API Gateway vs. Lambda Function URL
- **Recommendation:** Use a **Lambda Function URL** (`ap-southeast-2`) behind **Amazon CloudFront** rather than API Gateway.
- **Why:** API Gateway adds ~\$1.00–\$3.50/million requests and has stricter payload/timeout behavior, whereas Lambda Function URLs are **free** (only standard Lambda invocation charges apply).
- **Compatibility Note:** Per AWS new-experience rules, CloudFront is created globally (`us-east-1` ACM certificate for `openskillnepal.com`) pointing to the **`ap-southeast-2`** Lambda Function URL. **Lambda@Edge is NOT used** (prohibited by project SCPs).

### 3. Amazon Cognito (`ap-southeast-2`)
- **Cost:** **\$0/month** (AWS Cognito Essentials/Lite Free Tier covers up to 10,000–50,000 MAUs; we only have a handful of OSN administrators).
- **Security:** Self-registration disabled; OAuth2 PKCE + JWKS verification already implemented in [cognito.ts](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/src/lib/auth/cognito.ts).

### 4. Amazon SES (`ap-southeast-2`)
- **Cost:** **~\$0/month** for occasional campaign volume (outbound email ~\$0.10 per 1,000 emails).
- **Sandbox Note:** Currently `ProductionAccessEnabled: false`; domain verification (`openskillnepal.com` DKIM/SPF/DMARC) and a production-access request are required before emailing public applicants.

### 5. Amazon S3 (`ap-southeast-2`)
- **Usage:** Only if optional file storage/exports are needed (static assets like `public/images/urlabari-*.png` are already bundled in Next.js or can be cached by CloudFront).
- **Cost:** **<\$0.10/month** for <1 GB storage with Block Public Access enabled.

### 6. Database Options (Serverless PostgreSQL vs. RDS)
| Database Option | Idle Cost | Pooled Connections | 50-Seat `FOR UPDATE` Lock | Recommendation |
|---|---|---|---|---|
| **Neon Lakebase Postgres (Already Provisioned)** | **\$0** (scales to zero) | Built-in `-pooler` (PgBouncer) | **Fully supported** | **Recommended for lowest cost** |
| **AWS Aurora Serverless v2 (w/ Auto-Pause)** | **\$0** when paused (~5–15s wake-up) | Requires RDS Proxy (+\$11/mo) or `max: 1` | **Fully supported** | Viable if 100% AWS-hosted DB is required |
| **AWS RDS `db.t4g.micro`** | ~\$14–\$17/mo (24/7) | Direct / `max: 1` | **Fully supported** | Avoid for occasional use (fixed 24/7 bill) |

- **Connection Pooling & Concurrency Safety:**
  - In [prisma.ts](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/src/lib/db/prisma.ts), set `Pool({ connectionString, max: 1 })` in Lambda/serverless mode so each Lambda container opens at most 1 pooled connection to Neon's `-pooler` endpoint.
  - `applySelectionDecision()` in [service.ts](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/src/lib/selection/service.ts) uses `SELECT ... FOR UPDATE` inside `prisma.$transaction`, which remains **100% concurrency-safe** over Neon's `-pooler` (session/transaction-safe within a single `BEGIN ... COMMIT` block when using `pg` Pool).

### 7. CloudFront & Route 53
- **CloudFront:** Free Tier covers 1 TB/month data transfer out and 10M HTTP/HTTPS requests/month (**\$0/month** for occasional usage).
- **Route 53:** Hosted Zone is **\$0.50/month** (if `openskillnepal.com` DNS is hosted in Route 53; **\$0** if DNS stays at your existing registrar using CNAME/ALIAS records to CloudFront).

---

## 3. Compatibility & Code Considerations

1. **In-Memory Rate Limiter ([memory.ts](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/src/lib/rate-limit/memory.ts)):**
   - On AWS Lambda, rate-limit buckets exist per warm execution environment rather than globally.
   - **Mitigation:** For occasional traffic, per-instance rate limiting + CloudFront/AWS WAF basic rate-limiting (optional) provides protection without adding Redis costs.
2. **Next.js `cookies()` & `HOST` Header behind CloudFront:**
   - CloudFront must forward `Host` (or configure `Origin` allowlist) and `Cookie` headers to the Lambda Function URL so `osn_locale` and `osn_admin_session` cookies and `verifyMutationOrigin()` work cleanly.
   - Because `NEXT_PUBLIC_APP_URL=https://openskillnepal.com` is already checked in `verifyMutationOrigin()`, setting `NEXT_PUBLIC_APP_URL` to `https://openskillnepal.com` ensures CSRF origin checks pass cleanly behind CloudFront.
3. **Database Pool Size:**
   - Set `max: 1` (or `2`) on `pg.Pool` in [prisma.ts](file:///c:/Users/user/OneDrive/Desktop/OSN%20Future%20Ready%20Program%20Form/src/lib/db/prisma.ts) so Lambda concurrency never exhausts Postgres connections.

---

## 4. Security & Backup Requirements

- **Secrets:** Store `DATABASE_URL`, `AUTH_SESSION_SECRET`, and `COGNITO_CLIENT_SECRET` in **AWS Secrets Manager** (`osn/prod/app`, ~\$0.40/month) or encrypted Lambda env vars (via KMS).
- **TLS & Headers:** CloudFront enforces HTTPS (`Redirect HTTP to HTTPS`) with ACM certificate for `openskillnepal.com`; Next.js continues serving CSP, `X-Frame-Options: DENY`, and `nosniff`.
- **Database Backups:**
  - If using **Neon Lakebase Postgres**: Point-in-time history restore + pre-campaign manual branch/snapshot (`neon branches create`).
  - If using **AWS RDS / Aurora**: Automated daily snapshots + PITR.

---

## 5. Estimated Monthly Cost (Occasional Usage Profile)

Assuming ~10,000 page/API requests per month during active registration/selection campaigns and near-zero traffic off-season:

| Service | Usage Assumption | Est. Monthly Cost (USD) |
|---|---|---|
| **AWS Lambda** | 10,000 reqs @ 1024 MB, ~400 ms avg | **\$0.00** (within 1M free reqs / 400k GB-sec) |
| **Amazon CloudFront** | 10,000 reqs, <5 GB transfer | **\$0.00** (within 1 TB / 10M reqs Free Tier) |
| **Amazon ECR** | <1 GB container image | **\$0.05 – \$0.10** |
| **Amazon Cognito** | <20 admin users | **\$0.00** (within Free Tier) |
| **Amazon SES** | <1,000 emails/month | **\$0.00 – \$0.10** |
| **AWS Secrets Manager** | 1 secret (`osn/prod/app`) | **\$0.40** |
| **CloudWatch Logs** | <1 GB logs/month | **\$0.00** (within 5 GB Free Tier) |
| **Database: Neon Postgres** | Free/Launch scale-to-zero | **\$0.00** (existing Neon project) |
| **Route 53 (Optional)** | 1 Hosted Zone (if moved to AWS DNS) | **\$0.50** |
| **Total Estimated Cost** | **Occasional Usage (Lambda + CloudFront + Neon)** | **~\$0.50 – \$1.00 / month** *(vs ~\$43–\$53/mo for ECS + ALB + RDS)* |

---

## 6. Next Steps (Awaiting Your Explicit Approval)

1. Confirm whether you want to proceed with **Lambda Web Adapter + CloudFront + Neon Postgres** (~\$0.50–\$1/month) instead of **ECS + ALB + RDS** (~\$43–\$53/month).
2. Confirm whether `openskillnepal.com` DNS will remain at your current registrar (CNAME to CloudFront) or use Route 53.
3. Once approved, I will update `Dockerfile` with Lambda Web Adapter + `max: 1` pool tuning, verify with `npm test`, and walk you through provisioning step by step.
