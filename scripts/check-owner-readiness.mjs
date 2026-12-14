#!/usr/bin/env node
/**
 * Safe Redacted Owner Readiness Check for EI House Universal Credential Platform.
 * Never prints, logs, or exposes secret values — reports ONLY:
 *   CONFIGURED | PLACEHOLDER | NOT CONFIGURED | INVALID
 *
 * Usage:
 *   node scripts/check-owner-readiness.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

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
        },
      },
      null,
      2
    )
  );
}
