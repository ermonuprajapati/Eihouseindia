# Credential Platform Apps Script API Contract

All requests are routed from `Code.gs`'s single global `doPost(e)` into `credHandleDoPost_(e)` whenever `payload.action` is in `CRED_PLATFORM_ACTIONS`:
- `verify`
- `getEligible`
- `listCredentials`
- `reserveCredential`
- `renderPdf`
- `checkCredentialStatus`
- `markDeliveryStatus`
- `revokeCredential`

Any request whose body is not JSON or whose `action` is not in `CRED_PLATFORM_ACTIONS` falls through untouched to `legacyCertificateVerifyDoPost_(e)` (the renamed original `Code.gs` `doPost(e)`). Every action in `CRED_PLATFORM_ACTIONS` requires `token` matching Script Property `EIH_CERT_VERIFY_SECRET` (validated via constant-time comparison).

---

## 1. `verify`

Request:
```json
{
  "token": "<EIH_CERT_VERIFY_SECRET>",
  "action": "verify",
  "credentialTokenHash": "<64-char sha256 hex>",
  "certificateId": "EIH-CRED-2026-AB12CD"
}
```
Behavior:
- Raw participant tokens are NEVER sent to GAS.
- `certificateId` alone (without valid 64-char `credentialTokenHash`) fails as `INVALID`.
- `REVOKED` responses never expose `revocationReason`.
- `INVALID` responses scrub all metadata fields to `null`.

---

## 2. `getEligible` (WEBINAR Legacy Schema)

### Fail-Closed Guard
- Checks Script Property `EIH_LEGACY_ELIGIBILITY_VERIFIED`. Unless `'true'`, returns `{ success: false, code: "ELIGIBILITY_SCHEMA_NOT_VERIFIED", eligible: [] }`.

### Verified Legacy Field Mapping
Reads strictly from exact legacy tab columns (never invented aliases):
- **`Settings` (columns A:B):**
  - `Webinar Name` -> `credentialTitle`
  - `Webinar Date` -> validated by `credIsWebinarFinished_()` (supports ISO `YYYY-MM-DD`, `DD Month YYYY` such as `20 December 2026`, or Sheet Date cells; legacy `isWebinarFinished_()` semantics)
  - `Duration` -> total scheduled duration in minutes; `credParseStrictPositiveNumber_` accepts positive numeric values or decimals with optional minute unit suffix (`60`, `"60"`, `"60 Minutes"`, `"60 minute"`, `"60 mins"`, `"60 min"`, `"60.5 mins"`), and fails closed on `<= 0`, malformed numbers, arbitrary text, or unsupported units such as `"hours"`.
  - `Attendance Minimum Percentage` -> defaults to `75` only when empty/unset
  - `Certificate System Status` -> must be `ENABLED`
  - `Time Zone` -> defaults to `Asia/Kolkata` only when unset
- **`Registrations` (12-column sheet; 4 required fields mapped by header name):** `Registration ID`, `Registration Timestamp`, `Email Address`, `Full Name`, `WhatsApp Number`, `City & State with Country`, `Academic / Professional Status`, `Educational Stream / Discipline`, `PCB Design Experience`, `Registration Status`, `Confirmation Email Status`, `Community Invitation Status`
- **`Attendance` (10-column sheet):** `Registration ID`, `Email Address`, `Full Name`, `Attendance Status`, `Join Time`, `Leave Time`, `Duration (Minutes)`, `Certificate Eligibility`, `Verified By`, `Remarks` (`Duration (Minutes)` uses `credParseAttendedMinutes_`, accepting `>= 0` numbers/decimals with optional `min`/`mins`/`minute`/`minutes` suffix and rejecting invalid/negative/unsupported-unit values).
- **`Certificates`:** 11 columns unchanged (`Registration ID` + `Certificate ID` / `Certificate Status` checked to exclude already-issued rows)

### Webinar Finished Semantics (`credIsWebinarFinished_()`)
- Returns `true` **only** when `Settings['Webinar Date']` is a valid date AND the **complete webinar calendar date has passed** in `Settings['Time Zone']` (`todayInTz > webinarDateInTz`). Same-day or future dates return `false`.

### Candidate Eligibility Conditions (All Required)
1. `Certificate System Status === "ENABLED"`
2. `Webinar Date` valid and complete date has passed (`credIsWebinarFinished_() === true`)
3. `Registration Status === "REGISTERED"`
4. **Exactly 1** `Attendance` row exists for the `Registration ID` (`0` or `>1` fails closed)
5. `Attendance Status === "PRESENT"`
6. `Certificate Eligibility === "VERIFIED ATTENDANCE"`
7. `Verified By` is non-empty
8. `Duration (Minutes)` is valid (finite `>= 0` and `<= Settings['Duration']`) and `Settings['Duration']` is valid `> 0`
9. Attendance % = `(Duration (Minutes) / Settings['Duration']) * 100`
10. Attendance % `+ 1e-9 >= Settings['Attendance Minimum Percentage']` (`75` when unset; matches `Code.gs` float tolerance)
11. `Full Name` and valid `Email Address` are present, and `credIsTestWebinarCandidate_` does not match explicit `TEST` markers (after whitespace/case normalization: `TEST` ID prefix/segment, `[TEST]` or explicit `Test User`/`Test Learner` full name, explicit `test`/`+test` email local-part token, `[TEST]`/`TEST RECORD`/`DO NOT ISSUE` remarks, or `Verified By === "TEST"` — incidental substrings like `"Contest"` or `"latest"` are never rejected, and domain-only guesses are not used).
12. `Registration ID` (normalized via `credNormalizeRegistrationId_`: whitespace-trimmed/collapsed and uppercased across `Registrations`, `Attendance`, and `Certificates`, while preserving original trimmed display ID in output) is not already issued in `Certificates` (or `SENT`/`REVOKED` in `CredentialRegistry`).

