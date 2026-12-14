# Setup & Verification Guide (Google Apps Script)

Follow this exact order to avoid breaking legacy automation or exposing partial state.

## 1. Safety Pre-Checks
- Confirm all 5 existing legacy triggers remain untouched (never delete, rename, or recreate them):
  1. `sendWebinarReminder3Days_`
  2. `sendWebinarReminder1Hour_`
  3. `handleCertificateAutomationEdit`
  4. `handleNewRegistration`
  5. `sendWebinarReminder1Day_`
- Confirm `Settings` -> `Certificate System Status` remains `DISABLED` during setup.
- Confirm original Slides master `1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw` is NEVER opened or edited.
- Confirm existing `Certificates` 11-column schema and existing rows remain untouched.

### Legacy Nested `ScriptLock` Caution
Notice in legacy `Code.gs`:
- `handleCertificateAutomationEdit(e)` acquires `ScriptLock`, calls `runCertificateAutomation()` (which also acquires `ScriptLock`), and then calls `sendIssuedCertificateEmails_()`.
- **Do not rewrite this legacy workflow blindly during Stage 2 deployment.** If you ever refactor legacy trigger locking later, validate it on an isolated copy of the spreadsheet/script first.

---

## 2. Synchronize Script Files & Single `doPost(e)` Router Merge
1. Open the Apps Script project attached to spreadsheet `1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw`.
2. Back up the current `Code.gs` and `appsscript.json`.
3. Add a new file `CredentialPlatform.gs` and copy [`CredentialPlatform.gs`](./CredentialPlatform.gs) into it verbatim (it declares **no** global `doPost` or `doGet`).
4. In `Code.gs`, apply the two-step merge:
   - Rename `function doPost(e)` -> `function legacyCertificateVerifyDoPost_(e)` keeping its complete body unchanged.
   - Add the `doPost(e)` single router from [`README.md`](./README.md) using `CRED_PLATFORM_ACTIONS` -> `credHandleDoPost_(e)` with fallback to `legacyCertificateVerifyDoPost_(e)`.
5. Confirm `appsscript.json` matches [`appsscript.json`](./appsscript.json) (Asia/Kolkata, V8, Advanced Slides API v1 enabled, `USER_DEPLOYING`, `ANYONE_ANONYMOUS`).

---

## 3. Verify Script Property Key Names (Never Hardcode Values)
In **Project Settings -> Script Properties**, verify:
- `EIH_CERT_VERIFY_SECRET` (must match Next.js `GAS_CERT_VERIFY_SECRET`)
- `RESEND_API_KEY` (retained for legacy `Code.gs`)

Leave `EIH_LEGACY_ELIGIBILITY_VERIFIED` **unset** (fail closed) until Step 6 below.

---

## 4. One-Time Owner-Authorized Sidecar Tab Initialization
1. In the Apps Script editor, select `initCredentialPlatform` from the function dropdown and click **Run**.
2. Grant requested Sheets, Drive, and Slides permissions.
3. Verify the sheet now contains two new tabs while all legacy tabs remain untouched:
   - `CredentialRegistry` (14 columns)
   - `IssuanceAuditLog` (7 columns)

---

## 5. One-Time Owner-Authorized QR Placeholder Inspection & Category-Neutral Template Setup
1. **Do not assume an old template's approximate QR coordinates prove the new placeholder object ID.**
2. In the Apps Script editor, select `inspectApprovedTemplateElements` (read-only on approved WEBINAR template `1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`) and click **Run**.
3. Inspect the Execution Log and record the exact `objectId` of the generic QR image element, plus confirm the 6 text object IDs (`p1_i51`, `p1_i53`, `p1_i54`, `p1_i26`, `p1_i44`, `p1_i22`).
4. Add Script Property `EIH_QR_OBJECT_ID` = `<verified-qr-object-id>`.
   *(Until a verified `objectId` is resolvable, `renderPdf` fails closed with `QR_PLACEHOLDER_NOT_FOUND`.)*
