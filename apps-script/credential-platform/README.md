# EI House Universal Digital Credential Platform — Google Apps Script Backend

This directory contains the versioned, self-contained Google Apps Script backend for the **EI House Universal Digital Credential Platform**. It is intentionally kept separate from legacy `Code.gs` until reviewed, merged safely via the single-router adapter below, and verified by the project owner.

> **Important Integration Notice:** Do not overwrite `Code.gs` blindly, do not introduce a second global `doPost(e)` or global `doGet()`, and never auto-enable `Certificate System Status` or `EIH_LEGACY_ELIGIBILITY_VERIFIED`.

## Files in This Folder

- [`CredentialPlatform.gs`](./CredentialPlatform.gs) — Authenticated credential handlers (`credHandleDoPost_(e)`), `CRED_PLATFORM_ACTIONS`, `LockService` concurrency protection, `CredentialRegistry` & `IssuanceAuditLog` sidecar management, legacy-schema-aligned `credActionGetEligible_()`, and fail-closed Slides API PDF + unique QR generation. **Intentionally declares NO global `doPost` or `doGet`.**
- [`appsscript.json`](./appsscript.json) — Manifest matching `Asia/Kolkata`, V8 runtime, Advanced Slides API v1, `USER_DEPLOYING`, `ANYONE_ANONYMOUS`.
- [`API_CONTRACT.md`](./API_CONTRACT.md) — Exact JSON request/response contracts, legacy eligibility field mapping, and Webinar Finished semantics.
- [`SETUP_AND_VERIFICATION.md`](./SETUP_AND_VERIFICATION.md) — Safe integration order, owner-authorized initialization, template inspection, and verification checklist.

## Single `doPost(e)` Router Architecture (`Code.gs` Retains Ownership)

Keep **one** global `doPost(e)` in the entire Apps Script project (owned by `Code.gs`) and **no global `doGet()`**. `CredentialPlatform.gs` exposes only `credHandleDoPost_(e)` and `CRED_PLATFORM_ACTIONS`.

### Exact Merge Approach in `Code.gs`

**Step A.** Rename the existing legacy function declaration `function doPost(e)` in `Code.gs` to:

```javascript
function legacyCertificateVerifyDoPost_(e)
```

Keep its complete original function body completely unchanged. Do not duplicate or rewrite the legacy verification body.

**Step B.** Add this single router in `Code.gs`:

```javascript
function doPost(e) {
  var rawBody = e && e.postData && e.postData.contents
    ? String(e.postData.contents)
    : '';
  if (rawBody) {
    try {
      var parsed = JSON.parse(rawBody);
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        typeof parsed.action === 'string' &&
        typeof CRED_PLATFORM_ACTIONS !== 'undefined' &&
        CRED_PLATFORM_ACTIONS.indexOf(parsed.action.trim()) !== -1
      ) {
        return credHandleDoPost_(e);
      }
    } catch (err) {
      // Preserve legacy fallback for malformed/non-platform requests.
    }
  }
  return legacyCertificateVerifyDoPost_(e);
}
```

All 8 actions in `CRED_PLATFORM_ACTIONS` (`verify`, `getEligible`, `listCredentials`, `reserveCredential`, `renderPdf`, `checkCredentialStatus`, `markDeliveryStatus`, `revokeCredential`) route into `credHandleDoPost_(e)` and validate `EIH_CERT_VERIFY_SECRET` in constant time before any read or write executes. All other requests continue seamlessly through `legacyCertificateVerifyDoPost_(e)`.

## Actual Legacy Schema & Eligibility Alignment (`WEBINAR`)

`credActionGetEligible_()` in [`CredentialPlatform.gs`](./CredentialPlatform.gs) maps strictly to the verified legacy schema (no invented header aliases):

- **`Settings` (key-value pairs in columns A:B):**
  - `Webinar Name`
  - `Webinar Date`
  - `Duration` (scheduled duration in minutes: accepts positive numbers/decimals with optional `min`/`mins`/`minute`/`minutes` suffix, e.g. `60`, `"60 Minutes"`, `"60 minute"`, `"60 mins"`, `"60 min"`, `"60.5 mins"`; rejects `<= 0`, malformed numbers, arbitrary text, and unsupported units like `"hours"`)
  - `Attendance Minimum Percentage` (defaults to `75` only when unset/empty)
  - `Certificate System Status` (`DISABLED` by default; must be `ENABLED` for webinar eligibility)
  - `Time Zone` (defaults to `Asia/Kolkata` only when unset)
- **`Registrations` (12 columns; required fields):** `Registration ID`, `Email Address`, `Full Name`, `Registration Status` (alongside timestamp, contact, location, status, stream, experience, confirmation/community columns)
- **`Attendance` (10 columns):** `Registration ID`, `Email Address`, `Full Name`, `Attendance Status`, `Join Time`, `Leave Time`, `Duration (Minutes)`, `Certificate Eligibility`, `Verified By`, `Remarks` (`Duration (Minutes)` accepts `>= 0` numeric/decimal values with the same optional minute suffix and rejects invalid/negative/unsupported-unit values).
- **`Certificates`:** Existing 11-column schema preserved untouched (`Registration ID` checked only to exclude already-issued legacy rows).

