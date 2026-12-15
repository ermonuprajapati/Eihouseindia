# EI House Universal Credential Platform — Owner Setup & Go-Live Guide

> **Safety Notice:** Never commit `.env.local`, service-account JSON files, Resend API keys, or GAS secrets to Git, screenshots, or chat.

---

## 1. Current Platform Readiness & Actual Verification Snapshot (`2026-12-15`)

- **Google Apps Script Staging (Version 6 — STAGING VERIFIED):**
  - Web App `/exec` URL (`AKfycbx9R1e6oERjMcWcX2qBlM2Bv_Aj9CtmxUEVu4LeN98ciyAYvGKSUXTHqQ3qDbzZIThTpQ`) live and matched in `.env.local`.
  - Approved Webinar template (`1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`), Category-Neutral template (`1BX_YU_16Eftb2R2PeyxKZJdhBu5SVYnIn3nkPzEDXLs`), and QR placeholder (`SLIDES_API646199838_0`) live-verified across all 7 categories (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`, `WEBINAR`); all staging synthetic records (`10` total rows in `CredentialRegistry`, including Phase 8 `EIH-CRED-2026-YBEX2B`) cleaned up (`REVOKED` / `ABORTED_REVOKED`, `anyNonRevoked: false`).
- **Public Verification (`/credentials/[token]`, `/learn`, `POST /api/certificates/verify`):** **READY / OPERATIONAL** — works independently of Firebase Admin SDK, enforces allowlist fields, scrubs `INVALID` records, strips private `revocationReason`, enforces rate limits, and applies `noindex, nofollow` + `Referrer-Policy: no-referrer`.
- **Resend Email Status:**
  - Domain verification (`eihouseindia.in`): **Verified in Resend Dashboard** (owner-confirmed: DKIM, CNAME `rsend`/`send`, MX receiving verified; DMARC record exists).
  - API key (`RESEND_API_KEY`): **CONFIGURED** (`resendEmailReady: true`; `resolveResendApiKey()` selects `RESEND_API_KEY` cleanly over placeholder `RESEND_API_MAIN`).
  - Safe preflight (`node scripts/verify-credential-email-staging.mjs`): **`EXIT=0` (`ready: true, authorized: false`)**; unit/duplicate/revocation blocking tests **PASS**.
  - Controlled single test email (`eihouseindia@gmail.com`): **PENDING EXPLICIT OWNER AUTHORIZATION** (run with `--authorize-owner-send` when ready; zero emails sent automatically).
- **Firebase Admin & Admin Console (`/admin/credentials`, `/api/admin/credentials`) Status:**
  - Service account credentials (`FIREBASE_SERVICE_ACCOUNT_KEY`): **CONFIGURED & LIVE-VERIFIED** (`firebaseAdminReady: true`, `adminCredentialPanelReady: true`; project `eihouseindia`).
  - Initialization & live auth checks: Initialized cleanly against Firebase Auth & Firestore; unauthenticated / invalid JWT / `x-internal-test-secret` -> HTTP **`401`**; authenticated Bootstrap `ADMIN` (`/api/auth/role`, `/api/admin/credentials`) -> HTTP **`200`** (`9` -> `10` synthetic Staging rows, zero leaks, all cleaned up `REVOKED`); non-admin **`403`** verified in automated route/security suites; `0` secrets exposed in client bundles.
  - Note on `FIREBASE_CLIENT_EMAIL`: `.env.local` originally retained the `.env.example` placeholder identity; repository-wide audit confirms `FIREBASE_CLIENT_EMAIL` is genuinely unused at runtime while `FIREBASE_SERVICE_ACCOUNT_KEY` is configured (`src/config/firebase-admin.ts` returns early on `FIREBASE_SERVICE_ACCOUNT_KEY`), so it was left untouched as fallback structure.
- **Legacy Webinar System (`Code.gs`, `5` triggers, `11`-col `Certificates`):** **UNTOUCHED & HELD** — `Certificate System Status = DISABLED`, `EIH_LEGACY_ELIGIBILITY_VERIFIED` unset.

---

## 2. Resend Dashboard Setup (`https://resend.com/`)

1. Log in to **Resend Dashboard** (`https://resend.com/`).
2. Navigate to **Domains** and inspect **`eihouseindia.in`**:
   - If **`Verified`** (green), keep existing DNS records untouched.
   - If **`Pending`** or **`Not Started`**, note the exact **DKIM (`TXT`/`CNAME`)**, **SPF (`TXT`/`MX`)**, and optional **DMARC** records shown inside your Resend dashboard *(do not invent or copy generic DNS values)*.

---

## 3. Domain DNS Verification Procedure

1. Open your domain registrar / DNS provider for `eihouseindia.in`.
2. Add the exact DNS records shown in Resend (**Domains -> `eihouseindia.in`**) without altering existing MX/web records unless specified by Resend.
3. Return to Resend and click **Verify DNS Records**.
4. Confirm **`eihouseindia.in`** status becomes **Verified** so outbound emails from **`info@eihouseindia.in`** authenticate cleanly via SPF/DKIM.

---

## 4. Safe Resend API Key Configuration

1. In Resend Dashboard -> **API Keys** -> click **Create API Key**.
2. Grant minimum required permission: **Sending access** scoped to **`eihouseindia.in`** (avoid unnecessary full-access admin permissions).
3. Copy the generated key (`re_...`) once and save it directly into `.env.local` as `RESEND_API_KEY` (replacing the `re_YOUR_RESEND_API_KEY` placeholder).
4. Optional: keep `RESEND_API_MAIN` blank or matching your key (note: the platform's shared `resolveResendApiKey()` automatically skips `re_YOUR_*` placeholders so a placeholder `RESEND_API_MAIN` cannot shadow a real `RESEND_API_KEY`).

---

## 5. Firebase Service Account Setup (`https://console.firebase.google.com/`)

> **Note:** Public certificate verification does **not** use Firebase Admin. Only Admin login verification and `/api/admin/credentials` management require it.

1. Open [Firebase Console](https://console.firebase.google.com/) and select the EI House project (**`eihouseindia`**).
2. Click the gear icon -> **Project settings** -> **Service accounts** tab.
3. Click **Generate new private key** -> **Generate key** to download the JSON credentials file (keep this file off the repository and private).
4. Store **either** option in `.env.local`:
   - **Option A (`FIREBASE_PRIVATE_KEY`):** Copy `"private_key"` from the JSON into `FIREBASE_PRIVATE_KEY="..."`, keeping literal `\n` line breaks inside quotes (alongside existing `FIREBASE_PROJECT_ID` and `FIREBASE_CLIENT_EMAIL`).
   - **Option B (`FIREBASE_SERVICE_ACCOUNT_KEY`):** Compact the entire downloaded JSON onto **one single escaped line** inside single quotes (`FIREBASE_SERVICE_ACCOUNT_KEY='{...}'`).

---

## 6. Secure `.env.local` Placeholders Reference

Use only server-side environment variable names (never add `NEXT_PUBLIC_` to secrets):

```env
# Existing verified Staging GAS backend
GAS_CERT_VERIFY_URL="https://script.google.com/macros/s/AKfycbx9R1e6oERjMcWcX2qBlM2Bv_Aj9CtmxUEVu4LeN98ciyAYvGKSUXTHqQ3qDbzZIThTpQ/exec"
GAS_CERT_VERIFY_SECRET="<existing-98-char-secret>"

# Resend Email (replace placeholder locally — never commit)
RESEND_API_KEY="re_REPLACE_WITH_REAL_KEY"
RESEND_API_MAIN=""
EMAIL_PROVIDER_API_KEY=""
RESEND_FROM_EMAIL="Engineering Innovation House <info@eihouseindia.in>"

# Firebase Admin (use Option A OR Option B — never commit)
FIREBASE_PROJECT_ID="eihouseindia"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@eihouseindia.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
# FIREBASE_SERVICE_ACCOUNT_KEY='{"type":"service_account",...}'

BOOTSTRAP_ADMIN_EMAIL="er.monuprajapati.2024@gmail.com"
```

---

## 7. Local Server Restart Instructions

Whenever `.env.local` changes:
1. Stop any running dev or Next.js server (`Ctrl+C`).
2. Start cleanly:
   - Development: `npm run dev`
   - Production-like check: `npm run build` then `npm run start`
3. Verify `.env.local` is ignored by Git: `git check-ignore -v .env.local` (must show `.gitignore:30:.env*`).

---

## 8. Redacted Readiness, Resend Preflight & Authorized Email Test Commands

1. **Redacted environment check (prints only `CONFIGURED / PLACEHOLDER / NOT CONFIGURED / INVALID`):**
   ```powershell
   node scripts/check-owner-readiness.mjs
   ```
2. **Resend safe preflight (sends ZERO emails):**
   ```powershell
   node scripts/verify-credential-email-staging.mjs
   ```
   - Expect `ready: true`, `authorized: false`, `recipient: "eihouseindia@gmail.com"`.
3. **Owner-authorized single test email (`eihouseindia@gmail.com` ONLY):**
   ```powershell
   node scripts/verify-credential-email-staging.mjs --authorize-owner-send
   ```
   - Issues 1 synthetic `[TEST]` `COURSE` credential on Staging V6, renders 1-page neutral PDF + QR, dispatches 1 email with PDF attachment + permanent link + LinkedIn URL to `eihouseindia@gmail.com`, marks `SENT`, verifies `VALID`, immediately revokes the test credential, and confirms post-revocation `REVOKED` blocking.

---

## 9. Firebase Verification Procedure (No Secrets Exposed)

1. Run `node scripts/check-owner-readiness.mjs` and confirm `"firebaseAdminReady": true`.
2. Restart the Next.js server and test API guards:
   - Unauthenticated `GET /api/admin/credentials` -> HTTP **`401`** (`X-Robots-Tag: noindex, nofollow`).
   - Request carrying `x-internal-test-secret` without valid Bearer token -> HTTP **`401`**.
   - Valid `Bearer <non-admin-id-token>` -> HTTP **`403`**.
   - Valid `Bearer <BOOTSTRAP_ADMIN_EMAIL-id-token>` -> HTTP **`200`** returning `{ initialized: true, credentials: [...] }` and `{ eligibleCode: "ELIGIBILITY_SCHEMA_NOT_VERIFIED" }`.

---

## 10. Admin Login & Role Verification

1. Sign in at `http://localhost:3000/auth/login` with your verified Firebase admin account (`BOOTSTRAP_ADMIN_EMAIL` with `email_verified: true`, or user doc `role: "ADMIN"` in Firestore).
2. Open `http://localhost:3000/admin/credentials`:
   - Confirm the workspace loads `Legacy System: DISABLED` and displays existing Staging `CredentialRegistry` rows without console errors or `503` warnings.
   - Sign in with a standard non-admin test account (if available) and confirm UI denies access + API returns `403`.
3. Optional functional staging test via UI: issue 1 synthetic `[TEST]` `COURSE` record -> copy/verify public link -> rotate token (confirm old link `INVALID`, new link `VALID`) -> revoke immediately (confirm link `REVOKED`).

---

## 11. Common Configuration Errors & Solutions

| Error / Symptom | Likely Cause | Fix |
|---|---|---|
| `RESEND_API_KEY_NOT_CONFIGURED` | `.env.local` still contains `re_YOUR_*` or empty key | Paste real `re_...` key into `RESEND_API_KEY` and restart server |
| `Resend API Error: Domain not verified` | `eihouseindia.in` DNS records missing/pending in Resend | Verify SPF/DKIM records in Resend Dashboard -> Domains |
| `503 Service Unavailable` on `/api/admin/credentials` | `FIREBASE_PRIVATE_KEY` / `FIREBASE_SERVICE_ACCOUNT_KEY` missing or malformed | Re-check literal `\n` inside quotes or valid single-line JSON and restart server |
| `403 Forbidden` despite admin login | Signed-in account email differs from `BOOTSTRAP_ADMIN_EMAIL`, `email_verified !== true`, or Firestore `users/{uid}.role !== "ADMIN"` | Sign in with verified admin account or set Firestore `role: "ADMIN"` |
| Server still uses old env values | Next.js process not restarted after editing `.env.local` | Stop (`Ctrl+C`) and restart `npm run dev` / rebuild `npm run start` |

---

## 12. Final Pre-Release Verification Checklist

- [x] `node scripts/check-owner-readiness.mjs` -> all 5 `gates.*` report `true`
- [ ] `node scripts/verify-credential-email-staging.mjs --authorize-owner-send` -> `success: true`, PDF received cleanly in `eihouseindia@gmail.com`, test record confirmed `REVOKED`
- [x] Live Firebase Admin initialization, `401` / `x-internal-test-secret` rejection, authenticated Bootstrap `ADMIN` `200` API lifecycle (`issue`, `rotate`, `retrySentStatus`, `revoke`, `409` post-revoke), and `0`-secret client bundle checks verified *(optional: interactive browser sign-in at `/admin/credentials` and non-admin `403` check with an owner-owned non-admin account)*
- [x] Confirm `listCredentials` shows zero active (`VALID`) synthetic test rows (`anyNonRevoked: false`)

---

## 13. Production Readiness Checklist (Future Approval Only — Do NOT Alter Vercel Production Now)

> **CRITICAL:** Never copy the Staging V6 GAS URL (`.../AKfycbx9R1e6oERjMcWcX2qBlM2Bv_Aj9CtmxUEVu4LeN98ciyAYvGKSUXTHqQ3qDbzZIThTpQ/exec`) into Vercel Production environment variables.

| Release Gate | Requirement |
|---|---|
| 1. Vercel Production Env Vars | Set `APP_URL`, `NEXT_PUBLIC_APP_URL`, `GAS_CERT_VERIFY_URL`, `GAS_CERT_VERIFY_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FIREBASE_*`, `BOOTSTRAP_ADMIN_EMAIL` in Vercel Production scope cleanly (no placeholders, no `NEXT_PUBLIC_` on secrets). |
| 2. Production GAS Endpoint | Use the dedicated Production GAS `/exec` URL after merging `CredentialPlatform.gs` & `doPost` router in Production separately and verifying `initCredentialPlatform()`, `EIH_QR_OBJECT_ID`, and `EIH_NEUTRAL_TEMPLATE_ID` on Production Script Properties. Never point Production to Staging V6. |
| 3. Production Firebase Admin | Configure valid `FIREBASE_SERVICE_ACCOUNT_KEY` or `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` for project `eihouseindia`. |
| 4. Production Resend & Sender | Configure live `RESEND_API_KEY` scoped cleanly; confirm `eihouseindia.in` domain (`SPF`/`DKIM`) verified for sender `info@eihouseindia.in`. |
| 5. Auth & Role Authorization | Confirm `/api/admin/credentials` returns `401` anonymous, `401` on `x-internal-test-secret`, `403` non-admin, and `200` for verified `ADMIN`. |
| 6. Credential Verification URL | Confirm QR codes & emails generate canonical `https://eihouseindia.in/credentials/<43-char-token>` links via `getCanonicalBaseUrl()`. |
| 7. Rate Limiting & Headers | Confirm `POST /api/certificates/verify` enforces rate limiting (`429`, `Retry-After: 60`) and `/credentials/[token]` sets `noindex, nofollow`, `no-referrer`, `no-store`. |
| 8. Monitoring & Error Handling | Check Vercel Runtime Logs + GAS Executions + `IssuanceAuditLog` (no PII, raw tokens, hashes, or private `revocationReason` logged). |
| 9. Backup & Rollback Plan | Exact pre-change backup preserved at `apps-script/credential-platform/backup/Code.gs`; rollback via Vercel instant previous-deployment promote + Apps Script Manage Deployments prior version (zero destructive sheet edits). |
| 10. Pre-Deploy Verification | Staging `verify-credential-email-staging.mjs --authorize-owner-send` + live Admin E2E passed, clean Git diff reviewed by owner. |
| 11. Final Owner Approval | Explicit owner sign-off required before Git commit, push, or Vercel Production deployment. |
| 12. Post-Webinar Eligibility | Separate owner approval after `20 December 2026` before setting `EIH_LEGACY_ELIGIBILITY_VERIFIED` or changing `Certificate System Status`. |

---

## 14. Post-Webinar Actions (DO NOT Execute Until After `20 December 2026` Webinar)

1. Verify attendee join/leave durations (`Attendance` tab) and confirm `Verified By` + `Certificate Eligibility = VERIFIED ATTENDANCE` for eligible attendees only (keep `TEST` markers untouched).
2. Confirm live sheet headers match audited schema, then explicitly set GAS Script Property `EIH_LEGACY_ELIGIBILITY_VERIFIED = 'true'` only when ready to enable `/admin/credentials` webinar candidate scanning.
3. Keep `Settings -> Certificate System Status = DISABLED` until owner explicitly decides to issue webinar credentials (note existing `Code.gs` nested `ScriptLock` and `sendIssuedCertificateEmails_()` `"Email Address"` header mismatch — use Universal Credential Platform UI/Node issuance instead of enabling automatic `onEdit` trigger emails unless `Code.gs` is separately reviewed and patched).

---

## 15. Consolidated Status & Release Summary

### A. Completed and Verified
- Staging V6 Google Apps Script backend deployed (`AKfycbx9R1e6oERjMcWcX2qBlM2Bv_Aj9CtmxUEVu4LeN98ciyAYvGKSUXTHqQ3qDbzZIThTpQ`), all 8 API actions live-verified, all 7 credential categories (`COURSE`, `INTERNSHIP`, `WORKSHOP`, `TRAINING`, `ACHIEVEMENT`, `OTHER`, `WEBINAR`) + PDF + QR verified.
- Public verification desk (`/credentials/[token]`, `/learn`, `POST /api/certificates/verify`) operational independently of Firebase Admin, enforcing strict allowlist, `INVALID` scrubbing, private revocation-reason suppression, rate limiting, `noindex`, and `Referrer-Policy: no-referrer`.
- Resend API key configured cleanly (`resendEmailReady: true`), domain (`eihouseindia.in`) DNS records confirmed by owner in Resend Dashboard, and safe preflight passing (`ready: true, authorized: false`, 0 emails sent).
- Firebase Admin SDK configured via `FIREBASE_SERVICE_ACCOUNT_KEY` for `eihouseindia` (`firebaseAdminReady: true`, `adminCredentialPanelReady: true`), live `401` anonymous / invalid-token / `x-internal-test-secret` rejection verified, live Bootstrap `ADMIN` `200` `/api/auth/role` & `/api/admin/credentials` lifecycle verified, automated non-admin `403` and safe login-redirect (`redirect=%2Fadmin%2Fcredentials` with open-redirect rejection) guards verified, and all staging synthetic rows cleaned up (`anyNonRevoked: false`).

### B. Owner Actions Still Pending
1. Explicitly authorize the single controlled test email to `eihouseindia@gmail.com`:
   - `node scripts/verify-credential-email-staging.mjs --authorize-owner-send`
2. Optional interactive browser QA in a signed-in browser session: open `/auth/login`, sign in with `BOOTSTRAP_ADMIN_EMAIL`, and inspect `/admin/credentials` (plus test `/admin/credentials` with a dedicated non-admin account if you maintain one for live UI `403` confirmation).

### C. Post-Webinar Actions After `20 December 2026`
1. Audit `Attendance` & `Certificates` headers against legacy schema, verify legitimate attendees (`Verified By` + `VERIFIED ATTENDANCE`), and leave any `TEST` rows untouched.
2. Only upon explicit owner decision after the webinar: set GAS Script Property `EIH_LEGACY_ELIGIBILITY_VERIFIED = 'true'` to unlock legacy webinar candidate scanning in `/admin/credentials`, while keeping automatic `onEdit` trigger automation `DISABLED` unless `Code.gs` is separately reviewed/patched.

### D. Production Actions Requiring Explicit Approval
1. Review clean Git working tree diff and authorize commit/push (note: post-launch QA/hardening updates on `15 December 2026` added suspended-account rejection in `src/lib/access-control.ts`, `POST` `Cache-Control: no-store` header parity in `src/app/api/admin/credentials/route.ts`, registry pagination + ARIA tab/input accessibility in `src/app/admin/credentials/page.tsx`, and test stability fixes in `pcb-manufacturing-gate.test.ts` + `virtual-lab-v3.test.ts` — verified with `44/44` Vitest files / `645/645` tests, `typecheck`, `build`, and Edge Playwright QA).
2. Merge `CredentialPlatform.gs` & `doPost` router into the dedicated **Production** Google Apps Script project separately, verify `initCredentialPlatform()`, `EIH_QR_OBJECT_ID`, and `EIH_NEUTRAL_TEMPLATE_ID`, and publish a dedicated Production `/exec` URL (**never** point Production to Staging V6) *(completed in Production GAS `@6` / `...zemd09g/exec`; rollback to `@1` preserved at `backup/Code.v1.gs`)*.
3. Configure Vercel Production environment variables (`APP_URL`, `NEXT_PUBLIC_APP_URL`, Production `GAS_CERT_VERIFY_URL`, Production `GAS_CERT_VERIFY_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FIREBASE_SERVICE_ACCOUNT_KEY` or `FIREBASE_PROJECT_ID`/`FIREBASE_CLIENT_EMAIL`/`FIREBASE_PRIVATE_KEY`, `BOOTSTRAP_ADMIN_EMAIL`) *(completed in Vercel Production)*.
4. Deploy to Vercel Production, run live post-deploy public verification + `/admin/credentials` checks, and keep rollback ready (`apps-script/credential-platform/backup/Code.gs`, `backup/Code.v1.gs`, prior GAS deployment version `@1`, Vercel instant previous-deployment promote `dpl_5gkS1qKHDvznWiYznZPXCwN1CKGc`).
