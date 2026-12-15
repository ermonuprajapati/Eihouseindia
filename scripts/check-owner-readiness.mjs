#!/usr/bin/env node
/**
 * Safe Redacted Owner Readiness Check for EI House Universal Credential Platform.
 * Never prints, logs, or exposes secret values — reports ONLY:
 *   CONFIGURED | PLACEHOLDER | NOT CONFIGURED | INVALID
 *
 * Usage:
 *   node scripts/check-owner-readiness.mjs
 *   node scripts/check-owner-readiness.mjs --live   (runs read-only live HTTP & GAS probes; sends NO email)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const PRODUCTION_SITE_URL = 'https://eihouseindia.in';
const PRODUCTION_GAS_URL =
  'https://script.google.com/macros/s/AKfycbzOnU4W8i5bBneIZbgjXLSsHVuus9jlxTlrwT-fXhws5JPpS_dSrpy0Ay4cWO-zemd09g/exec';
const liveMode = process.argv.includes('--live');
const envPath = path.join(process.cwd(), '.env.local');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const env = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[m[1]] = val;
  }
  return env;
}

function classify(key, val) {
  if (val === undefined || val.trim() === '') return 'NOT CONFIGURED';
  if (/^re_YOUR_/i.test(val) || /YOUR_PRIVATE_KEY_HERE/i.test(val) || val.includes('"...')) {
    return 'PLACEHOLDER';
  }
  if (key === 'GAS_CERT_VERIFY_URL') {
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(val)
      ? 'CONFIGURED'
      : 'INVALID';
  }
  if (key === 'GAS_CERT_VERIFY_SECRET') {
    return val.trim().length >= 16 ? 'CONFIGURED' : 'INVALID';
  }
  if (key === 'FIREBASE_PRIVATE_KEY') {
    return val.includes('BEGIN PRIVATE KEY') && val.includes('END PRIVATE KEY')
      ? 'CONFIGURED'
      : 'INVALID';
  }
  if (key === 'FIREBASE_SERVICE_ACCOUNT_KEY') {
    try {
      const parsed = JSON.parse(val);
      return parsed && parsed.private_key && parsed.client_email ? 'CONFIGURED' : 'INVALID';
    } catch {
      return 'INVALID';
    }
  }
  if (key === 'RESEND_API_KEY' || key === 'RESEND_API_MAIN' || key === 'EMAIL_PROVIDER_API_KEY') {
    return val.trim().startsWith('re_') ? 'CONFIGURED' : 'INVALID';
  }
  return 'CONFIGURED';
}

const env = loadEnv(envPath);
if (!env) {
  console.log(JSON.stringify({ envFilePresent: false, error: '.env.local not found' }, null, 2));
  process.exitCode = 1;
} else {
  const keys = [
    'GAS_CERT_VERIFY_URL',
    'GAS_CERT_VERIFY_SECRET',
    'BOOTSTRAP_ADMIN_EMAIL',
    'RESEND_FROM_EMAIL',
    'MAIL_FROM',
    'RESEND_API_KEY',
    'RESEND_API_MAIN',
    'EMAIL_PROVIDER_API_KEY',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY',
    'FIREBASE_SERVICE_ACCOUNT_KEY',
  ];

  const variables = {};
  for (const k of keys) {
    variables[k] = classify(k, env[k]);
  }

  const resendReady =
    variables.EMAIL_PROVIDER_API_KEY === 'CONFIGURED' ||
    variables.RESEND_API_MAIN === 'CONFIGURED' ||
    variables.RESEND_API_KEY === 'CONFIGURED';

  const firebaseAdminReady =
    variables.FIREBASE_SERVICE_ACCOUNT_KEY === 'CONFIGURED' ||
    (variables.FIREBASE_PROJECT_ID === 'CONFIGURED' &&
      variables.FIREBASE_CLIENT_EMAIL === 'CONFIGURED' &&
      variables.FIREBASE_PRIVATE_KEY === 'CONFIGURED');

  const stagingGasReady =
    variables.GAS_CERT_VERIFY_URL === 'CONFIGURED' &&
    variables.GAS_CERT_VERIFY_SECRET === 'CONFIGURED';

  const upstashConfigured =
    typeof env.UPSTASH_REDIS_REST_URL === 'string' &&
    env.UPSTASH_REDIS_REST_URL.trim().startsWith('https://') &&
    typeof env.UPSTASH_REDIS_REST_TOKEN === 'string' &&
    env.UPSTASH_REDIS_REST_TOKEN.trim().length > 0;

  async function probeLive() {
    if (!liveMode) return undefined;
    const report = {
      websiteHealth: null,
      webinarConfig: null,
      verifyEndpointHealth: null,
      productionGas: null,
      rateLimiterBackend: upstashConfigured ? 'upstash-redis' : 'memory-fallback',
    };

    try {
      const h = await fetch(`${PRODUCTION_SITE_URL}/api/health`, {
        signal: AbortSignal.timeout(15000),
      });
      report.websiteHealth = { ok: h.status === 200, status: h.status };
    } catch (e) {
      report.websiteHealth = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }

    try {
      const w = await fetch(`${PRODUCTION_SITE_URL}/api/webinar`, {
        signal: AbortSignal.timeout(15000),
      });
      const wJson = await w.json().catch(() => null);
      report.webinarConfig = {
        ok: w.status === 200,
        status: w.status,
        isActive: Boolean(wJson?.config?.isActive),
        hasFormUrl: Boolean(wJson?.config?.formUrl),
      };
    } catch (e) {
      report.webinarConfig = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }

    try {
      const tok = crypto.randomBytes(32).toString('base64url');
      const v = await fetch(`${PRODUCTION_SITE_URL}/api/certificates/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tok }),
        signal: AbortSignal.timeout(20000),
      });
      const vJson = await v.json().catch(() => null);
      report.verifyEndpointHealth = {
        ok: v.status === 200 && vJson?.status === 'INVALID',
        status: v.status,
        returnedStatus: vJson?.status || null,
      };
    } catch (e) {
      report.verifyEndpointHealth = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }

    if (variables.GAS_CERT_VERIFY_SECRET === 'CONFIGURED') {
      try {
        const gasSecret = env.GAS_CERT_VERIFY_SECRET.trim();
        const [listRes, eligRes, ownerDiagRes] = await Promise.all([
          fetch(PRODUCTION_GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: gasSecret, action: 'listCredentials' }),
            redirect: 'follow',
            signal: AbortSignal.timeout(30000),
          }),
          fetch(PRODUCTION_GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: gasSecret, action: 'getEligible' }),
            redirect: 'follow',
            signal: AbortSignal.timeout(30000),
          }),
          fetch(PRODUCTION_GAS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: gasSecret, action: 'inspectOwnerReadiness' }),
            redirect: 'follow',
            signal: AbortSignal.timeout(30000),
          }),
        ]);
        const listJson = await listRes.json().catch(() => null);
        const eligJson = await eligRes.json().catch(() => null);
        const ownerDiagJson = await ownerDiagRes.json().catch(() => null);
        const rows = Array.isArray(listJson?.credentials) ? listJson.credentials : [];
        report.productionGas = {
          ok: listRes.status === 200 && listJson?.success === true,
          initialized: Boolean(listJson?.initialized),
          registryRowCount: rows.length,
          activeRowCount: rows.filter((r) => r.status !== 'REVOKED').length,
          systemStatus: eligJson?.systemStatus || null,
          eligibilityGateCode: eligJson?.code || null,
          approvedTemplateConfigured: eligJson?.approvedTemplateConfigured ?? null,
          ownerDiagnosticAvailable: Boolean(ownerDiagJson?.success),
          ownerDiagnostic: ownerDiagJson?.success
            ? {
                projectTimeZone: ownerDiagJson.projectTimeZone,
                triggers: ownerDiagJson.triggers,
                sheets: ownerDiagJson.sheets,
                settingsSummary: ownerDiagJson.settingsSummary,
                emailLogsSummary: ownerDiagJson.emailLogsSummary,
                scriptPropertiesPresence: ownerDiagJson.scriptPropertiesPresence,
                reminderReadiness: ownerDiagJson.reminderReadiness,
              }
            : { message: ownerDiagJson?.message || null },
        };

        const diag = report.productionGas.ownerDiagnostic;
        const missingTriggers = diag?.triggers?.missingHandlers || [];
        const allSheetsOk = diag?.sheets
          ? Object.values(diag.sheets).every((s) => s.exists && s.headersOk)
          : false;
        report.statusClassification = {
          websiteHealth: report.websiteHealth?.ok ? 'OPERATIONALLY_HEALTHY' : 'FAILED',
          publicVerifyEndpoint: report.verifyEndpointHealth?.ok ? 'OPERATIONALLY_HEALTHY' : 'FAILED',
          webinarFormConfig:
            report.webinarConfig?.ok && report.webinarConfig.isActive && report.webinarConfig.hasFormUrl
              ? 'OPERATIONALLY_HEALTHY'
              : 'MISSING_CONFIGURATION',
          productionGasBackend: report.productionGas.ok ? 'OPERATIONALLY_HEALTHY' : 'FAILED',
          spreadsheetSchemas: allSheetsOk ? 'OPERATIONALLY_HEALTHY' : 'FAILED',
          installedTriggers:
            diag?.triggers && missingTriggers.length === 0
              ? 'CONFIGURED_BUT_UNVERIFIED'
              : 'MISSING_CONFIGURATION',
          whatsappInviteLink: diag?.settingsSummary?.communityUrl?.isWhatsAppChatInvite
            ? 'OPERATIONALLY_HEALTHY'
            : 'MISSING_CONFIGURATION',
          reminderDryRun: diag?.reminderReadiness?.cutoff?.allowed
            ? 'OPERATIONALLY_HEALTHY'
            : 'FAILED',
          emailDelivery: resendReady ? 'OWNER_ACTION_REQUIRED' : 'MISSING_CONFIGURATION',
          eligibilityGate:
            eligJson?.code === 'ELIGIBILITY_SCHEMA_NOT_VERIFIED'
              ? 'DISABLED_INTENTIONALLY'
              : 'OPERATIONALLY_HEALTHY',
          certificateActivation:
            eligJson?.systemStatus === 'DISABLED'
              ? 'DISABLED_INTENTIONALLY'
              : 'OPERATIONALLY_HEALTHY',
          rateLimiterBackend: upstashConfigured
            ? 'OPERATIONALLY_HEALTHY'
            : 'CONFIGURED_BUT_UNVERIFIED',
          authenticatedAdminUiWalkthrough: 'OWNER_ACTION_REQUIRED',
        };
      } catch (e) {
        report.productionGas = { ok: false, error: e instanceof Error ? e.message : String(e) };
      }
    }
    return report;
  }

  probeLive().then((live) => {
    console.log(
      JSON.stringify(
        {
          envFilePresent: true,
          variables,
          gates: {
            stagingGasReady,
            publicVerificationReady: stagingGasReady,
            resendEmailReady: resendReady,
            firebaseAdminReady,
            adminCredentialPanelReady: stagingGasReady && firebaseAdminReady,
            upstashDistributedRateLimitReady: upstashConfigured,
          },
          ...(live ? { live } : {}),
        },
        null,
        2
      )
    );
  });
}