### Webinar Eligibility Rules & `isWebinarFinished_()` Semantics
For the `WEBINAR` category, `getEligible` fails closed (`ELIGIBILITY_SCHEMA_NOT_VERIFIED`) unless Script Property `EIH_LEGACY_ELIGIBILITY_VERIFIED === 'true'`, and returns no candidates unless all 12 rules pass:
1. `Certificate System Status === 'ENABLED'`.
2. `Webinar Date` is valid and the **complete webinar calendar date has passed** in `Time Zone` (`credIsWebinarFinished_()`, matching legacy `isWebinarFinished_()` semantics: `todayInTz > webinarDateInTz`).
3. `Registration Status === 'REGISTERED'`.
4. **Exactly one** `Attendance` row exists for the `Registration ID` (`0` or `>1` fails closed).
5. `Attendance Status === 'PRESENT'`.
6. `Certificate Eligibility === 'VERIFIED ATTENDANCE'`.
7. `Verified By` is non-empty.
8. `Duration (Minutes)` is a valid finite non-negative number (and `Settings` `Duration` is `> 0`).
9. Attendance percentage = `(Duration (Minutes) / Settings Duration) * 100`.
10. Calculated percentage `>= Settings['Attendance Minimum Percentage']` (default `75` only when unset).
11. `Full Name` and valid `Email Address` are present, and `credIsTestWebinarCandidate_` does not flag explicit `TEST` markers in `Registration ID` (e.g. `TEST-001`, `REG-TEST-1`), `Full Name` (`[TEST]` or `Test User` / `Test Learner`), `Email Address` local-part (`test@...`, `...+test@...`), `Attendance` `Remarks` (`[TEST]`, `TEST RECORD`, `DO NOT ISSUE`), or `Verified By === "TEST"` (normalizing whitespace/case without rejecting incidental `"test"` inside words like `"Contest"` or `"latest"` or guessing by domain alone).
12. Existing issued `Registration ID`s (normalized consistently via `credNormalizeRegistrationId_` across `Registrations`, `Attendance`, and `Certificates`, plus already `SENT`/`REVOKED` entries in `CredentialRegistry`) are excluded while preserving the original trimmed `Registration ID` in candidate output.

**Non-webinar categories** (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`) operate independently of legacy webinar attendance rules.

## Legacy ScriptLock Review (Do Not Rewrite Blindly)

Observed legacy pattern in `Code.gs` automation:
- `handleCertificateAutomationEdit(e)` acquires `ScriptLock`.
- It calls `runCertificateAutomation()`.
- `runCertificateAutomation()` also acquires `ScriptLock`.
- The handler subsequently calls `sendIssuedCertificateEmails_()`.

**Risk Assessment:** `LockService.getScriptLock().waitLock(...)` nested inside an already-locked trigger path creates self-contention / deadlock risk (if re-entered in non-reentrant execution contexts or under concurrent spreadsheet edits) and mixes long-running Drive/Slides/email side effects with trigger lock scopes.
**Recommendation:** Do **not** silently rewrite this legacy workflow or delete/modify any of the 5 existing triggers (`sendWebinarReminder3Days_`, `sendWebinarReminder1Hour_`, `handleCertificateAutomationEdit`, `handleNewRegistration`, `sendWebinarReminder1Day_`). Any future refactor of legacy `handleCertificateAutomationEdit` / `runCertificateAutomation` must be validated first on an isolated test spreadsheet copy before touching production `Code.gs`.

## Template Routing & QR Placeholder Verification

- Approved **WEBINAR** working template ID: `1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM` (contains static `"WEBINAR"`, `"WEBINAR DATE"`, `"VERIFIED ATTENDANCE"`, and `"technical webinar"` footer artwork — restricted strictly to `WEBINAR` credentials).
- Original master ID (never open or modify): `1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw`
- **Non-WEBINAR Categories (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`):** Must use a separately configured category-neutral template (`EIH_NEUTRAL_TEMPLATE_ID`) or per-key override (`EIH_TEMPLATE_ID_<KEY>`). Missing config fails closed with `TEMPLATE_NOT_CONFIGURED`; attempting to route non-webinar credentials to the Webinar or Master template fails closed with `UNAUTHORIZED_TEMPLATE_ID`.
- Never assume an old template's approximate QR coordinates prove the new placeholder's object ID. Run read-only owner-authorized `inspectApprovedTemplateElements()` first and set `EIH_QR_OBJECT_ID`. `renderPdf` fails closed with `QR_PLACEHOLDER_NOT_FOUND` unless a verified `objectId` is resolved and removed.

## Required & Optional Script Properties (KEY NAMES ONLY)

Never store secrets in code or commit values.

- `EIH_CERT_VERIFY_SECRET` — Required server-to-server secret (matches Next.js `GAS_CERT_VERIFY_SECRET`).
- `RESEND_API_KEY` — Retained for legacy `Code.gs` email compatibility.
- `EIH_QR_OBJECT_ID` — Recommended/required verified Slides placeholder `objectId` from `inspectApprovedTemplateElements()`.
- `EIH_LEGACY_ELIGIBILITY_VERIFIED` — **Fail-closed by default (unset).** Owner sets to `'true'` **only after** verifying live spreadsheet headers match the documented schema. Never set to `'true'` in source code or automation defaults.
- `EIH_SPREADSHEET_ID` — Optional override (defaults to `1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw`).
- `EIH_APPROVED_TEMPLATE_ID` — Optional WEBINAR template override (blocks original master `1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw`).
- `EIH_NEUTRAL_TEMPLATE_ID` — Required for non-`WEBINAR` PDF rendering unless `EIH_TEMPLATE_ID_<KEY>` is configured (must not equal master or Webinar template ID).
- `EIH_NEUTRAL_QR_OBJECT_ID` — Optional verified QR `objectId` for `EIH_NEUTRAL_TEMPLATE_ID` (from `inspectNeutralTemplateElements()`; falls back to `EIH_QR_OBJECT_ID` or strict unique QR detection).
- `EIH_TEMPLATE_ID_<KEY>` — Optional per-category/custom `templateKey` Slides copy ID (e.g. `EIH_TEMPLATE_ID_COURSE`).
