# OSN Future Ready Programme 2026 — Implementation Status & Test Evidence

**Last Updated:** 2026-12-01  
**Production URL:** https://openskillnepal.com  
**AWS Account / Region:** `948588893494` / `ap-southeast-2` (Sydney), ACM in `us-east-1`

---

## 1. Production Hosting & DNS Status (LIVE)
- **Authoritative DNS:** Cloudflare (`aitana.ns.cloudflare.com`, `kellen.ns.cloudflare.com`) — all AWS records configured as `DNS only` (Grey Cloud).
- **ACM Certificate (`us-east-1`):** `arn:aws:acm:us-east-1:948588893494:certificate/fdf51657-fc13-4da2-b9d4-ca5e8f36023a` — `ISSUED` (`openskillnepal.com`, `www.openskillnepal.com`).
- **CloudFront Distribution:** `E364ZUO8CH57Z2` (`d1tvw4cnz6zofl.cloudfront.net`) — `Deployed`.
- **Canonical Redirect:** CloudFront Function `osn-www-canonical-redirect` returns `301 Moved Permanently` from `www.openskillnepal.com` → `https://openskillnepal.com`.
- **Application Lambda:** `osn-future-ready-portal` (`v0.8.4-6a73a3f`, `sha256:6d374a32ffaa78d56163fdb1b2291aa8373e02cf955ffc8b11c0acc536477b5a`).
- **Cognito Admin Auth:** User Pool `ap-southeast-2_LkJosRLbI`, `openskillnepal@gmail.com` active `SUPER_ADMIN`.

## 2. AWS SES Outbound & Inbound Email Status (`ap-southeast-2`)
- **Domain Identity (`openskillnepal.com`):** **`VERIFIED`** (`VerifiedForSendingStatus: true`, `VerificationStatus: SUCCESS`, `DkimStatus: SUCCESS`, `MailFromDomainStatus: SUCCESS` for `mail.openskillnepal.com`).
- **Remaining External Dependency — SES Production Access (`CaseId: 179610572000192`):**
  - **Current Status:** Sandbox (`ProductionAccessEnabled: false`, `Max24HourSend: 200.0`, `MaxSendRate: 1.0`).
  - **Case `179610572000192`:** Auto-denied earlier when `openskillnepal.com` was still `PENDING` verification; awaiting appeal/approval in AWS Support Center now that `openskillnepal.com` is `VERIFIED`.
  - **Portal `EMAIL_ADAPTER`:** Intentionally kept on **`dev`** so applicant registrations never fail or hit sandbox rejections while awaiting AWS approval.
- **Inbound Pipeline (`SES → S3 → SNS → Lambda → PostgreSQL`):**
  - Root `MX`: `10 inbound-smtp.ap-southeast-2.amazonaws.com` (live on `8.8.8.8`).
  - Active Receipt Rule Set: `osn-inbound-ruleset` / `osn-inbound-primary` (`info@`, `support@`, `admin@`, `noreply@`, `dmarc@openskillnepal.com`).
  - Private S3 Bucket: `osn-ses-inbound-948588893494-ap-southeast-2` (Block Public Access enabled, AES-256).
  - Email Processor Lambda: `osn-email-processor` (`nodejs22.x`), subscribed to `osn-ses-outbound-events` and `osn-ses-inbound-events`, with auto-forwarding to verified `openskillnepal@gmail.com`.

## 3. Resilience Guarantees (Sandbox & Failure Safety)
- **Registration Persistence:** `POST /api/applications` commits `Applicant`, `Application`, and `ApplicationStatusHistory` inside a PostgreSQL transaction *before* dispatching notifications via `Promise.allSettled(...)`.
- **Non-Blocking Failure Handling:** `AwsSesEmailAdapter.send()` catches SES errors (after bounded retries on transient throttling/network errors) and returns `{ status: "FAILED", errorMessage }`; `sendNotification()` persists `Notification.status = "FAILED"` and `errorMessage` without throwing, allowing safe manual/scheduled retry.

## 4. Production Email Deployment Configuration (Ready for Post-Approval)
Once AWS approves `CaseId: 179610572000192`, update `osn-future-ready-portal` environment variables (preserving `DATABASE_URL`, `AUTH_SESSION_SECRET`, and `COGNITO_*`):
- `EMAIL_ADAPTER=ses`
- `SES_FROM_EMAIL=noreply@openskillnepal.com`
- `SES_CONFIGURATION_SET=osn-prod-email`
- `SES_INBOUND_BUCKET=osn-ses-inbound-948588893494-ap-southeast-2`

## 5. Post-Approval Verification Checklist
1. Confirm `aws sesv2 get-account --region ap-southeast-2 --profile OSN-form` reports `ProductionAccessEnabled: true` and updated `SendQuota`.
2. Switch `EMAIL_ADAPTER=ses` on `osn-future-ready-portal` (preserving all existing env vars and Secrets Manager values) and wait for `function-updated`.
3. Send a test email via SES (`ap-southeast-2`) to an external, unverified recipient address.
4. Confirm `SEND` and `DELIVERY` events appear in Neon `EmailEvent` via `osn-ses-outbound-events` → `osn-email-processor`.
5. Submit a test registration on `/apply` and verify both the applicant `APPLICATION_SUBMITTED` confirmation and `ADMIN_NEW_APPLICATION_ALERT` are recorded as `SENT` in `Notification` and delivered.

## 6. Observed Test Evidence
- **Live Production HTTPS (`2026-12-01`):** `https://openskillnepal.com/api/health` (`200`), `/` (`200`), `/apply` (`200`), `/admin` (`200`), `/admin/inbox` (`200`), `www` → apex (`301`).
- **Live SES Test (`info@openskillnepal.com` → `openskillnepal@gmail.com`):** Delivered (`MessageId: 010801a2304e3efc-ae8202f9-0a1a-4035-9fb7-705b38e5cdf6-000000`) with `SEND` + `DELIVERY` events in Neon DB.
- **Automated Test Suite (`npm test`):** `4` test files passed, `19` tests passed.
