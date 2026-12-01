# OSN Future Ready Programme 2026 — Production Architecture, CloudFront & AWS SES Email Guide

**Organization:** Open Skill Nepal Pvt. Ltd.  
**Primary Domain:** `openskillnepal.com` (Registrar: Web Host Nepal; Authoritative DNS: Cloudflare `aitana.ns.cloudflare.com`, `kellen.ns.cloudflare.com`)  
**AWS Project / Account:** `948588893494` (`FREE` Plan, `$100.00 USD` credits until `2027-05-26`)  
**Primary AWS Region:** `ap-southeast-2` (Sydney) | **CloudFront ACM Region:** `us-east-1`

---

## 1. AWS Infrastructure Inventory

| Component | Name / Identifier | Region | Purpose |
| :--- | :--- | :--- | :--- |
| **ECR Repository** | `948588893494.dkr.ecr.ap-southeast-2.amazonaws.com/osn-future-ready-portal` | `ap-southeast-2` | Immutable Next.js container images (`v0.8.1-f1affa4` deployed) |
| **CodeBuild Project** | `osn-portal-build` | `ap-southeast-2` | Builds Linux x86_64 Docker images from GitHub `main` |
| **Application Lambda** | `osn-future-ready-portal` (`Image`, 1024 MB, 30s) | `ap-southeast-2` | Next.js 16 standalone + Lambda Web Adapter |
| **Lambda Function URL** | `https://szs4ipk4si3rgwrx54hij6lopm0ybwbg.lambda-url.ap-southeast-2.on.aws/` | `ap-southeast-2` | HTTPS origin for CloudFront |
| **IAM Role (Portal)** | `osn-lambda-exec-role` | Global | Logs, `osn/prod/app` secret, SES send (`ap-southeast-2`), S3 `attachments/*` read |
| **Secrets Manager** | `arn:aws:secretsmanager:ap-southeast-2:948588893494:secret:osn/prod/app-HvbqML` | `ap-southeast-2` | Stores `DATABASE_URL` and `AUTH_SESSION_SECRET` |
| **ACM Certificate** | `arn:aws:acm:us-east-1:948588893494:certificate/fdf51657-fc13-4da2-b9d4-ca5e8f36023a` (`ISSUED`) | `us-east-1` | TLS for `openskillnepal.com` & `www.openskillnepal.com` |
| **CloudFront Function** | `osn-www-canonical-redirect` (`cloudfront-js-2.0`) | Global | 301 canonical redirect `www.openskillnepal.com` → `openskillnepal.com` |
| **CloudFront Distribution** | `E364ZUO8CH57Z2` (`d1tvw4cnz6zofl.cloudfront.net`, `Deployed`) | Global | Public HTTPS edge (`CachingDisabled` + `AllViewerExceptHostHeader`, `/_next/static/*` `CachingOptimized`) |
| **SES Domain Identity** | `openskillnepal.com` (Easy DKIM 2048-bit RSA) | `ap-southeast-2` | Outbound & inbound domain identity |
| **SES Custom MAIL FROM** | `mail.openskillnepal.com` | `ap-southeast-2` | SPF alignment for outbound email |
| **SES Configuration Set** | `osn-prod-email` | `ap-southeast-2` | Publishes `SEND`, `DELIVERY`, `BOUNCE`, `COMPLAINT`, `REJECT` |
| **SES Receipt Rule Set** | `osn-inbound-ruleset` (Active, rule `osn-inbound-primary`) | `ap-southeast-2` | Receives `info@`, `support@`, `admin@`, `noreply@openskillnepal.com` |
| **S3 Inbound Bucket** | `osn-ses-inbound-948588893494-ap-southeast-2` | `ap-southeast-2` | Private encrypted storage (`raw/` & `attachments/`) |
| **SNS Topics** | `osn-ses-outbound-events`, `osn-ses-inbound-events` | `ap-southeast-2` | Event fan-out to `osn-email-processor` |
| **Email Processor Lambda** | `osn-email-processor` (`nodejs22.x`, 256 MB, 30s) | `ap-southeast-2` | Parses inbound MIME, sanitizes HTML, stores attachments & events in Neon |
| **IAM Role (Processor)** | `osn-email-processor-role` | Global | Logs, `osn/prod/app` secret, S3 `raw/*` read, S3 `attachments/*` write |
| **Database** | Neon PostgreSQL (`ep-crimson-hall-bi8s9n74`) | `ap-southeast-1` | Application data + email threads/messages/events |

---

## 2. Production Architecture

