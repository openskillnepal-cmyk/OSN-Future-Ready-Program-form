# API Documentation

## Public Endpoints

### `GET /api/health`
Health check endpoint for AWS App Runner and operational monitoring.
- **200 OK:** `{ "status": "ok", "service": "osn-future-ready-portal", "environment": "...", "database": "connected" | "unconfigured", "timestamp": "..." }`
- **503 Service Unavailable:** `{ "status": "degraded", "database": "error", ... }`

### `POST /api/applications`
Submits a new participant application for the active programme.
- **Rate Limit:** 10 requests / 10 minutes per IP (`429 RATE_LIMITED`).
- **Validation:** Zod `applicationSubmissionSchema`. Applicants `< 18` years require `guardianName`, `guardianPhone`, and `guardianConsentGiven: true`.
- **201 Created:** `{ "referenceNumber": "OSN-2026-XXXXXX", "status": "SUBMITTED", "submittedAt": "..." }`
- **409 Conflict:** `{ "error": "DUPLICATE_APPLICATION", "message": "..." }`

### `POST /api/applications/status`
Verifies application status using Reference Number + Registered Mobile Number.
- **Rate Limit:** 15 requests / 10 minutes per IP (`429 RATE_LIMITED`).
- **Request:** `{ "referenceNumber": "OSN-2026-XXXXXX", "mobileNumber": "98XXXXXXXX" }`
- **200 OK:** Returns only sanitized applicant-owned fields (`referenceNumber`, `applicantName`, `programme`, `ward`, `currentStatus`, `submittedAt`, `updatedAt`, `timeline`).
- **404 Not Found:** `{ "error": "NOT_FOUND", ... }` (no enumeration details exposed).