5. **For non-WEBINAR credentials (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`):**
   - Option A (Automated Helper — Recommended): After pasting updated [`CredentialPlatform.gs`](./CredentialPlatform.gs), run `createNeutralTemplateCopyFromApproved()` from the Apps Script editor dropdown (idempotent; creates one copy `EI House Universal Credential - Approved Neutral Template` from `1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`, replaces static `WEBINAR` / `WEBINAR DATE` / footer artwork, removes `VERIFIED ATTENDANCE` + `p1_i26`, preserves required dynamic IDs `p1_i51`, `p1_i53`, `p1_i44`, `p1_i22`, `p1_i54`, `SLIDES_API646199838_0`, and logs the new Slides URL + `validation`). Visually review the generated slide URL, then run `validateAndConfigureNeutralTemplate('<NEW_TEMPLATE_ID>')` to validate cleanly and save `EIH_NEUTRAL_TEMPLATE_ID` (and `EIH_NEUTRAL_QR_OBJECT_ID` if QR differs).
   - Option B (Manual Slides Copy): Make a new Slides copy of approved template `1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`, edit static labels in-place without deleting/recreating `p1_i51`, `p1_i53`, `p1_i44`, `p1_i22`, or `SLIDES_API646199838_0`, and run `validateAndConfigureNeutralTemplate('<NEW_TEMPLATE_ID>')`.
   - Until configured and `validation.ready === true`, non-webinar `renderPdf` intentionally fails closed (`TEMPLATE_NOT_CONFIGURED`, `TEMPLATE_FIELDS_MISSING`, or `TEMPLATE_WEBINAR_ARTWORK_DETECTED`).

---

## 6. Owner Verification of Live Spreadsheet Headers (`EIH_LEGACY_ELIGIBILITY_VERIFIED`)
1. Physically open the live spreadsheet `1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw` and confirm exact column headers match:
   - `Settings` (columns A:B): `Webinar Name`, `Webinar Date`, `Duration`, `Attendance Minimum Percentage`, `Certificate System Status`, `Time Zone`
   - `Registrations`: `Registration ID`, `Registration Timestamp`, `Email Address`, `Full Name`, `WhatsApp Number`, `City & State with Country`, `Academic / Professional Status`, `Educational Stream / Discipline`, `PCB Design Experience`, `Registration Status`, `Confirmation Email Status`, `Community Invitation Status`
   - `Attendance`: `Registration ID`, `Email Address`, `Full Name`, `Attendance Status`, `Join Time`, `Leave Time`, `Duration (Minutes)`, `Certificate Eligibility`, `Verified By`, `Remarks`
2. Only after confirming every header matches, optionally set Script Property `EIH_LEGACY_ELIGIBILITY_VERIFIED` = `true` to unlock webinar candidate scanning (`getEligible`).
3. Keep `Settings` -> `Certificate System Status` = `DISABLED` until ready for controlled webinar testing. *(Non-webinar categories like `COURSE`, `WORKSHOP`, `INTERNSHIP` work independently regardless of this property.)*

---

## 7. Deploy GAS Web App & Smoke Test in Safe Order
> **CRITICAL — Do NOT test `/dev` URLs from PowerShell or Node.js:**
> A Google Apps Script test deployment URL ending in `/dev` (`.../macros/s/.../dev`) **always returns HTTP 401 Unauthorized (`text/html`)** to non-OAuth HTTP clients (PowerShell `Invoke-RestMethod` / `Invoke-WebRequest` or Node.js `fetch`), even when `appsscript.json` specifies `ANYONE_ANONYMOUS`. `/dev` requires an authenticated Google editor OAuth session before `doPost(e)` ever runs, and Node.js `isAllowedGasVerifyUrl()` rejects `/dev` URLs. Always create/use a versioned Web App deployment ending in **`/exec`**.

1. Deploy a versioned Web App in Apps Script (**Deploy -> New deployment** or manage existing Web App deployment: `Execute as: Me`, `Who has access: Anyone`) to obtain an `/exec` URL (`https://script.google.com/macros/s/.../exec`).
2. Confirm Next.js server environment variables (`GAS_CERT_VERIFY_URL` = `/exec` URL, `GAS_CERT_VERIFY_SECRET` matching Script Property `EIH_CERT_VERIFY_SECRET`, `RESEND_API_KEY`).
3. **Run Read-Only Live GAS Verification FIRST (without issuing credentials or touching triggers):**
   Read the secret from an interactive environment variable (never paste secrets into files or terminal logs):
   - Negative auth check (`token: "invalid-secret-check"`, `action: "listCredentials"`, `limit: 1`): expect HTTP `200` `application/json` `{ "success": false, "status": "UNAUTHORIZED", ... }`.
   - Positive read-only check (`action: "listCredentials"`, `limit: 5` with real secret from `$env:GAS_CERT_VERIFY_SECRET`): expect HTTP `200` `application/json` `{ "success": true, "initialized": true, "credentials": [...] }` with zero hashes/tokens.
4. Verify legacy `/learn` (`EIH-PCB-...`) verification path still works via `legacyCertificateVerifyDoPost_(e)`.
5. Only after explicit staging readiness and template configuration (`EIH_NEUTRAL_TEMPLATE_ID` for non-webinar PDFs), test `/api/admin/credentials` (`GET` listCredentials + single controlled non-webinar test credential to an owner email).
6. Inspect generated PDF visually to verify text fields (`p1_i54` date, blank `p1_i26` attendance for non-webinar, no static WEBINAR artwork on non-webinar PDFs) and unique QR (`EIH_QR_OBJECT_ID = SLIDES_API646199838_0`) scanning to `https://eihouseindia.in/credentials/<rawToken>`.
7. Revoke test credential if needed (`revokeCredential`) and confirm public `/credentials/<token>` shows `REVOKED` with no private `revocationReason` and invalid tokens show `INVALID`.
