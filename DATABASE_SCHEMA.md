# Database Schema Documentation

**DBMS:** PostgreSQL 16  
**ORM:** Prisma `7.10.1`  
**Schema File:** `prisma/schema.prisma`

---

## Core Design Principles

1. **Normalized 14-Entity Model:** Separates `Applicant` identity from `Application` submissions so personal data is never duplicated.
2. **Data Minimization:** Gender is omitted; minor guardian contact & consent (`age < 18`) are stored on `Applicant` with consent timestamp.
3. **Duplicate Prevention:** Normalized `mobileNumber` is unique on `Applicant`, and `(programmeId, applicantId)` is unique on `Application`.
4. **50-Seat Concurrency Enforcement:** Physical selection (`SELECTED_PHYSICAL`) is guarded by a PostgreSQL row-level lock (`SELECT ... FOR UPDATE` on `Programme`) inside a transaction before inserting `SelectionDecision`.
5. **No Automatic Online Assignment:** Remaining eligible applicants are only assigned `SELECTED_ONLINE` through explicit administrator approval.

## Entities

1. `Programme` — Programme identity, municipality, `physicalCapacity` (default `50`).
2. `ProgrammeSettings` — Registration window, bilingual `contentEnJson`/`contentNeJson`, `evaluationCriteriaJson`, contact details.
3. `Ward` — Wards 1–9 per programme (`nameEn`, `nameNe`).
4. `Applicant` — Normalized applicant identity and minor guardian consent.
5. `Application` — Programme submission, reference number (`OSN-2026-XXXXXX`), status, internal notes.
6. `ApplicationStatusHistory` — Immutable status transition timeline.
7. `TrainingCohort` — Physical (capacity `50`) and Online cohorts with bilingual announcements.
8. `CohortEnrollment` — Links approved applications to cohorts.
9. `Evaluation` — Reviewer scores against configurable criteria.
10. `SelectionDecision` — Final human-approved selection decision.
11. `AdminRole` — `SUPER_ADMIN`, `REVIEWER`, `COORDINATOR`.
12. `Administrator` — Cognito-linked admin accounts (no public signup).
13. `AuditLog` — Administrative action audit trail.
14. `Notification` — Transactional email delivery log.