Non-webinar categories (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`) remain completely independent of `getEligible` and webinar attendance rules.

---

## 3. `listCredentials`

Returns safe status columns only (`certificateId`, `category`, `credentialTitle`, `participantName`, `issueDate`, `status`, `deliveryState`, `issuerName`, `createdAt`, `updatedAt`, `revokedAt`). Never returns `tokenHash`, `sourceKeyHash`, or raw tokens.

---

## 4. `reserveCredential`

Atomic idempotent reservation under `LockService.getScriptLock()`. Supports optional `expectedCertificateId` for recovery retries: if supplied and `sourceKeyHash` does not resolve to that exact `certificateId`, fails closed with `code: "SOURCE_MISMATCH"`.

Outcomes:
- `CREATED` — New row reserved in `CredentialRegistry`.
- `ROTATED_FOR_RETRY` — Existing non-SENT row (or `forceRotate: true`) rotated `tokenHash` while retaining `certificateId` and `sourceKeyHash`.
- `ALREADY_SENT` — Existing row already has `deliveryState = SENT` and `forceRotate = false`.
- `COLLISION_RETRY` — Candidate `certificateId` exists in `CredentialRegistry` or legacy `Certificates`; Node.js regenerates ID and retries.
- `ABORTED_REVOKED` — Existing credential is `REVOKED` (never flipped back to `VALID`).

---

## 5. `renderPdf`

- **Category & Template Routing (`credResolveRenderTemplate_`):**
  - `templateKey` is normalized (`.trim().toUpperCase()`) and validated against `/^[A-Z0-9_-]{2,48}$/` (rejects malformed keys with `code: "INVALID_TEMPLATE_KEY"`).
  - **`WEBINAR`:** Uses approved Webinar template copy (`1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM` / `EIH_APPROVED_TEMPLATE_ID`) when `templateKey` is `"WEBINAR"` or omitted, or `EIH_TEMPLATE_ID_<KEY>` for custom webinar keys.
  - **Non-`WEBINAR` (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`):** Requires a separately configured category-neutral or category-specific Slides copy via `EIH_TEMPLATE_ID_<KEY>` or `EIH_NEUTRAL_TEMPLATE_ID` (without static `"WEBINAR"` / `"WEBINAR DATE"` / `"VERIFIED ATTENDANCE"` artwork). Never silently falls back to the Webinar template (`TEMPLATE_NOT_CONFIGURED` if missing; `UNAUTHORIZED_TEMPLATE_ID` if `templateKey === "WEBINAR"`, invalid Drive ID, original master `1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw`, or Webinar template ID is supplied).
- Populates or explicitly clears all 6 approved text object IDs (`p1_i51`, `p1_i53`, `p1_i54`, `p1_i26`, `p1_i44`, `p1_i22`). Passing `""` deletes existing text without inserting text.
- Validates required slide 1 dynamic shapes via `credValidateTemplateSlide_()`:
  - Core required dynamic shapes (`p1_i51`, `p1_i53`, `p1_i44`, `p1_i22`; plus `p1_i54` and `p1_i26` for `WEBINAR`) must exist as text shapes on slide 1 — fails closed with `code: "TEMPLATE_FIELDS_MISSING"` otherwise.
  - Non-`WEBINAR` renders fail closed with `code: "TEMPLATE_WEBINAR_ARTWORK_DETECTED"` if any non-dynamic shape still contains static `"WEBINAR"` or `"VERIFIED ATTENDANCE"` artwork labels.
- Resolves QR placeholder strictly by verified `objectId` (`EIH_NEUTRAL_QR_OBJECT_ID` for non-webinar / `EIH_QR_OBJECT_ID` / verified detection) and fails closed with `code: "QR_PLACEHOLDER_NOT_FOUND"` rather than guessing coordinates.
- Always deletes temporary Slides copy in `finally`.

---

## 6. `checkCredentialStatus`

Acquires `LockService.getScriptLock()` right before email dispatch. If `status === "REVOKED"`, updates `deliveryState` to `"ABORTED_REVOKED"`, appends a PII-free audit entry, and returns `{ success: true, certificateId, status: "REVOKED", deliveryState: "ABORTED_REVOKED" }` so Node.js aborts email dispatch.

---

## 7. `markDeliveryStatus`

Updates `deliveryState` (`RESERVED`, `PDF_FAILED`, `EMAIL_FAILED`, `SENT`, `ABORTED_REVOKED`) without touching `tokenHash`. Refuses to mark a `REVOKED` credential as `SENT`.

---

## 8. `revokeCredential`

Marks `status = REVOKED`, records `revokedAt` and internal `revocationReason`, and appends a PII-free `REVOKE` entry to `IssuanceAuditLog`.
