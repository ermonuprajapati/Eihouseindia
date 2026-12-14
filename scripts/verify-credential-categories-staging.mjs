#!/usr/bin/env node
/**
 * Controlled Staging Verification Runner — All 6 Non-Webinar Categories + Webinar Regression
 *
 * Preconditions:
 * - Reads Staging `GAS_CERT_VERIFY_URL` & `GAS_CERT_VERIFY_SECRET` from `.env.local` (never prints secrets).
 * - Fails closed before reserving any registry row if `COURSE` pre-flight `renderPdf` does not succeed
 *   (i.e. `EIH_NEUTRAL_TEMPLATE_ID` must already be configured and validated via `validateAndConfigureNeutralTemplate()`).
 * - Uses strictly synthetic `[TEST]` records; never sends emails; immediately revokes every test record.
 *
 * Usage:
 *   node scripts/verify-credential-categories-staging.mjs
 *   node scripts/verify-credential-categories-staging.mjs --preflight-only
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const repoDir = process.cwd();
const require = createRequire(import.meta.url);
const preflightOnly = process.argv.includes('--preflight-only');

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

function assertSafeStagingEnv(env) {
  const url = (env.GAS_CERT_VERIFY_URL || '').trim();
  const secret = (env.GAS_CERT_VERIFY_SECRET || '').trim();
  if (!url.startsWith('https://script.google.com/macros/s/') || !url.endsWith('/exec')) {
    throw new Error('GAS_CERT_VERIFY_URL must be an HTTPS Google Apps Script /exec deployment URL.');
  }
  if (!secret || secret.length < 16) {
    throw new Error('GAS_CERT_VERIFY_SECRET is missing or too short.');
  }
  return { url, secret };
}

async function postGas(url, payload, label) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: AbortSignal.timeout(45000),
    }).catch((err) => {
      if (attempt === 2) throw err;
      return null;
    });
    if (!res) continue;
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`${label}: Non-JSON response HTTP ${res.status}`);
    }
    return { status: res.status, json };
  }
  throw new Error(`${label}: Failed after retry`);
}

async function loadOptionalPdfAndQrDecoders() {
  const candidates = [
    path.join(repoDir, 'node_modules'),
    process.env.EIH_PDF_TOOLS_DIR ? path.join(process.env.EIH_PDF_TOOLS_DIR, 'node_modules') : '',
  ].filter(Boolean);

  for (const base of candidates) {
    const pdfjsEntry = path.join(base, 'pdfjs-dist/legacy/build/pdf.mjs');
    const jsqrEntry = path.join(base, 'jsqr/dist/jsQR.js');
    if (fs.existsSync(pdfjsEntry) && fs.existsSync(jsqrEntry)) {
      const pdfjs = await import(pathToFileURL(pdfjsEntry).href);
      const jsQRMod = await import(pathToFileURL(jsqrEntry).href);
      return { pdfjs, jsQR: jsQRMod.default || jsQRMod };
    }
  }
  return null;
}

function decodeImageDataToRgba(imgObj) {
  const { width, height, data, kind } = imgObj;
  const rgba = new Uint8ClampedArray(width * height * 4);
  if (kind === 3 || data.length === width * height * 4) {
    rgba.set(data);
    return rgba;
  }
  if (kind === 2 || data.length === width * height * 3) {
    for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
      rgba[j] = data[i];
      rgba[j + 1] = data[i + 1];
      rgba[j + 2] = data[i + 2];
      rgba[j + 3] = 255;
    }
    return rgba;
  }
  if (kind === 1) {
    const rowBytes = Math.ceil(width / 8);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const byte = data[y * rowBytes + (x >> 3)];
        const bit = (byte >> (7 - (x & 7))) & 1;
        const val = bit ? 255 : 0;
        const idx = (y * width + x) * 4;
        rgba[idx] = val;
        rgba[idx + 1] = val;
        rgba[idx + 2] = val;
        rgba[idx + 3] = 255;
      }
    }
    return rgba;
  }
  return null;
}

async function inspectRenderedPdf(pdfBuf, decoders) {
  const hasPdfHeader = pdfBuf.subarray(0, 5).toString('ascii') === '%PDF-';
  if (!decoders) {
    return {
      hasPdfHeader,
      bytes: pdfBuf.length,
      textJoined: null,
      decodedQrs: [],
      deepPdfInspection: false,
    };
  }

  const { pdfjs, jsQR } = decoders;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdfBuf), verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const textContent = await page.getTextContent();
  const textJoined = textContent.items
    .map((it) => (typeof it.str === 'string' ? it.str.trim() : ''))
    .filter(Boolean)
    .join(' | ');

  const opList = await page.getOperatorList();
  const imageNames = new Set();
  for (let i = 0; i < opList.fnArray.length; i += 1) {
    const fn = opList.fnArray[i];
    if (
      fn === pdfjs.OPS.paintImageXObject ||
      fn === pdfjs.OPS.paintJpegXObject ||
      fn === pdfjs.OPS.paintImageMaskXObject
    ) {
      const name = opList.argsArray[i]?.[0];
      if (typeof name === 'string') imageNames.add(name);
    }
  }

  const decodedQrs = [];
  for (const name of imageNames) {
    const imgObj = await new Promise((resolve) => page.objs.get(name, (obj) => resolve(obj)));
    if (!imgObj || !imgObj.width || !imgObj.height || !imgObj.data) continue;
    const rgba = decodeImageDataToRgba(imgObj);
    if (!rgba) continue;
    let decoded = jsQR(rgba, imgObj.width, imgObj.height, { inversionAttempts: 'attemptBoth' });
    if (!decoded) {
      const pad = 24;
      const pw = imgObj.width + pad * 2;
      const ph = imgObj.height + pad * 2;
      const padded = new Uint8ClampedArray(pw * ph * 4);
      padded.fill(255);
      for (let y = 0; y < imgObj.height; y += 1) {
        for (let x = 0; x < imgObj.width; x += 1) {
          const src = (y * imgObj.width + x) * 4;
          const dst = ((y + pad) * pw + (x + pad)) * 4;
          padded[dst] = rgba[src];
          padded[dst + 1] = rgba[src + 1];
          padded[dst + 2] = rgba[src + 2];
          padded[dst + 3] = rgba[src + 3];
        }
      }
      decoded = jsQR(padded, pw, ph, { inversionAttempts: 'attemptBoth' });
    }
    if (decoded?.data) {
      decodedQrs.push({ width: imgObj.width, height: imgObj.height, data: decoded.data });
    }
  }

  return {
    hasPdfHeader,
    bytes: pdfBuf.length,
    numPages: doc.numPages,
    textJoined,
    decodedQrs,
    deepPdfInspection: true,
  };
}

async function main() {
  const env = loadEnvLocal(path.join(repoDir, '.env.local'));
  const { url, secret } = assertSafeStagingEnv(env);
  const QRCode = require(path.join(repoDir, 'node_modules/qrcode'));
  const decoders = await loadOptionalPdfAndQrDecoders();

  const onePxPng =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  // 1. Pre-flight check before reserving any row
  const preflight = await postGas(
    url,
    {
      token: secret,
      action: 'renderPdf',
      certificateId: 'EIH-CRED-2026-PRECHK',
      qrPngBase64: onePxPng,
      templateKey: 'COURSE',
      fields: {
        category: 'COURSE',
        participantName: 'TEST PREFLIGHT',
        credentialTitle: '[TEST] Preflight Neutral Check',
        issueDate: '2026-12-14',
      },
    },
    'PREFLIGHT_COURSE'
  );

  if (preflight.json?.success !== true) {
    console.log(
      JSON.stringify(
        {
          readyForCategoryE2E: false,
          code: preflight.json?.code || preflight.json?.status || 'PREFLIGHT_FAILED',
          message:
            preflight.json?.message ||
            'Neutral template is not configured or failed validation cleanly.',
        },
        null,
        2
      )
    );
    process.exitCode = 2;
    return;
  }

  if (preflightOnly) {
    console.log(JSON.stringify({ readyForCategoryE2E: true, preflight: 'PASS' }, null, 2));
    return;
  }

  // 2. Execute controlled synthetic E2E across all 6 non-Webinar categories + Webinar regression
  const categories = ['COURSE', 'INTERNSHIP', 'WORKSHOP', 'TRAINING', 'ACHIEVEMENT', 'OTHER', 'WEBINAR'];
  const results = {};
  let allPassed = true;

  for (const category of categories) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const certificateId = `EIH-CRED-2026-${suffix}`;
    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const sourceKeyHash = crypto
      .createHash('sha256')
      .update(`${category}|SYNTHETIC-E2E-${suffix}|test-${category.toLowerCase()}-${suffix}@eihouseindia.invalid`)
      .digest('hex');
    const participantName = `TEST ${category} VERIFIER`;
    const credentialTitle = `[TEST] Staging ${category} Credential Check`;
    const issueDate = '2026-12-14';
    const dateText = '14 December 2026';
    const attendanceText = category === 'WEBINAR' ? '95%' : '';
    const permanentUrl = `https://eihouseindia.in/credentials/${rawToken}`;

    console.error(`[TRACE] Starting ${category} (${certificateId})...`);
    const reserveRes = await postGas(
      url,
      {
        token: secret,
        action: 'reserveCredential',
        sourceKeyHash,
        certificateId,
        tokenHash,
        category,
        credentialTitle,
        participantName,
        issueDate,
        issuerName: 'Engineering Innovation House (EI House)',
        forceRotate: false,
      },
      `RESERVE_${category}`
    );

    const qrBuf = await QRCode.toBuffer(permanentUrl, {
      type: 'png',
      width: 1024,
      margin: 4,
      errorCorrectionLevel: 'Q',
      color: { dark: '#0B1528', light: '#FFFFFF' },
    });

    const renderRes = await postGas(
      url,
      {
        token: secret,
        action: 'renderPdf',
        certificateId,
        templateKey: category,
        fields: {
          category,
          participantName,
          credentialTitle,
          certificateId,
          issueDate,
          dateText,
          attendanceText,
        },
        qrPngBase64: qrBuf.toString('base64'),
      },
      `RENDER_${category}`
    );

    let pdfCheck = { ok: false };
    if (renderRes.json?.success === true && typeof renderRes.json?.pdfBase64 === 'string') {
      const pdfBuf = Buffer.from(renderRes.json.pdfBase64, 'base64');
      const inspected = await inspectRenderedPdf(pdfBuf, decoders);
      const text = inspected.textJoined || '';
      const hasStaticWebinarLeak =
        category !== 'WEBINAR' && /\bWEBINAR\b|VERIFIED\s+ATTENDANCE/i.test(text);
      const hasDisplayDate = text.includes(dateText);
      const hasWebinarAttendance = category !== 'WEBINAR' || text.includes('95%');
      pdfCheck = {
        ok:
          inspected.hasPdfHeader &&
          (!inspected.deepPdfInspection ||
            (text.includes(participantName) &&
              text.includes(credentialTitle) &&
              text.includes(certificateId) &&
              text.includes(issueDate) &&
              hasDisplayDate &&
              hasWebinarAttendance &&
              !hasStaticWebinarLeak &&
              inspected.decodedQrs.some((q) => q.data === permanentUrl))),
        bytes: inspected.bytes,
        deepPdfInspection: inspected.deepPdfInspection,
        hasDisplayDate,
        hasWebinarAttendance,
        hasStaticWebinarLeak,
        qrMatch: inspected.decodedQrs.some((q) => q.data === permanentUrl),
      };
    }

    const allowedVerifyKeys = new Set([
      'success',
      'valid',
      'status',
      'certificateId',
      'category',
      'credentialTitle',
      'webinarTitle',
      'participantName',
      'issueDate',
      'issuerName',
    ]);
    const verifyValidRes = await postGas(
      url,
      { token: secret, action: 'verify', credentialTokenHash: tokenHash },
      `VERIFY_VALID_${category}`
    );
    const hasDisallowedVerifyKeys = Object.keys(verifyValidRes.json || {}).some(
      (k) => !allowedVerifyKeys.has(k)
    );
    const statusValidRes = await postGas(
      url,
      { token: secret, action: 'checkCredentialStatus', certificateId },
      `STATUS_VALID_${category}`
    );

    // Revoke synthetic record immediately and verify lockout
    const revokeRes = await postGas(
      url,
      {
        token: secret,
        action: 'revokeCredential',
        certificateId,
        reason: `Automated ${category} staging test cleanup`,
      },
      `REVOKE_${category}`
    );
    const verifyRevokedRes = await postGas(
      url,
      { token: secret, action: 'verify', credentialTokenHash: tokenHash },
      `VERIFY_REVOKED_${category}`
    );
    const statusRevokedRes = await postGas(
      url,
      { token: secret, action: 'checkCredentialStatus', certificateId },
      `STATUS_REVOKED_${category}`
    );
    const renderRevokedRes = await postGas(
      url,
      {
        token: secret,
        action: 'renderPdf',
        certificateId,
        qrPngBase64: onePxPng,
        templateKey: category,
        fields: { category, participantName, credentialTitle, issueDate },
      },
      `RENDER_REVOKED_${category}`
    );
    const markSentRevokedRes = await postGas(
      url,
      { token: secret, action: 'markDeliveryStatus', certificateId, deliveryState: 'SENT' },
      `MARK_REVOKED_${category}`
    );
    const reserveRevokedRes = await postGas(
      url,
      {
        token: secret,
        action: 'reserveCredential',
        sourceKeyHash,
        certificateId,
        tokenHash,
        category,
        credentialTitle,
        participantName,
        issueDate,
        forceRotate: true,
      },
      `RESERVE_REVOKED_${category}`
    );

    const passed =
      reserveRes.json?.success === true &&
      pdfCheck.ok &&
      verifyValidRes.json?.status === 'VALID' &&
      verifyValidRes.json?.valid === true &&
      verifyValidRes.json?.category === category &&
      verifyValidRes.json?.issueDate === issueDate &&
      !hasDisallowedVerifyKeys &&
      statusValidRes.json?.status === 'VALID' &&
      revokeRes.json?.status === 'REVOKED' &&
      verifyRevokedRes.json?.status === 'REVOKED' &&
      verifyRevokedRes.json?.valid === false &&
      !('revocationReason' in (verifyRevokedRes.json || {})) &&
      statusRevokedRes.json?.status === 'REVOKED' &&
      statusRevokedRes.json?.deliveryState === 'ABORTED_REVOKED' &&
      renderRevokedRes.json?.code === 'REVOKED' &&
      markSentRevokedRes.json?.code === 'REVOKED' &&
      reserveRevokedRes.json?.status === 'REVOKED';

    if (!passed) allPassed = false;
    results[category] = {
      passed,
      certificateId,
      pdfCheck,
      validStatus: verifyValidRes.json?.status,
      validIssueDate: verifyValidRes.json?.issueDate,
      hasDisallowedVerifyKeys,
      revokedStatus: verifyRevokedRes.json?.status,
      postRevokePdfBlocked: renderRevokedRes.json?.code === 'REVOKED',
      postRevokeMarkBlocked: markSentRevokedRes.json?.code === 'REVOKED',
      postRevokeReissueBlocked: reserveRevokedRes.json?.status === 'REVOKED',
    };
  }

  console.log(JSON.stringify({ allPassed, categories: results }, null, 2));
  if (!allPassed) process.exitCode = 1;
}

main().catch((err) => {
  console.error('Runner error:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
