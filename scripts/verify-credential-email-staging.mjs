#!/usr/bin/env node
/**
 * Controlled Single-Recipient Credential Email E2E Verification Script
 *
 * Strict Safety Rules:
 * - Refuses to send ANY email without explicit `--authorize-owner-send` flag.
 * - Strictly locked to owner-controlled test recipient `eihouseindia@gmail.com`.
 * - Rejects empty or placeholder Resend API keys (`re_YOUR_*`); never prints keys or raw tokens.
 * - Reserves ONE synthetic `[TEST]` COURSE credential against Staging V6, renders PDF + QR,
 *   sends 1 email with PDF attachment, marks SENT, verifies VALID, revokes immediately,
 *   and verifies post-revocation delivery lock.
 *
 * Usage:
 *   node scripts/verify-credential-email-staging.mjs                  (safe preflight only — sends NO email)
 *   node scripts/verify-credential-email-staging.mjs --authorize-owner-send
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const repoDir = process.cwd();
const require = createRequire(import.meta.url);
const AUTHORIZED_TEST_RECIPIENT = 'eihouseindia@gmail.com';
const authorizeSend = process.argv.includes('--authorize-owner-send');

function loadProductionBuildCredentialEmailPayload() {
  const ts = require(path.join(repoDir, 'node_modules/typescript'));
  const cache = new Map();

  function resolveAliasPath(specifier) {
    if (specifier.startsWith('@/')) {
      const base = path.join(repoDir, 'src', specifier.slice(2));
      if (fs.existsSync(base + '.ts')) return base + '.ts';
      if (fs.existsSync(base + '.tsx')) return base + '.tsx';
      if (fs.existsSync(path.join(base, 'index.ts'))) return path.join(base, 'index.ts');
    }
    return null;
  }

  function loadTsModule(filePath) {
    if (cache.has(filePath)) return cache.get(filePath).exports;
    const source = fs.readFileSync(filePath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
      fileName: filePath,
    }).outputText;

    const mod = { exports: {} };
    cache.set(filePath, mod);

    const localRequire = (spec) => {
      if (spec === 'server-only') return {};
      const aliasTarget = resolveAliasPath(spec);
      if (aliasTarget) return loadTsModule(aliasTarget);
      if (spec.startsWith('./') || spec.startsWith('../')) {
        const rel = path.resolve(path.dirname(filePath), spec);
        if (fs.existsSync(rel + '.ts')) return loadTsModule(rel + '.ts');
        if (fs.existsSync(rel)) return require(rel);
      }
      return require(spec);
    };

    const fn = vm.runInThisContext(
      `(function(exports, require, module, __filename, __dirname) {\n${transpiled}\n})`,
      { filename: filePath }
    );
    fn(mod.exports, localRequire, mod, filePath, path.dirname(filePath));
    return mod.exports;
  }

  const emailMod = loadTsModule(path.join(repoDir, 'src/modules/certificates/credential-email.ts'));
  if (typeof emailMod.buildCredentialIssuedEmailPayload !== 'function') {
    throw new Error('Failed to load buildCredentialIssuedEmailPayload from production template.');
  }
  return emailMod.buildCredentialIssuedEmailPayload;
}

function loadEnvLocal(envPath) {
  if (!fs.existsSync(envPath)) {
    throw new Error(`Missing .env.local at ${envPath}`);
  }
  const env = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[m[1]] = val;
  }
  return env;
}

function isPlaceholderKey(val) {
  const trimmed = (val || '').trim();
  return !trimmed || trimmed === 're_YOUR_RESEND_API_KEY' || trimmed.startsWith('re_YOUR_');
}

function resolveResendKey(env) {
  for (const raw of [env.EMAIL_PROVIDER_API_KEY, env.RESEND_API_MAIN, env.RESEND_API_KEY]) {
    if (!isPlaceholderKey(raw)) return raw.trim();
  }
  return null;
}

async function postGas(url, payload, label, timeoutMs = 45000, maxAttempts = 1) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const json = await res.json().catch(() => null);
      if (!json) throw new Error(`${label}: Invalid non-JSON GAS response (HTTP ${res.status})`);
      return { status: res.status, json };
    } catch (err) {
      if (attempt >= maxAttempts) throw err;
    }
  }
  throw new Error(`${label}: Unreachable`);
}

async function main() {
  const env = loadEnvLocal(path.join(repoDir, '.env.local'));
  const gasUrl = (env.GAS_CERT_VERIFY_URL || '').trim();
  const gasSecret = (env.GAS_CERT_VERIFY_SECRET || '').trim();
  const resendKey = resolveResendKey(env);
  const fromAddress =
    (env.MAIL_FROM || env.RESEND_FROM_EMAIL || 'Engineering Innovation House <info@eihouseindia.in>').trim();

  if (!gasUrl.startsWith('https://script.google.com/macros/s/') || !gasUrl.endsWith('/exec') || gasSecret.length < 16) {
    throw new Error('Staging GAS_CERT_VERIFY_URL or GAS_CERT_VERIFY_SECRET is missing or invalid.');
  }

  if (!resendKey) {
    console.log(
      JSON.stringify(
        {
          ready: false,
          authorized: authorizeSend,
          recipient: AUTHORIZED_TEST_RECIPIENT,
          from: fromAddress,
          code: 'RESEND_API_KEY_NOT_CONFIGURED',
          message:
            'Real RESEND_API_KEY is missing or still a placeholder in .env.local. Live email E2E is BLOCKED; no email sent.',
        },
        null,
        2
      )
    );
    process.exitCode = 2;
    return;
  }

  const buildCredentialIssuedEmailPayload = loadProductionBuildCredentialEmailPayload();

  if (!authorizeSend) {
    const samplePayload = buildCredentialIssuedEmailPayload({
      to: AUTHORIZED_TEST_RECIPIENT,
      credential: {
        success: true,
        valid: true,
        status: 'VALID',
        certificateId: 'EIH-CRED-2026-PREFLT',
        category: 'COURSE',
        credentialTitle: '[TEST] Preflight Template Check',
        webinarTitle: '[TEST] Preflight Template Check',
        participantName: 'OWNER EMAIL VERIFIER',
        issueDate: '2026-12-16',
        issuerName: 'Engineering Innovation House (EI House)',
        issuedAt: null,
        revokedAt: null,
      },
      credentialUrl: 'https://eihouseindia.in/credentials/preflight_preview_token',
      pdfFileName: 'EIH-CRED-2026-PREFLT.pdf',
    });
    if (!samplePayload.html.includes('eihouseindia.in/images/logo.png') || !samplePayload.text) {
      throw new Error('Production email template validation failed during preflight.');
    }
    console.log(
      JSON.stringify(
        {
          ready: true,
          authorized: false,
          recipient: AUTHORIZED_TEST_RECIPIENT,
          from: fromAddress,
          templateSubject: samplePayload.subject,
          message:
            'Resend configuration is ready, but --authorize-owner-send was not passed. Re-run with --authorize-owner-send after explicit owner confirmation to send 1 synthetic test email.',
        },
        null,
        2
      )
    );
    return;
  }

  const recipientArgIndex = process.argv.findIndex((a) => a.startsWith('--to='));
  const recipient =
    recipientArgIndex !== -1 ? process.argv[recipientArgIndex].slice(5).trim().toLowerCase() : AUTHORIZED_TEST_RECIPIENT;
  if (recipient !== AUTHORIZED_TEST_RECIPIENT) {
    throw new Error(`Safety lock: email test strictly restricted to ${AUTHORIZED_TEST_RECIPIENT}`);
  }

  const QRCode = require(path.join(repoDir, 'node_modules/qrcode'));
  const { Resend } = require(path.join(repoDir, 'node_modules/resend'));
  const resend = new Resend(resendKey);

  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const certificateId = `EIH-CRED-2026-${suffix}`;
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const sourceKeyHash = crypto
    .createHash('sha256')
    .update(`COURSE|OWNER-EMAIL-E2E-${suffix}|${AUTHORIZED_TEST_RECIPIENT}`)
    .digest('hex');
  const permanentUrl = `https://eihouseindia.in/credentials/${rawToken}`;

  const reserve = await postGas(
    gasUrl,
    {
      token: gasSecret,
      action: 'reserveCredential',
      sourceKeyHash,
      certificateId,
      tokenHash,
      category: 'COURSE',
      credentialTitle: '[TEST] Controlled Owner Email Verification Course',
      participantName: 'OWNER EMAIL VERIFIER',
      issueDate: '2026-12-14',
      issuerName: 'Engineering Innovation House (EI House)',
      forceRotate: false,
    },
    'RESERVE_EMAIL_TEST'
  );
  if (!reserve.json?.success) {
    throw new Error(`reserveCredential failed: ${reserve.json?.message || 'unknown error'}`);
  }

  let revokedCleanly = false;
  try {
    const qrBuf = await QRCode.toBuffer(permanentUrl, {
      type: 'png',
      width: 1024,
      margin: 4,
      errorCorrectionLevel: 'Q',
      color: { dark: '#0B1528', light: '#FFFFFF' },
    });

    const render = await postGas(
      gasUrl,
      {
        token: gasSecret,
        action: 'renderPdf',
        certificateId,
        templateKey: 'COURSE',
        fields: {
          category: 'COURSE',
          participantName: 'OWNER EMAIL VERIFIER',
          credentialTitle: '[TEST] Controlled Owner Email Verification Course',
          certificateId,
          issueDate: '2026-12-14',
          dateText: '14 December 2026',
          attendanceText: '',
        },
        qrPngBase64: qrBuf.toString('base64'),
      },
      'RENDER_EMAIL_TEST',
      90000,
      2
    );
    if (!render.json?.success || typeof render.json?.pdfBase64 !== 'string') {
      throw new Error(`renderPdf failed: ${render.json?.code || render.json?.message}`);
    }

    const pdfBuf = Buffer.from(render.json.pdfBase64, 'base64');
    const preStatus = await postGas(
      gasUrl,
      { token: gasSecret, action: 'checkCredentialStatus', certificateId },
      'PRE_EMAIL_STATUS'
    );
    if (preStatus.json?.status !== 'VALID') {
      throw new Error(`Unexpected pre-email status: ${preStatus.json?.status}`);
    }

    const { subject, html, text } = buildCredentialIssuedEmailPayload({
      to: AUTHORIZED_TEST_RECIPIENT,
      credential: {
        success: true,
        valid: true,
        status: 'VALID',
        certificateId,
        category: 'COURSE',
        credentialTitle: '[TEST] Controlled Owner Email Verification Course',
        webinarTitle: '[TEST] Controlled Owner Email Verification Course',
        participantName: 'OWNER EMAIL VERIFIER',
        issueDate: '2026-12-16',
        issuerName: 'Engineering Innovation House (EI House)',
        issuedAt: null,
        revokedAt: null,
      },
      credentialUrl: permanentUrl,
      pdfBuffer: pdfBuf,
      pdfFileName: `${certificateId}.pdf`,
    });

    const emailRes = await resend.emails.send({
      from: fromAddress,
      to: AUTHORIZED_TEST_RECIPIENT,
      replyTo: 'info@eihouseindia.in',
      subject: `[TEST] ${subject}`,
      html,
      text,
      attachments: [{ filename: `${certificateId}.pdf`, content: pdfBuf }],
    });

    if (emailRes.error) {
      await postGas(
        gasUrl,
        {
          token: gasSecret,
          action: 'markDeliveryStatus',
          certificateId,
          deliveryState: 'EMAIL_FAILED',
          errorCode: 'EMAIL_DISPATCH_ERROR',
        },
        'MARK_EMAIL_FAILED'
      );
      throw new Error(`Resend API error: ${emailRes.error.message}`);
    }

    const markSent = await postGas(
      gasUrl,
      { token: gasSecret, action: 'markDeliveryStatus', certificateId, deliveryState: 'SENT' },
      'MARK_SENT'
    );
    const verifyValid = await postGas(
      gasUrl,
      { token: gasSecret, action: 'verify', credentialTokenHash: tokenHash },
      'VERIFY_VALID'
    );
    const revoke = await postGas(
      gasUrl,
      {
        token: gasSecret,
        action: 'revokeCredential',
        certificateId,
        reason: 'Controlled owner email E2E test cleanup',
      },
      'REVOKE_EMAIL_TEST'
    );
    revokedCleanly = revoke.json?.success === true;
    const markPostRevoke = await postGas(
      gasUrl,
      { token: gasSecret, action: 'markDeliveryStatus', certificateId, deliveryState: 'SENT' },
      'MARK_POST_REVOKE'
    );

    console.log(
      JSON.stringify(
        {
          success: true,
          certificateId,
          recipient: AUTHORIZED_TEST_RECIPIENT,
          from: fromAddress,
          resendMessageId: emailRes.data?.id || null,
          pdfBytes: pdfBuf.length,
          markSentOk: markSent.json?.success === true,
          preRevokeStatus: verifyValid.json?.status,
          revokeStatus: revoke.json?.status,
          postRevokeDeliveryBlocked: markPostRevoke.json?.code === 'REVOKED',
        },
        null,
        2
      )
    );
  } finally {
    if (!revokedCleanly) {
      await postGas(
        gasUrl,
        {
          token: gasSecret,
          action: 'revokeCredential',
          certificateId,
          reason: 'Cleanup after interrupted email E2E run',
        },
        'REVOKE_EMAIL_FALLBACK_CLEANUP',
        45000,
        2
      ).catch(() => undefined);
    }
  }
}

main().catch((err) => {
  console.error('Email E2E error:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