1. **Public Web Traffic:** `https://openskillnepal.com` (and 301-redirected `https://www.openskillnepal.com`) → **Cloudflare DNS (Grey Cloud / DNS-only)** → **Amazon CloudFront (`E364ZUO8CH57Z2`)** → **Lambda Function URL (`osn-future-ready-portal`, `ap-southeast-2`)** → **Neon PostgreSQL**.
2. **Future Platform Migration Readiness:** Replacing the temporary Form App with the OSN Learning Platform requires only updating the Origin/Behavior on CloudFront distribution `E364ZUO8CH57Z2` while keeping `openskillnepal.com` DNS, ACM TLS, Neon DB, and registration records independent.
3. **Outbound Email Flow:** Application (`AwsSesEmailAdapter` with `osn-prod-email` config set + retry + idempotency) → **Amazon SES (`ap-southeast-2`)** → **SNS (`osn-ses-outbound-events`)** → **`osn-email-processor` Lambda** → **Neon `EmailEvent` / `EmailMessage` / `Notification`**.
4. **Inbound Email Flow:** Internet → `MX 10 inbound-smtp.ap-southeast-2.amazonaws.com` → **SES Receipt Rule (`osn-inbound-ruleset`)** → **Private S3 (`raw/`)** + **SNS (`osn-ses-inbound-events`)** → **`osn-email-processor` Lambda** → **Safe Attachment S3 (`attachments/`) + Neon `EmailThread` / `EmailMessage` / `EmailAttachment`**.

---

## 3. DNS Configuration Register (Cloudflare — DNS Only / Grey Cloud)

| Purpose | Type | Name | Target / Value | Status |
| :--- | :--- | :--- | :--- | :--- |
| **ACM SSL (Apex)** | `CNAME` | `_01f6544cb70f506f2b2e31a117292901` | `_a210d690348c53cf876fd16e61730b3e.wzccmgtwzk.acm-validations.aws` | **Live & Validated** |
| **ACM SSL (`www`)** | `CNAME` | `_47b935042849d6a403480d7af1dcaba9.www` | `_e3e0ef8b8cd4cd7a16553fdd8c2a6f43.wzccmgtwzk.acm-validations.aws` | **Live & Validated** |
| **Web Apex** *(CNAME flattening)* | `CNAME` | `@` | `d1tvw4cnz6zofl.cloudfront.net` | **Pending Cutover** |
| **Web `www`** | `CNAME` | `www` | `d1tvw4cnz6zofl.cloudfront.net` | **Pending Cutover** |
| **SES DKIM 1** | `CNAME` | `sph3h7x3ddio57dgj2bj4r4yzussk72h._domainkey` | `sph3h7x3ddio57dgj2bj4r4yzussk72h.dkim.amazonses.com` | **Ready to Add** |
| **SES DKIM 2** | `CNAME` | `skm5vg6dkdszbpetiwxjhezhkzcznken._domainkey` | `skm5vg6dkdszbpetiwxjhezhkzcznken.dkim.amazonses.com` | **Ready to Add** |
| **SES DKIM 3** | `CNAME` | `e2aowj55zn6mn45uxmflytfe5pwlvdbh._domainkey` | `e2aowj55zn6mn45uxmflytfe5pwlvdbh.dkim.amazonses.com` | **Ready to Add** |
| **SES MAIL FROM MX** | `MX` | `mail` | `10 feedback-smtp.ap-southeast-2.amazonses.com` | **Ready to Add** |
| **SES MAIL FROM SPF** | `TXT` | `mail` | `"v=spf1 include:amazonses.com ~all"` | **Ready to Add** |
| **Root SPF** | `TXT` | `@` | `"v=spf1 include:amazonses.com ~all"` | **Ready to Add** |
| **DMARC** | `TXT` | `_dmarc` | `"v=DMARC1; p=none; rua=mailto:dmarc@openskillnepal.com; adkim=r; aspf=r"` | **Ready to Add** |
| **Inbound Email MX** | `MX` | `@` | `10 inbound-smtp.ap-southeast-2.amazonaws.com` | **Requires Explicit MX Approval** |

---

## 4. SES Configuration Guide

- **Sandbox Status:** Currently `ProductionAccessEnabled: false` (`200` emails/24h, `1` email/sec). After adding the DKIM/SPF/DMARC records above, submit the **SES Production Access Request** in `ap-southeast-2` (Transactional + Support replies, bounce/complaint handling enabled via `osn-prod-email` suppression list).
- **Switch Portal to Live SES:** Once domain identity is `VERIFIED` and production access is approved, update Lambda `osn-future-ready-portal` env var `EMAIL_ADAPTER=ses`, `SES_CONFIGURATION_SET=osn-prod-email`, `SES_INBOUND_BUCKET=osn-ses-inbound-948588893494-ap-southeast-2`.

---

## 5. Email API Documentation (`/api/admin/inbox/*`)

All endpoints require an authenticated admin session (`requireAdmin`) and enforce CSRF `Origin`/`Referer` checks on mutations:

