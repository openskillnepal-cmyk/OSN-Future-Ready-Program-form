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
- **Application Lambda:** `osn-future-ready-portal` (`v0.8.3-26887ca`, `sha256:da965262ae175839631e1c530cf4912c95e1339c90cb56d12c8a504a096d22b3`).

## 2. AWS SES Outbound & Inbound Email Status (`ap-southeast-2`)
- **Domain Identity (`openskillnepal.com`):**
  - Custom MAIL FROM (`mail.openskillnepal.com`): **`SUCCESS`**
  - Easy DKIM (2048-bit RSA, 3 `CNAME` records live on `8.8.8.8`): **`PENDING`** (awaiting AWS SES background DNS re-check; last check `11:00:44` preceded `11:38` DNS record creation)
  - Verification Status: **`PENDING`**
- **Sending Sandbox Status:** **`ProductionAccessEnabled: false`** (`200` emails/24h, `1`/sec). Production access request `CaseId: 179610572000192` was **`DENIED`** because domain verification was still `PENDING`.
- **Portal `EMAIL_ADAPTER`:** Intentionally kept on **`dev`** until `openskillnepal.com` reaches `VERIFIED` / `SUCCESS` and SES production access is approved.
- **Inbound Pipeline (`SES → S3 → SNS → Lambda → PostgreSQL`):**
  - Root `MX`: `10 inbound-smtp.ap-southeast-2.amazonaws.com` (live on `8.8.8.8`).
  - Active Receipt Rule Set: `osn-inbound-ruleset` / `osn-inbound-primary` (`ScanEnabled: true`, matching `info@`, `support@`, `admin@`, `noreply@`, `dmarc@openskillnepal.com`).
  - Private S3 Bucket: `osn-ses-inbound-948588893494-ap-southeast-2` (all 4 Public Access Block flags `true`, AES-256 encryption, `ses.amazonaws.com` `PutObject` scoped to `raw/*` + `aws:SourceAccount`).
  - SNS Topics: `osn-ses-outbound-events` and `osn-ses-inbound-events` subscribed to `osn-email-processor` (`nodejs22.x`).
  - Seeded `EmailAccount`s: `info@`, `support@`, `admin@`, `noreply@`, `dmarc@openskillnepal.com`.

## 3. Observed Test Evidence
- **Live Production HTTPS (`2026-12-01`):**
  - `https://openskillnepal.com/api/health` → `200` (`{"status":"ok","service":"osn-future-ready-portal","environment":"production","database":"connected"}`)
  - `https://openskillnepal.com/` → `200`, `/apply` → `200`, `/admin/inbox` → `200`
  - `https://www.openskillnepal.com/apply?test=1` → `301` `Location: https://openskillnepal.com/apply?test=1`
  - `http://openskillnepal.com/` → `301` `Location: https://openskillnepal.com/`
- **Inbound Pipeline E2E (`osn-email-processor` + S3 + Neon DB):**
  - Invoked `osn-email-processor` with synthetic MIME email (`notes.txt` + `unsafe.exe` + `<script>` XSS) in `s3://osn-ses-inbound-948588893494-ap-southeast-2/raw/e2e-verify-msg-001`.
  - Result: `{"status":"ok","processed":1}`; `sanitizedHtml` stripped `<script>`; `notes.txt` stored in `attachments/` (`isAllowed: true`); `unsafe.exe` quarantined (`isAllowed: false`, `"Blocked extension: .exe"`); `EmailEvent` (`RECEIVED`) persisted; synthetic data cleaned up afterwards.
- **Automated Test Suite (`npm test`):**
  - **`4` test files passed, `19` tests passed** (`full-workflow.test.ts` including Admin Email Inbox RBAC/threading/attachment quarantine/audit E2E, `db-selection-and-audit.test.ts`, `validation-and-security.test.ts`, `email-and-templates.test.ts`).

## 4. Remaining Action Once SES `DkimStatus` Flips to `SUCCESS`
1. Re-submit SES Production Access (`aws sesv2 put-account-details`) once `openskillnepal.com` is `VERIFIED`.
2. Switch `EMAIL_ADAPTER=ses` on `osn-future-ready-portal` and run a live outbound + inbound email test with an external recipient.