- `GET /api/admin/inbox`: Paginated thread list with `mailbox`, `search`, `status`, `archived`, `unread`, `fromDate`, `toDate`, plus role-filtered sendable `EmailAccount`s (`inbox:read`).
- `GET /api/admin/inbox/[id]`: Full conversation messages, recipients, attachments, and SES delivery events; marks thread read (`inbox:read`).
- `PATCH /api/admin/inbox/[id]`: Updates `isRead` / `isArchived` and writes `EmailAuditLog` (`inbox:read`).
- `POST /api/admin/inbox/[id]/reply`: Sends threaded reply (`In-Reply-To`, `References`) from an authorized OSN address via SES and records `EmailMessage` + `EmailAuditLog` (`inbox:send`).
- `GET /api/admin/inbox/attachments/[attachmentId]`: Blocks quarantined attachments (`403`), generates a **60-second** S3 presigned URL with `Content-Disposition: attachment`, and logs `EmailAuditLog` (`inbox:read`).

---

## 6. Database Schema & Migration Notes

- **Migration:** `prisma/migrations/20261201045042_add_email_inbox_and_tracking/migration.sql` (non-destructive, additive only; applied to Neon DB).
- **Models Added:** `EmailAccount`, `EmailThread`, `EmailMessage`, `EmailRecipient`, `EmailAttachment`, `EmailEvent`, `EmailTemplate`, `EmailAuditLog`.
- **Seeded Identities:** `info@openskillnepal.com`, `support@openskillnepal.com`, `admin@openskillnepal.com`, `noreply@openskillnepal.com` with role-based sending permissions (`SUPER_ADMIN`, `COORDINATOR`).

---

## 7. Security Configuration

- **S3 Security:** `BlockPublicAcls`, `IgnorePublicAcls`, `BlockPublicPolicy`, `RestrictPublicBuckets` all `true`; AES-256 server-side encryption; `ses.amazonaws.com` `PutObject` restricted by `aws:SourceAccount` and `aws:SourceArn`.
- **XSS & Attachment Safety:** Inbound HTML sanitized with `sanitize-html` and rendered inside `<iframe sandbox="" srcDoc={...} />`; executable/script extensions (`.exe`, `.js`, `.html`, `.svg`, etc.) and >10 MB files are quarantined and blocked from download.
- **Privacy & Audit:** Email bodies and attachment bytes are never logged; secrets remain in AWS Secrets Manager (`osn/prod/app`).

---

## 8. Deployment & Rollback Guide

- **Portal Code Deploy:** Push verified commits to GitHub `main` → run CodeBuild `osn-portal-build` → update `osn-future-ready-portal` Lambda to the new immutable ECR digest.
- **Rollback:**
  - **DNS:** Revert `@` and `www` `CNAME` records in Cloudflare (`TTL Auto` / `300s`).
  - **Lambda:** `aws lambda update-function-code --function-name osn-future-ready-portal --image-uri <previous-immutable-digest>`.
  - **Inbound Mail:** Disable `osn-inbound-ruleset` or revert `@` `MX` record.

---

## 9. Production Testing Report (Observed Results)

- **CloudFront (`https://d1tvw4cnz6zofl.cloudfront.net`):** `/api/health` → `200 OK` (`database: "connected"`), `/` → `200 OK`, `/api/admin/overview` (unauthenticated) → `401`.
- **ACM (`us-east-1`):** `ISSUED` for `openskillnepal.com` and `www.openskillnepal.com`.
- **Code Quality & Automated Tests:** `npm run typecheck` (`0` errors), `npm run lint` (`0` errors, `0` warnings), `npm test` (`4` test files, `18` tests passed).

---

## 10. Monthly Infrastructure Cost Estimate (Occasional-Use Workload)

| Service | Usage Assumption (Occasional Use) | Estimated Monthly Cost |
| :--- | :--- | :--- |
| **AWS Secrets Manager** | 1 secret (`osn/prod/app`) | **~\$0.40** |
| **Amazon CloudFront** | < 50 GB transfer, < 100k requests/mo (Free Tier: 1 TB & 10M reqs/mo) | **\$0.00** *(within Free Tier; ~\$0.085–\$0.12/GB beyond)* |
| **AWS Lambda** | `osn-future-ready-portal` + `osn-email-processor` (< 100k reqs/mo) | **\$0.00** *(within Free Tier)* |
| **Amazon S3 + SNS** | < 1 GB inbound `.eml` + attachments, < 10k SNS notifications | **\$0.00 – \$0.05** |
| **Amazon SES** | < 3,000 outbound/mo (\$0.10/1,000), < 1,000 inbound/mo (\$0.10/1,000) | **\$0.00 – \$0.50** |
| **Amazon ECR + CloudWatch Logs** | < 500 MB image storage, 14-day log retention | **\$0.00 – \$0.25** |
| **Total Estimated Monthly Cost** | | **~\$0.40 – \$1.20 / month** *(covered by \$100 Free Plan credits)* |
