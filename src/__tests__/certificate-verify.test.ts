import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { NextRequest } from 'next/server';

vi.mock('server-only', () => ({}));

vi.mock('@/components/layout/SiteHeader', () => ({
  SiteHeader: () => React.createElement('header', null, 'MockSiteHeader'),
}));
vi.mock('@/components/layout/SiteFooter', () => ({
  SiteFooter: () => React.createElement('footer', null, 'MockSiteFooter'),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('verify=EIH-PCB-20261212-0001'),
  usePathname: () => '/learn',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
import { middleware } from '@/middleware';
import {
  checkDistributedRateLimit,
  isDistributedRateLimitConfigured,
  resetRateLimitStore,
} from '@/lib/rate-limit';
import { redactCredentialUrl, isSuppressedAnalyticsUrl } from '@/components/analytics/SafeAnalytics';
import {
  CERTIFICATE_VERIFY_ALLOWED_KEYS,
  computeSourceKeyHash,
  DEFAULT_ISSUER_NAME,
  extractVerificationToken,
  generateUniversalCredentialId,
  generateVerificationToken,
  hashVerificationToken,
  isAllowedGasVerifyUrl,
  isTrustedGasResponseUrl,
  isValidCertificateId,
  isValidVerificationToken,
  normalizeCertificateId,
  sanitizeCertificateVerificationResponse,
  verifyCredentialByToken,
} from '@/modules/certificates/certificate-verify';
import {
  buildCredentialCaptions,
  buildSocialShareUrls,
} from '@/modules/certificates/credential-sharing';
import * as accessControl from '@/lib/access-control';
import { isFirebaseAdminConfigured } from '@/config/firebase-admin';
import { resolveResendApiKey } from '@/lib/server-secrets';
import {
  buildPermanentCredentialUrl,
  generateCredentialQrPngBuffer,
  getEligibleCandidates,
  issueUniversalCredential,
  listCredentialStatuses,
  retryCredentialSentStatusUpdate,
  revokeCredentialById,
} from '@/modules/certificates/credential-issuer';
import * as credentialEmail from '@/modules/certificates/credential-email';
import { buildCredentialIssuedEmailPayload } from '@/modules/certificates/credential-email';
import { POST as verifyCertificatePost } from '@/app/api/certificates/verify/route';
import {
  GET as adminCredentialsGet,
  maxDuration as adminCredentialsMaxDuration,
  POST as adminCredentialsPost,
} from '@/app/api/admin/credentials/route';
import BrandedCredentialPage, { generateMetadata } from '@/app/credentials/[token]/page';
import { CredentialVerificationSection } from '@/components/learn/CredentialVerificationSection';
import { CredentialSharePanel } from '@/components/credentials/CredentialSharePanel';

const SAMPLE_GAS_URL =
  'https://script.google.com/macros/s/AKfycbzOnU4W8i5bBneIZbgjXLSsHVuus9jlxTlrwT-fXhws5JPpS_dSrpy0Ay4cWO-zemd09g/exec';

// Canonical 32-byte base64url token (43rd char '4' has zeroed trailing padding bits)
const SAMPLE_RAW_TOKEN = 'x9K7mP2qR8vL4nW6yZ1cB5fH3jD0sA9gT2uE8wQ4rY4';
const NON_CANONICAL_TRAILING_BIT_TOKEN = 'x9K7mP2qR8vL4nW6yZ1cB5fH3jD0sA9gT2uE8wQ4rY6';

describe('Universal Credential ID, 256-Bit Token & Sanitization', () => {
  it('supports both Universal (EIH-CRED-YYYY-XXXXXX) and Legacy (EIH-PCB-YYYYMMDD-####) IDs', () => {
    expect(isValidCertificateId('EIH-CRED-2026-8F4K2P')).toBe(true);
    expect(isValidCertificateId('EIH-PCB-20261212-0001')).toBe(true);
    expect(isValidCertificateId('EIH-PCB-20240229-9999')).toBe(true);

    expect(normalizeCertificateId('  eih-cred-2026-ab12cd  ')).toBe('EIH-CRED-2026-AB12CD');
    expect(isValidCertificateId('EIH-PCB-20250229-0001')).toBe(false);
    expect(isValidCertificateId('EIH-CRED-2026-SHORT')).toBe(false);
    expect(isValidCertificateId('EIH-IOT-20261212-0001')).toBe(false);

    const generated = generateUniversalCredentialId(2026);
    expect(isValidCertificateId(generated)).toBe(true);
    expect(generated.startsWith('EIH-CRED-2026-')).toBe(true);
  });

  it('generates 256-bit CSPRNG tokens via Node crypto and validates canonical 32-byte encodings', () => {
    const tokenA = generateVerificationToken();
    const tokenB = generateVerificationToken();
    expect(tokenA).not.toBe(tokenB);
    expect(isValidVerificationToken(tokenA)).toBe(true);
    expect(tokenA).toHaveLength(43);
    expect(Buffer.from(tokenA, 'base64url')).toHaveLength(32);
    expect(Buffer.from(tokenA, 'base64url').toString('base64url')).toBe(tokenA);

    // Reject non-canonical trailing-bit 43-char base64url variants
    expect(isValidVerificationToken(NON_CANONICAL_TRAILING_BIT_TOKEN)).toBe(false);
    expect(isValidVerificationToken('x9K7mP2qR8vL4nW6yZ1cB5fH3jD0sA9gT2uE8wQ4rYZ')).toBe(false);
    expect(isValidVerificationToken('x9K7mP2qR8vL4nW6yZ1cB5fH3jD0sA9gT2uE8wQ4rY=')).toBe(false);
    expect(isValidVerificationToken('short-token')).toBe(false);

    // Preserve legacy 64-char hex format (32 bytes)
    const hexToken = crypto.randomBytes(32).toString('hex');
    expect(isValidVerificationToken(hexToken)).toBe(true);
    expect(isValidVerificationToken(hexToken.slice(0, 62))).toBe(false);

    const hashA = hashVerificationToken(tokenA);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
    expect(hashA).not.toContain(tokenA);
  });

  it('extracts tokens from trusted EI House URLs/raw tokens while rejecting external, malformed URLs, and IDs alone', () => {
    expect(extractVerificationToken(SAMPLE_RAW_TOKEN)).toBe(SAMPLE_RAW_TOKEN);
    expect(
      extractVerificationToken(`https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`)
    ).toBe(SAMPLE_RAW_TOKEN);
    expect(
      extractVerificationToken(`https://www.eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`)
    ).toBe(SAMPLE_RAW_TOKEN);
    expect(
      extractVerificationToken(`https://eihouseindia.in/learn?verify=${SAMPLE_RAW_TOKEN}`)
    ).toBe(SAMPLE_RAW_TOKEN);

    // Reject external domains, non-HTTPS, protocol-relative, malformed URLs, and ID-only inputs
    expect(
      extractVerificationToken(`https://evil.example.com/credentials/${SAMPLE_RAW_TOKEN}`)
    ).toBeNull();
    expect(
      extractVerificationToken(`http://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`)
    ).toBeNull();
    expect(
      extractVerificationToken(`//evil.example.com/credentials/${SAMPLE_RAW_TOKEN}`)
    ).toBeNull();
    expect(extractVerificationToken('https://[malformed/credentials/abc')).toBeNull();
    expect(extractVerificationToken(`https://eihouseindia.in/credentials/${NON_CANONICAL_TRAILING_BIT_TOKEN}`)).toBeNull();

    expect(extractVerificationToken('EIH-CRED-2026-8F4K2P')).toBeNull();
    expect(extractVerificationToken('EIH-PCB-20261212-0001')).toBeNull();
    expect(
      extractVerificationToken('https://eihouseindia.in/learn?verify=EIH-PCB-20261212-0001')
    ).toBeNull();
  });

  it('strips all private fields and maps categories & backward-compatible webinarTitle', () => {
    const sanitized = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-CRED-2026-9M3K7P',
      category: 'COURSE',
      credentialTitle: 'Embedded Systems & RTOS',
      participantName: 'Aarav Sharma',
      issueDate: '2026-12-12',
      email: 'aarav@example.com',
      registrationId: 'REG-998877',
      pdfLink: 'https://drive.google.com/file/d/secret/view',
      emailLogs: ['Sent'],
      tokenHash: 'abcd1234',
      revocationReason: 'internal',
    });

    expect(Object.keys(sanitized).sort()).toEqual([...CERTIFICATE_VERIFY_ALLOWED_KEYS].sort());
    expect(sanitized).toEqual({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-CRED-2026-9M3K7P',
      category: 'COURSE',
      credentialTitle: 'Embedded Systems & RTOS',
      webinarTitle: null,
      participantName: 'Aarav Sharma',
      issueDate: '2026-12-12',
      issuerName: 'Engineering Innovation House (EI House)',
    });
    expect(sanitized).not.toHaveProperty('email');
    expect(sanitized).not.toHaveProperty('pdfLink');
    expect(sanitized).not.toHaveProperty('tokenHash');

    // Legacy webinar compatibility
    const legacyWebinar = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-PCB-20261212-0001',
      webinarTitle: 'Multi-Layer PCB Design',
      participantName: 'Priya Verma',
      issueDate: '2026-12-12',
    });
    expect(legacyWebinar.category).toBe('WEBINAR');
    expect(legacyWebinar.credentialTitle).toBe('Multi-Layer PCB Design');
    expect(legacyWebinar.webinarTitle).toBe('Multi-Layer PCB Design');
  });

  it('scrubs ALL holder/title/date/ID fields on INVALID and forces valid=false on REVOKED', () => {
    const invalidRes = sanitizeCertificateVerificationResponse({
      success: true,
      valid: false,
      status: 'INVALID',
      certificateId: 'EIH-CRED-2026-9M3K7P',
      participantName: 'Should Not Leak',
      credentialTitle: 'Should Not Leak',
      issueDate: '2026-12-12',
    });
    expect(invalidRes).toEqual({
      success: true,
      valid: false,
      status: 'INVALID',
      certificateId: null,
      category: null,
      credentialTitle: null,
      webinarTitle: null,
      participantName: null,
      issueDate: null,
      issuerName: null,
    });

    const revokedRes = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true, // Even if upstream erroneously sets true
      status: 'REVOKED',
      certificateId: 'EIH-CRED-2026-9M3K7P',
      category: 'INTERNSHIP',
      credentialTitle: 'Hardware R&D Internship',
      participantName: 'Aarav Sharma',
      issueDate: '2026-12-12',
    });
    expect(revokedRes.valid).toBe(false);
    expect(revokedRes.status).toBe('REVOKED');
  });

  it('validates GAS URL strictly', () => {
    expect(isAllowedGasVerifyUrl(SAMPLE_GAS_URL)).toBe(true);
    expect(isAllowedGasVerifyUrl('http://script.google.com/macros/s/abc/exec')).toBe(false);
    expect(isAllowedGasVerifyUrl('https://evil.example.com/macros/s/abc/exec')).toBe(false);
  });
});

describe('POST /api/certificates/verify & Privacy Protections', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimitStore();
    process.env = {
      ...originalEnv,
      GAS_CERT_VERIFY_URL: SAMPLE_GAS_URL,
      GAS_CERT_VERIFY_SECRET: 'super-secret-gas-api-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('enforces no-referrer, noindex, and no-store headers on /credentials/[token]', () => {
    const credMw = middleware(
      new NextRequest(`https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`, { method: 'GET' })
    );
    expect(credMw.headers.get('Referrer-Policy')).toBe('no-referrer');
    expect(credMw.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(credMw.headers.get('Cache-Control')).toContain('no-store');
  });

  it('redacts /credentials/* and query tokens in analytics helper', () => {
    expect(redactCredentialUrl(`https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`)).toBe(
      'https://eihouseindia.in/credentials/[redacted]'
    );
    expect(redactCredentialUrl(`https://eihouseindia.in/learn?verify=${SAMPLE_RAW_TOKEN}`)).toBe(
      'https://eihouseindia.in/learn'
    );
  });

  it('rejects ID-only verification requests with 400 and never calls GAS', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;

    const idOnlyReq = new Request('http://localhost:3000/api/certificates/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ certificateId: 'EIH-CRED-2026-8F4K2P' }),
    });
    const res = await verifyCertificatePost(idOnlyReq);
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('hashes verification token with SHA-256 before forwarding to GAS (never sends raw token)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-8F4K2P',
          category: 'WORKSHOP',
          credentialTitle: 'STM32 Bare-Metal Workshop',
          participantName: 'Priya Verma',
          issueDate: '2026-12-12',
          email: 'priya@private.com',
          pdfLink: 'https://drive.google.com/secret.pdf',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    global.fetch = fetchMock as typeof fetch;

    const req = new Request('http://localhost:3000/api/certificates/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
    });

    const res = await verifyCertificatePost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');

    const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sentBody.token).toBe('super-secret-gas-api-key');
    expect(sentBody.action).toBe('verify');
    expect(sentBody.credentialTokenHash).toBe(hashVerificationToken(SAMPLE_RAW_TOKEN));
    expect(JSON.stringify(sentBody)).not.toContain(SAMPLE_RAW_TOKEN);

    const data = await res.json();
    expect(Object.keys(data).sort()).toEqual([...CERTIFICATE_VERIFY_ALLOWED_KEYS].sort());
    expect(data.valid).toBe(true);
    expect(data.status).toBe('VALID');
  });

  it('rejects non-JSON HTML responses from GAS with 502 and timeouts with 504', async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response('<html>Sign in</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      })
    ) as typeof fetch;

    const htmlRes = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.12' },
        body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
      })
    );
    expect(htmlRes.status).toBe(502);

    const abortErr = new Error('Timeout');
    abortErr.name = 'AbortError';
    global.fetch = vi.fn().mockRejectedValue(abortErr) as typeof fetch;

    const timeoutRes = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.13' },
        body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
      })
    );
    expect(timeoutRes.status).toBe(504);

    // Missing Content-Type header must not be silently accepted
    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, valid: true, status: 'VALID' }), {
        status: 200,
      })
    ) as typeof fetch;

    const missingCtRes = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.14' },
        body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
      })
    );
    expect(missingCtRes.status).toBe(502);

    // Cold-start retry recovers cleanly when first AbortError is followed by valid GAS response
    const retryMock = vi
      .fn()
      .mockRejectedValueOnce(abortErr)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            valid: false,
            status: 'INVALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    global.fetch = retryMock as typeof fetch;

    const recoveredRes = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.141' },
        body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
      })
    );
    expect(recoveredRes.status).toBe(200);
    expect(retryMock).toHaveBeenCalledTimes(2);
    const recoveredBody = await recoveredRes.json();
    expect(recoveredBody.status).toBe('INVALID');
  });

  it('accepts complete trusted credential URLs in POST /api/certificates/verify while rejecting external/malformed URLs and client tokenHash', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-8F4K2P',
          category: 'COURSE',
          credentialTitle: 'Embedded Systems',
          participantName: 'Priya Verma',
          issueDate: '2026-12-12',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    global.fetch = fetchMock as typeof fetch;

    const urlRes = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.15' },
        body: JSON.stringify({
          token: `https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`,
          tokenHash: 'attacker-supplied-hash',
        }),
      })
    );
    expect(urlRes.status).toBe(200);
    const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(sentBody.credentialTokenHash).toBe(hashVerificationToken(SAMPLE_RAW_TOKEN));
    expect(sentBody.credentialTokenHash).not.toBe('attacker-supplied-hash');
    expect(JSON.stringify(sentBody)).not.toContain(SAMPLE_RAW_TOKEN);

    // Reject external URL, malformed URL, non-canonical token, and tokenHash-only payload
    const badInputs = [
      { token: `https://evil.example.com/credentials/${SAMPLE_RAW_TOKEN}` },
      { token: 'https://[invalid-url/credentials/abc' },
      { token: NON_CANONICAL_TRAILING_BIT_TOKEN },
      { tokenHash: hashVerificationToken(SAMPLE_RAW_TOKEN) },
    ];
    for (const [idx, payload] of badInputs.entries()) {
      const badRes = await verifyCertificatePost(
        new Request('http://localhost:3000/api/certificates/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `203.0.113.${20 + idx}` },
          body: JSON.stringify(payload),
        })
      );
      expect(badRes.status).toBe(400);
      const errBody = await badRes.text();
      expect(errBody).not.toContain(SAMPLE_RAW_TOKEN);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('enforces IP rate limit (429 + Retry-After) after 20 requests/minute', async () => {
    global.fetch = vi.fn().mockImplementation(async () =>
      new Response(
        JSON.stringify({ success: true, valid: false, status: 'INVALID' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    for (let i = 0; i < 20; i += 1) {
      const res = await verifyCertificatePost(
        new Request('http://localhost:3000/api/certificates/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.99' },
          body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
        })
      );
      expect(res.status).toBe(200);
    }

    const blocked = await verifyCertificatePost(
      new Request('http://localhost:3000/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.99' },
        body: JSON.stringify({ token: SAMPLE_RAW_TOKEN }),
      })
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
  });

  it('blocks unauthenticated POST /api/admin/credentials with 401', async () => {
    const mwRes = middleware(
      new NextRequest('https://eihouseindia.in/api/admin/credentials', { method: 'POST' })
    );
    expect(mwRes.status).toBe(401);

    const routeRes = await adminCredentialsPost(
      new Request('http://localhost:3000/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke', certificateId: 'EIH-CRED-2026-8F4K2P', reason: 'test' }),
      })
    );
    expect(routeRes.status).toBe(401);
  });
});

describe('QR Generation, Issuance Recovery, Sharing & Branded Page Metadata', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = {
      ...originalEnv,
      GAS_CERT_VERIFY_URL: SAMPLE_GAS_URL,
      GAS_CERT_VERIFY_SECRET: 'super-secret-gas-api-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('generates a valid 1024x1024 PNG QR buffer and sharing/email payloads', async () => {
    const credUrl = `https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`;
    const png = await generateCredentialQrPngBuffer(credUrl);
    // PNG magic bytes 89 50 4E 47
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');

    const credential = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-CRED-2026-4H9N2X',
      category: 'TRAINING',
      credentialTitle: '45-Day Embedded Systems Training',
      participantName: 'Rohan Kumar',
      issueDate: '2026-12-12',
    });

    const shareUrls = buildSocialShareUrls(credential, credUrl);
    expect(shareUrls.linkedInAddToProfileUrl).toContain('startTask=CERTIFICATION_NAME');
    expect(shareUrls.linkedInAddToProfileUrl).toContain('issueYear=2026');
    expect(shareUrls.linkedInAddToProfileUrl).toContain('issueMonth=12');
    expect(shareUrls.whatsAppShareUrl).toContain('https://wa.me/?text=');
    expect(shareUrls.facebookShareUrl).toContain('facebook.com/sharer');

    const captions = buildCredentialCaptions(credential, credUrl);
    expect(captions).toHaveLength(3);
    expect(captions[0].text).toContain('Engineering Innovation House');

    const emailPayload = buildCredentialIssuedEmailPayload({
      to: 'rohan@example.com',
      credential,
      credentialUrl: credUrl,
    });
    expect(emailPayload.html).toContain(credUrl);
    expect(emailPayload.html).toContain('Add to LinkedIn Profile');
  });

  it('orchestrates issuance idempotently and handles PDF failure without duplicate credentials', async () => {
    const fetchMock = vi
      .fn()
      // 1. reserveCredential succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-ABCD12',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      // 2. renderPdf fails
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, code: 'TEMPLATE_ERROR' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      // 3. markDeliveryStatus('PDF_FAILED') succeeds
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    global.fetch = fetchMock as typeof fetch;

    const result = await issueUniversalCredential({
      eventId: 'cohort-2026-12',
      category: 'COURSE',
      credentialTitle: 'Embedded Systems Mastery',
      participantName: 'Rohan Kumar',
      recipientEmail: 'rohan@example.com',
      issueDate: '2026-12-12',
    });

    expect(result.ok).toBe(false);
    expect(result.outcome).toBe('PDF_FAILED');
    expect(result.certificateId).toBe('EIH-CRED-2026-ABCD12');

    const reservePayload = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(reservePayload.sourceKeyHash).toBe(
      computeSourceKeyHash('COURSE', 'cohort-2026-12', 'rohan@example.com')
    );
    expect(reservePayload.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(reservePayload.rawToken).toBeUndefined();
  });

  it('builds Open Graph metadata for VALID credentials and neutral metadata for REVOKED/INVALID', async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-4H9N2X',
          category: 'ACHIEVEMENT',
          credentialTitle: 'National Robotics Excellence',
          participantName: 'Ananya Roy',
          issueDate: '2026-12-12',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    const validMeta = await generateMetadata({
      params: Promise.resolve({ token: SAMPLE_RAW_TOKEN }),
    });
    expect(validMeta.robots).toEqual({ index: false, follow: false, nocache: true });
    expect(validMeta.openGraph?.title).toContain('Ananya Roy');
    expect(validMeta.openGraph?.description).toContain('Engineering Innovation House');

    // Revoked metadata must stay neutral
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: false,
          status: 'REVOKED',
          certificateId: 'EIH-CRED-2026-4H9N2X',
          category: 'ACHIEVEMENT',
          credentialTitle: 'Secret Title',
          participantName: 'Hidden Person',
          issueDate: '2026-12-12',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    const revokedMeta = await generateMetadata({
      params: Promise.resolve({ token: SAMPLE_RAW_TOKEN }),
    });
    expect(revokedMeta.openGraph?.title).not.toContain('Hidden Person');
    expect(revokedMeta.openGraph?.title).toContain('Credential Verification');
  });

  it('renders BrandedCredentialPage safely without leaking private fields', async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-4H9N2X',
          category: 'INTERNSHIP',
          credentialTitle: 'IoT Hardware Internship',
          participantName: 'Ananya Roy',
          issueDate: '2026-12-12',
          email: 'ananya.secret@example.com',
          registrationId: 'REG-SECRET-44',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    const element = await BrandedCredentialPage({
      params: Promise.resolve({ token: SAMPLE_RAW_TOKEN }),
    });
    const { container } = render(element);

    await waitFor(() => {
      expect(screen.getByText('Ananya Roy')).toBeInTheDocument();
      expect(screen.getByText('IoT Hardware Internship')).toBeInTheDocument();
      expect(screen.getByText('EIH-CRED-2026-4H9N2X')).toBeInTheDocument();
      expect(screen.getByText('Add to LinkedIn')).toBeInTheDocument();
    });

    expect(container.textContent).not.toContain('ananya.secret@example.com');
    expect(container.textContent).not.toContain('REG-SECRET-44');
  });

  it('rejects ID-only ?verify= query params in CredentialVerificationSection without calling API', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;

    render(React.createElement(CredentialVerificationSection));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Verification by Certificate ID alone is not permitted/i
      );
    });
    expect(fetchMock).not.toHaveBeenCalled();

    // Submitting a full tokenized credential URL calls POST /api/certificates/verify with extracted token
    global.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-4H9N2X',
          category: 'COURSE',
          credentialTitle: 'Embedded Systems',
          webinarTitle: null,
          participantName: 'Rohan Kumar',
          issueDate: '2026-12-12',
          issuerName: 'Engineering Innovation House (EI House)',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    const input = screen.getByLabelText(/Credential verification link or token/i);
    fireEvent.change(input, {
      target: { value: `https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}` },
    });
    fireEvent.click(screen.getByRole('button', { name: /Verify Credential/i }));

    await waitFor(() => {
      expect(screen.getByText('Verified Authentic Credential')).toBeInTheDocument();
      expect(screen.getByText('Rohan Kumar')).toBeInTheDocument();
    });
  });
});

describe('Stage 1.1 Hardening: Issuance Recovery, Rotation, Revocation, GTM & Server-Only Boundaries', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = {
      ...originalEnv,
      GAS_CERT_VERIFY_URL: SAMPLE_GAS_URL,
      GAS_CERT_VERIFY_SECRET: 'super-secret-gas-api-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  const baseInput = {
    eventId: 'cohort-2026-12',
    category: 'COURSE' as const,
    credentialTitle: 'Embedded Systems Mastery',
    participantName: 'Rohan Kumar',
    recipientEmail: 'rohan@example.com',
    issueDate: '2026-12-12',
  };

  it('succeeds cleanly when email succeeds and GAS markDeliveryStatus(SENT) succeeds', async () => {
    vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      id: 'email_123',
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-ABCD12',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 'VALID' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    global.fetch = fetchMock as typeof fetch;

    const result = await issueUniversalCredential(baseInput);
    expect(result).toEqual({
      ok: true,
      outcome: 'ISSUED',
      certificateId: 'EIH-CRED-2026-ABCD12',
      message: 'Credential issued and delivered successfully.',
    });

    const preEmailCheckBody = JSON.parse(fetchMock.mock.calls[2][1].body as string);
    expect(preEmailCheckBody.action).toBe('checkCredentialStatus');
    const markBody = JSON.parse(fetchMock.mock.calls[3][1].body as string);
    expect(markBody.action).toBe('markDeliveryStatus');
    expect(markBody.deliveryState).toBe('SENT');
    expect(markBody.tokenHash).toBeUndefined();
  });

  it('returns SENT_STATUS_UPDATE_FAILED when email succeeds but GAS SENT update fails, without rotating token', async () => {
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      id: 'email_456',
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-ABCD12',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 'VALID' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      // GAS markDeliveryStatus('SENT') fails
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: 'Sheet timeout' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    global.fetch = fetchMock as typeof fetch;

    const result = await issueUniversalCredential(baseInput);
    expect(result.ok).toBe(false);
    expect(result.outcome).toBe('SENT_STATUS_UPDATE_FAILED');
    expect(result.certificateId).toBe('EIH-CRED-2026-ABCD12');
    expect(result.message).not.toContain('successfully');
    expect(emailSpy).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('retries only markDeliveryStatus(SENT) via status-update-only retry path without rotating token or regenerating PDF', async () => {
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail');
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    global.fetch = fetchMock as typeof fetch;

    const retryRes = await retryCredentialSentStatusUpdate('eih-cred-2026-abcd12');
    expect(retryRes).toEqual({
      ok: true,
      outcome: 'SENT_STATUS_UPDATED',
      certificateId: 'EIH-CRED-2026-ABCD12',
      message: 'Delivery status for EIH-CRED-2026-ABCD12 updated to SENT without rotating token.',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toEqual({
      action: 'markDeliveryStatus',
      certificateId: 'EIH-CRED-2026-ABCD12',
      deliveryState: 'SENT',
      token: 'super-secret-gas-api-key',
    });
    expect(emailSpy).not.toHaveBeenCalled();

    // Admin route exposes status-only retry cleanly for ADMIN actors
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValueOnce({
      success: true,
      actor: {
        uid: 'admin_1',
        email: 'admin@eihouseindia.in',
        role: 'ADMIN',
        isBootstrapAdmin: true,
        token: 'id_token',
      },
    });
    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, message: 'Still busy' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;

    const apiFailRes = await adminCredentialsPost(
      new Request('http://localhost:3000/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer fake' },
        body: JSON.stringify({ action: 'retrySentStatus', certificateId: 'EIH-CRED-2026-ABCD12' }),
      })
    );
    expect(apiFailRes.status).toBe(502);
    const apiFailJson = await apiFailRes.json();
    expect(apiFailJson.ok).toBe(false);
    expect(apiFailJson.outcome).toBe('SENT_STATUS_UPDATE_FAILED');
  });

  it('keeps EMAIL_FAILED recovery safe when Resend delivery fails and rejects GAS responses missing JSON Content-Type', async () => {
    vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValueOnce({
      sent: false,
      provider: 'resend',
      reason: 'Resend 503',
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-ABCD12',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 'VALID' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    global.fetch = fetchMock as typeof fetch;

    const emailFailRes = await issueUniversalCredential(baseInput);
    expect(emailFailRes).toEqual({
      ok: false,
      outcome: 'EMAIL_FAILED',
      certificateId: 'EIH-CRED-2026-ABCD12',
      message: 'Email delivery failed. Retry safely without creating duplicate credentials.',
    });
    const markFailBody = JSON.parse(fetchMock.mock.calls[3][1].body as string);
    expect(markFailBody.deliveryState).toBe('EMAIL_FAILED');

    // Missing Content-Type in GAS issuance response must fail
    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, outcome: 'CREATED' }), { status: 200 })
    ) as typeof fetch;
    const missingCtIssuance = await issueUniversalCredential(baseInput);
    expect(missingCtIssuance.ok).toBe(false);
    expect(missingCtIssuance.outcome).toBe('ERROR');
  });

  it('supports forceRotate issuance and revokeCredentialById flows cleanly', async () => {
    vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      id: 'email_rot',
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'ROTATED_FOR_RETRY',
            certificateId: 'EIH-CRED-2026-ABCD12',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 'VALID' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    global.fetch = fetchMock as typeof fetch;

    const rotateRes = await issueUniversalCredential({ ...baseInput, forceRotate: true });
    expect(rotateRes.ok).toBe(true);
    expect(rotateRes.outcome).toBe('ROTATED_AND_SENT');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).forceRotate).toBe(true);

    // Revocation
    const invalidRevoke = await revokeCredentialById('INVALID-ID', 'reason');
    expect(invalidRevoke.ok).toBe(false);

    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;
    const revokeRes = await revokeCredentialById('eih-cred-2026-abcd12', 'Issued in error');
    expect(revokeRes).toEqual({
      ok: true,
      message: 'Credential EIH-CRED-2026-ABCD12 has been revoked.',
    });
  });

  it('suppresses GTM on /credentials/* and any URL with ?verify= or ?token= query params while preserving normal pages', () => {
    const layoutSource = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');
    expect(layoutSource).toContain("window.location.pathname.indexOf('/credentials') === 0");
    expect(layoutSource).toContain('(?:^|[?&])(verify|token)=');

    const isGtmSuppressed = (pathname: string, search: string) => {
      if (pathname && pathname.indexOf('/credentials') === 0) return true;
      if (search && /(?:^|[?&])(verify|token)=/i.test(search)) return true;
      return false;
    };

    expect(isGtmSuppressed(`/credentials/${SAMPLE_RAW_TOKEN}`, '')).toBe(true);
    expect(isGtmSuppressed('/learn', `?verify=${SAMPLE_RAW_TOKEN}`)).toBe(true);
    expect(isGtmSuppressed('/learn', `?foo=1&token=${SAMPLE_RAW_TOKEN}`)).toBe(true);
    expect(isGtmSuppressed('/learn', '')).toBe(false);
    expect(isGtmSuppressed('/articles', '?page=2')).toBe(false);
  });

  it('enforces server-only guards on server credential modules without breaking client-shared modules', async () => {
    await expect(vi.importActual('server-only')).rejects.toThrow(/Client Component/i);

    const serverFiles = [
      'src/modules/certificates/certificate-verify.ts',
      'src/modules/certificates/credential-issuer.ts',
      'src/modules/certificates/credential-email.ts',
    ];
    for (const rel of serverFiles) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(src).toMatch(/^import ['"]server-only['"];/m);
    }

    const sharedFiles = [
      'src/modules/certificates/certificate-shared.ts',
      'src/modules/certificates/credential-sharing.ts',
    ];
    for (const rel of sharedFiles) {
      const src = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      expect(src).not.toMatch(/['"]server-only['"]/);
      expect(src).not.toMatch(/node:crypto/);
    }

    // Verify no 'use client' file imports any server-only certificate module
    const walkTs = (dir: string): string[] => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const out: string[] = [];
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...walkTs(full));
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
      }
      return out;
    };
    const allSrcFiles = walkTs(path.resolve(process.cwd(), 'src'));
    for (const file of allSrcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (/^['"]use client['"];/m.test(content)) {
        expect(content).not.toMatch(
          /@\/modules\/certificates\/(certificate-verify|credential-issuer|credential-email)/
        );
      }
    }
  });
});

describe('Stage 2 Completion: Collisions, Auth, Analytics Suppression, Editable Share & GAS Contract', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = {
      ...originalEnv,
      GAS_CERT_VERIFY_URL: SAMPLE_GAS_URL,
      GAS_CERT_VERIFY_SECRET: 'super-secret-gas-api-key',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('retries on COLLISION_RETRY with a fresh Universal ID while retaining sourceKeyHash and tokenHash', async () => {
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValueOnce({
      sent: true,
      provider: 'resend',
      id: 'email_col_1',
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, outcome: 'COLLISION_RETRY' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-UNIQ99',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 'VALID' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    global.fetch = fetchMock as typeof fetch;

    const result = await issueUniversalCredential({
      eventId: 'workshop-2026-01',
      category: 'WORKSHOP',
      credentialTitle: 'STM32 Bare-Metal Workshop',
      participantName: 'Meera Nair',
      recipientEmail: 'meera@example.com',
      issueDate: '2026-12-12',
    });

    expect(result.ok).toBe(true);
    expect(result.outcome).toBe('ISSUED');
    expect(result.certificateId).toBe('EIH-CRED-2026-UNIQ99');
    expect(emailSpy).toHaveBeenCalledTimes(1);

    const call1Body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    const call2Body = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(call1Body.certificateId).not.toBe(call2Body.certificateId);
    expect(call1Body.sourceKeyHash).toBe(call2Body.sourceKeyHash);
    expect(call1Body.tokenHash).toBe(call2Body.tokenHash);
  });

  it('prevents duplicate emails on ALREADY_SENT and handles concurrent reservations safely', async () => {
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValue({
      sent: true,
      provider: 'resend',
      id: 'email_conc',
    });

    let reserveCalls = 0;
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}'));
      if (parsed.action === 'reserveCredential') {
        reserveCalls += 1;
        if (reserveCalls === 1) {
          return new Response(
            JSON.stringify({
              success: true,
              outcome: 'CREATED',
              certificateId: 'EIH-CRED-2026-CONC01',
              status: 'VALID',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'ALREADY_SENT',
            certificateId: 'EIH-CRED-2026-CONC01',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({ success: true, pdfBase64: Buffer.from('%PDF-1.4').toString('base64') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const input = {
      eventId: 'intern-2026',
      category: 'INTERNSHIP' as const,
      credentialTitle: 'Hardware R&D Internship',
      participantName: 'Kabir Sharma',
      recipientEmail: 'kabir@example.com',
      issueDate: '2026-12-12',
    };

    const [res1, res2] = await Promise.all([
      issueUniversalCredential(input),
      issueUniversalCredential(input),
    ]);

    expect([res1.outcome, res2.outcome].sort()).toEqual(['ALREADY_SENT', 'ISSUED']);
    expect(emailSpy).toHaveBeenCalledTimes(1);
  });

  it('rejects wrong GAS server secret (UNAUTHORIZED), untrusted redirects, and scrubs REVOKED private reasons', async () => {
    expect(isTrustedGasResponseUrl('https://script.google.com/macros/s/abc/exec')).toBe(true);
    expect(isTrustedGasResponseUrl('https://script.googleusercontent.com/macros/echo?user_content_key=123')).toBe(true);
    expect(isTrustedGasResponseUrl('https://evil.example.com/phish')).toBe(false);

    // Wrong server secret -> GAS returns UNAUTHORIZED -> verify rejects with 502
    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false, status: 'UNAUTHORIZED' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;
    const unauthVerify = await verifyCredentialByToken(SAMPLE_RAW_TOKEN);
    expect(unauthVerify.ok).toBe(false);
    if (!unauthVerify.ok) {
      expect(unauthVerify.statusCode).toBe(502);
    }

    // Untrusted redirect final URL -> rejected with 502
    const untrustedRes = new Response(JSON.stringify({ success: true, valid: true, status: 'VALID' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    Object.defineProperty(untrustedRes, 'url', { value: 'https://evil.example.com/steal' });
    global.fetch = vi.fn().mockResolvedValueOnce(untrustedRes) as typeof fetch;
    const redirectVerify = await verifyCredentialByToken(SAMPLE_RAW_TOKEN);
    expect(redirectVerify.ok).toBe(false);

    // REVOKED response never leaks private revocationReason
    const sanitizedRevoked = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true, // even if mistakenly true upstream, REVOKED forces valid=false
      status: 'REVOKED',
      certificateId: 'EIH-CRED-2026-REV001',
      category: 'TRAINING',
      credentialTitle: 'Industrial PLC Training',
      participantName: 'Vikram Patel',
      issueDate: '2026-12-10',
      revocationReason: 'CONFIDENTIAL_DISCIPLINARY_NOTE',
      email: 'private@example.com',
    });
    expect(sanitizedRevoked.valid).toBe(false);
    expect(sanitizedRevoked.status).toBe('REVOKED');
    expect(JSON.stringify(sanitizedRevoked)).not.toContain('CONFIDENTIAL_DISCIPLINARY_NOTE');
    expect(JSON.stringify(sanitizedRevoked)).not.toContain('private@example.com');
  });

  it('enforces Admin GET/POST authorization and strips internal hashes from safe registry status', async () => {
    // 1. Unauthenticated GET -> 401
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValueOnce({
      success: false,
      response: new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }),
    } as never);
    const unauthGet = await adminCredentialsGet(
      new Request('https://eihouseindia.in/api/admin/credentials?view=all')
    );
    expect(unauthGet.status).toBe(401);
    expect(unauthGet.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    // 2. Non-admin (USER) POST -> 403
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValueOnce({
      success: false,
      response: new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 }),
    } as never);
    const forbiddenPost = await adminCredentialsPost(
      new Request('https://eihouseindia.in/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke', certificateId: 'EIH-CRED-2026-AB12CD', reason: 'Test' }),
      })
    );
    expect(forbiddenPost.status).toBe(403);

    // 3. Authenticated Admin GET returns eligible candidates & registry status without hashes
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValueOnce({
      success: true,
      actor: {
        uid: 'admin_1',
        email: 'admin@eihouseindia.in',
        role: 'ADMIN',
        isBootstrapAdmin: true,
        token: 'id_tok',
      },
    });
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            systemStatus: 'DISABLED',
            approvedTemplateConfigured: true,
            totalScanned: 1,
            eligible: [
              {
                registrationId: 'REG-1',
                eventId: 'WEB-01',
                category: 'WEBINAR',
                credentialTitle: 'PCB Design',
                participantName: 'Asha',
                recipientEmail: 'asha@example.com',
                issueDate: '2026-12-12',
                attendancePercent: 90,
                verifiedBy: 'Monu',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            initialized: true,
            credentials: [
              {
                certificateId: 'EIH-CRED-2026-AB12CD',
                tokenHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
                sourceKeyHash: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
                category: 'WEBINAR',
                credentialTitle: 'PCB Design',
                participantName: 'Asha',
                issueDate: '2026-12-12',
                status: 'VALID',
                deliveryState: 'SENT',
                issuerName: 'Engineering Innovation House (EI House)',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      ) as typeof fetch;

    const okGet = await adminCredentialsGet(
      new Request('https://eihouseindia.in/api/admin/credentials?view=all')
    );
    expect(okGet.status).toBe(200);
    const bodyText = await okGet.text();
    expect(bodyText).toContain('EIH-CRED-2026-AB12CD');
    expect(bodyText).not.toContain('aaaa');
    expect(bodyText).not.toContain('bbbb');

    // Direct helper check
    expect(typeof getEligibleCandidates).toBe('function');
    expect(typeof listCredentialStatuses).toBe('function');
  });

  it('suppresses GTM, AdSense, and analytics on /credentials/* and token-bearing URLs', () => {
    const layoutSource = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');
    // AdSense must not be a raw unguarded <script src="...adsbygoogle.js"> tag
    expect(layoutSource).not.toMatch(/<script(?![^>]*dangerouslySetInnerHTML)[^>]*pagead2\.googlesyndication\.com/i);
    // Unconditional <noscript> GTM iframe must not execute on credential pages
    expect(layoutSource).not.toContain('googletagmanager.com/ns.html');
    expect(layoutSource).toContain('google-adsense-loader');

    expect(isSuppressedAnalyticsUrl(`https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`)).toBe(true);
    expect(isSuppressedAnalyticsUrl(`https://eihouseindia.in/learn?verify=${SAMPLE_RAW_TOKEN}`)).toBe(true);
    expect(isSuppressedAnalyticsUrl(`https://eihouseindia.in/learn?token=${SAMPLE_RAW_TOKEN}`)).toBe(true);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/articles')).toBe(false);

    const trackerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/analytics/SiteTrafficTracker.tsx'),
      'utf8'
    );
    expect(trackerSrc).toContain('/credentials');
    expect(trackerSrc).toContain('(verify|token)=');
  });

  it('allows editing social captions in CredentialSharePanel without auto-publish or auto-tag claims', () => {
    const credUrl = `https://eihouseindia.in/credentials/${SAMPLE_RAW_TOKEN}`;
    render(
      React.createElement(CredentialSharePanel, {
        credential: {
          success: true,
          valid: true,
          status: 'VALID',
          certificateId: 'EIH-CRED-2026-XY78ZW',
          category: 'COURSE',
          credentialTitle: 'RTOS Firmware Engineering',
          webinarTitle: null,
          participantName: 'Rohan Kumar',
          issueDate: '2026-12-12',
          issuerName: 'Engineering Innovation House (EI House)',
        },
        credentialUrl: credUrl,
      })
    );

    const linkedInEditor = screen.getByLabelText(
      /LinkedIn Professional Post editable caption/i
    ) as HTMLTextAreaElement;
    expect(linkedInEditor.value).toContain('Engineering Innovation House');
    expect(linkedInEditor.value).toContain(credUrl);

    fireEvent.change(linkedInEditor, {
      target: { value: `Custom edited post for ${credUrl}` },
    });
    expect(linkedInEditor.value).toBe(`Custom edited post for ${credUrl}`);

    const resetBtn = screen.getByRole('button', { name: /Reset/i });
    fireEvent.click(resetBtn);
    expect(linkedInEditor.value).toContain('RTOS Firmware Engineering');
    expect(document.body.textContent).not.toMatch(/automatically publish|automatically tag/i);
  });

  it('verifies GAS backend source and manifest preserve legacy triggers, disabled system status, LockService, and privacy rules', () => {
    const gasPath = path.resolve(
      process.cwd(),
      'apps-script/credential-platform/CredentialPlatform.gs'
    );
    const manifestPath = path.resolve(
      process.cwd(),
      'apps-script/credential-platform/appsscript.json'
    );

    const gasSource = fs.readFileSync(gasPath, 'utf8');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.timeZone).toBe('Asia/Kolkata');
    expect(manifest.runtimeVersion).toBe('V8');
    expect(manifest.webapp).toEqual({ executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' });
    expect(manifest.dependencies.enabledAdvancedServices).toEqual(
      expect.arrayContaining([expect.objectContaining({ serviceId: 'slides', version: 'v1' })])
    );

    // Legacy 5 triggers & settings safety
    for (const triggerFn of [
      'sendWebinarReminder3Days_',
      'sendWebinarReminder1Hour_',
      'handleCertificateAutomationEdit',
      'handleNewRegistration',
      'sendWebinarReminder1Day_',
    ]) {
      expect(gasSource).toContain(triggerFn);
    }
    expect(gasSource).toContain('1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw');
    expect(gasSource).toContain('1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM');
    expect(gasSource).toContain('1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw');
    expect(gasSource).toContain('EIH_CERT_VERIFY_SECRET');
    expect(gasSource).toContain('LockService.getScriptLock()');
    expect(gasSource).toContain('lock.releaseLock()');
    expect(gasSource).toContain('SpreadsheetApp.flush()');
    expect(gasSource).toContain('oldEl.remove()');
    expect(gasSource).toContain('setTrashed(true)');
    expect(gasSource).toContain('COLLISION_RETRY');
    expect(gasSource).toContain('ROTATED_FOR_RETRY');
    expect(gasSource).toContain('ALREADY_SENT');
  });
});

describe('Stage 2 Final Corrections (FIX 1-8)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv('GAS_CERT_VERIFY_SECRET', 'test-server-secret-value');
    vi.stubEnv('GAS_CERT_VERIFY_URL', 'https://script.google.com/macros/s/AKfycbz-test-deployment/exec');
    vi.stubEnv('RESEND_API_KEY', 're_test_key');
  });

  it('FIX 1: removes global doPost/doGet from CredentialPlatform.gs and documents single-router Code.gs adapter', async () => {
    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );
    const readmeSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/README.md'),
      'utf8'
    );

    expect(gasSource).not.toMatch(/^\s*function\s+doPost\s*\(/m);
    expect(gasSource).not.toMatch(/^\s*function\s+doGet\s*\(/m);
    expect(gasSource).toContain('function credHandleDoPost_(e)');
    expect(gasSource).toContain('CRED_PLATFORM_ACTIONS');
    expect(readmeSource).toContain('credHandleDoPost_(e)');
    expect(readmeSource).toContain('Code.gs');
  });

  it('FIX 2: sends explicit dateText, verified attendanceText only for WEBINAR, and clears unused template text in GAS', async () => {
    const { formatCredentialDisplayDate } = await import('@/modules/certificates/credential-sharing');
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail').mockResolvedValue({
      sent: true,
      provider: 'resend',
      id: 'email_fix2',
    });

    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );
    expect(gasSource).toContain("hasOwnProperty.call(fields, 'dateText')");
    expect(gasSource).toContain("hasOwnProperty.call(fields, 'attendanceText')");
    expect(gasSource).toContain("category === 'WEBINAR'");

    // Non-webinar credential must clear attendanceText even if supplied by caller
    const nonWebinarBodies: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      nonWebinarBodies.push(parsed);
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-ABCDEF',
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: true,
            pdfBase64: Buffer.from('%PDF-1.4\n%course', 'utf8').toString('base64'),
            fileName: 'course.pdf',
            mimeType: 'application/pdf',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'checkCredentialStatus') {
        return new Response(
          JSON.stringify({ success: true, status: 'VALID' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const courseResult = await issueUniversalCredential({
      category: 'COURSE',
      eventId: 'course-101',
      credentialTitle: 'Embedded C Systems',
      participantName: 'Asha Rao',
      recipientEmail: 'asha@example.com',
      issueDate: '2026-06-15',
      attendanceText: '95%',
    });

    expect(courseResult.ok).toBe(true);
    expect(courseResult.outcome).toBe('ISSUED');
    expect(emailSpy).toHaveBeenCalledTimes(1);
    const courseRender = nonWebinarBodies.find((b) => b.action === 'renderPdf');
    const courseFields = courseRender?.fields as Record<string, unknown>;
    expect(courseFields?.dateText).toBe(formatCredentialDisplayDate('2026-06-15'));
    expect(courseFields?.attendanceText).toBe('');

    // Webinar credential preserves verified attendanceText and falls back to '' when omitted
    const webinarBodies: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      webinarBodies.push(parsed);
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-GHJKLM',
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: true,
            pdfBase64: Buffer.from('%PDF-1.4\n%webinar', 'utf8').toString('base64'),
            fileName: 'webinar.pdf',
            mimeType: 'application/pdf',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'checkCredentialStatus') {
        return new Response(
          JSON.stringify({ success: true, status: 'VALID' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    await issueUniversalCredential({
      category: 'WEBINAR',
      eventId: 'webinar-202',
      credentialTitle: 'PCB Thermal Design',
      participantName: 'Vikram Dev',
      recipientEmail: 'vikram@example.com',
      issueDate: '2026-07-01',
      attendanceText: '92%',
    });
    const webinarRenderWithAttendance = webinarBodies.find((b) => b.action === 'renderPdf');
    const webinarFields1 = webinarRenderWithAttendance?.fields as Record<string, unknown>;
    expect(webinarFields1?.dateText).toBe(formatCredentialDisplayDate('2026-07-01'));
    expect(webinarFields1?.attendanceText).toBe('92%');

    webinarBodies.length = 0;
    await issueUniversalCredential({
      category: 'WEBINAR',
      eventId: 'webinar-203',
      credentialTitle: 'PCB Thermal Design II',
      participantName: 'Vikram Dev',
      recipientEmail: 'vikram@example.com',
      issueDate: '2026-07-02',
    });
    const webinarRenderWithoutAttendance = webinarBodies.find((b) => b.action === 'renderPdf');
    const webinarFields2 = webinarRenderWithoutAttendance?.fields as Record<string, unknown>;
    expect(webinarFields2?.dateText).toBe(formatCredentialDisplayDate('2026-07-02'));
    expect(webinarFields2?.attendanceText).toBe('');
  });

  it('FIX 3: fails closed on QR_PLACEHOLDER_NOT_FOUND without hardcoded null objectId fallback and aborts email', async () => {
    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );
    expect(gasSource).toContain('QR_PLACEHOLDER_NOT_FOUND');
    expect(gasSource).not.toContain('objectId: null');

    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail');

    const actions: string[] = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      actions.push(String(parsed.action));
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-QRFAIL',
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: false,
            code: 'QR_PLACEHOLDER_NOT_FOUND',
            message: 'Verified QR placeholder element could not be located on approved slide.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const result = await issueUniversalCredential({
      category: 'WORKSHOP',
      eventId: 'ws-qr-1',
      credentialTitle: 'KiCad Workshop',
      participantName: 'Meera Nair',
      recipientEmail: 'meera@example.com',
      issueDate: '2026-08-10',
    });

    expect(result.ok).toBe(false);
    expect(result.outcome).toBe('PDF_FAILED');
    expect(result.message).toContain('QR placeholder element could not be verified');
    expect(actions).toEqual(['reserveCredential', 'renderPdf', 'markDeliveryStatus']);
    expect(emailSpy).not.toHaveBeenCalled();
  });

  it('FIX 4: fails closed on legacy webinar eligibility when schema is unverified', async () => {
    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );
    expect(gasSource).toContain('ELIGIBILITY_SCHEMA_NOT_VERIFIED');

    global.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          success: false,
          code: 'ELIGIBILITY_SCHEMA_NOT_VERIFIED',
          message: 'Legacy webinar eligibility gate cannot be verified automatically.',
          unverifiedConditions: ['Webinar finished column/date header in live sheet'],
          eligible: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as typeof fetch;

    const eligibleRes = await getEligibleCandidates();
    expect(eligibleRes.ok).toBe(false);
    expect(eligibleRes.code).toBe('ELIGIBILITY_SCHEMA_NOT_VERIFIED');
    expect(eligibleRes.unverifiedConditions).toEqual([
      'Webinar finished column/date header in live sheet',
    ]);
    expect(eligibleRes.eligible).toEqual([]);
  });

  it('FIX 5: restores eager AdSense loading on normal pages while suppressing credential and token URLs', () => {
    const layoutSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/app/layout.tsx'),
      'utf8'
    );

    expect(layoutSource).toContain('id="google-adsense-loader"');
    expect(layoutSource).toContain('<Script');
    expect(layoutSource).not.toMatch(/<script\s+id="google-adsense-loader"/);
    expect(layoutSource).toContain('pagead/js/adsbygoogle.js');
    const adsenseBlock = layoutSource.split('id="google-adsense-loader"')[1]?.split('/>')[0] ?? '';
    expect(adsenseBlock).toContain('document.createElement');
    expect(adsenseBlock).not.toContain('pointerdown');
    expect(adsenseBlock).not.toContain('mousemove');
    expect(adsenseBlock).not.toContain('scroll');
    expect(adsenseBlock).toContain("p === '/credentials'");
    expect(adsenseBlock).toContain("p.indexOf('/credentials/') === 0");
    expect(adsenseBlock).toContain('(verify|token)=');
  });

  it('FIX 6: uses strict path-boundary analytics suppression without false positives on unrelated slugs', () => {
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/credentials')).toBe(true);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/credentials/')).toBe(true);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/credentials/abc')).toBe(true);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/learn?verify=abc')).toBe(true);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/learn?token=abc')).toBe(true);

    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/my-credentials')).toBe(false);
    expect(isSuppressedAnalyticsUrl('https://eihouseindia.in/blog/credentials-guide')).toBe(false);

    expect(redactCredentialUrl('https://eihouseindia.in/credentials/abc')).toBe(
      'https://eihouseindia.in/credentials/[redacted]'
    );
    expect(redactCredentialUrl('https://eihouseindia.in/blog/credentials-guide')).toBe(
      'https://eihouseindia.in/blog/credentials-guide'
    );
  });

  it('FIX 7: aborts email dispatch if credential is revoked during PDF rendering or right before email send', async () => {
    const emailSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail');

    // Case A: renderPdf returns REVOKED
    const actionsRenderRevoked: string[] = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      actionsRenderRevoked.push(String(parsed.action));
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-REV001',
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: false,
            code: 'REVOKED',
            message: 'Credential revoked before rendering',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const renderRevokedRes = await issueUniversalCredential({
      category: 'TRAINING',
      eventId: 'tr-1',
      credentialTitle: 'RTOS Basics',
      participantName: 'Kiran Verma',
      recipientEmail: 'kiran@example.com',
      issueDate: '2026-09-01',
    });
    expect(renderRevokedRes.outcome).toBe('ABORTED_REVOKED');
    expect(actionsRenderRevoked).toEqual(['reserveCredential', 'renderPdf', 'markDeliveryStatus']);
    expect(emailSpy).not.toHaveBeenCalled();

    // Case B: checkCredentialStatus returns REVOKED after PDF render completes
    const actionsPreEmailRevoked: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      actionsPreEmailRevoked.push(parsed);
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-REV002',
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: true,
            pdfBase64: Buffer.from('%PDF-1.4\n%ok', 'utf8').toString('base64'),
            fileName: 'ok.pdf',
            mimeType: 'application/pdf',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'checkCredentialStatus') {
        return new Response(
          JSON.stringify({
            success: true,
            status: 'REVOKED',
            deliveryState: 'ABORTED_REVOKED',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const preEmailRevokedRes = await issueUniversalCredential({
      category: 'TRAINING',
      eventId: 'tr-2',
      credentialTitle: 'RTOS Advanced',
      participantName: 'Kiran Verma',
      recipientEmail: 'kiran@example.com',
      issueDate: '2026-09-02',
    });
    expect(preEmailRevokedRes.outcome).toBe('ABORTED_REVOKED');
    expect(actionsPreEmailRevoked.map((b) => b.action)).toEqual([
      'reserveCredential',
      'renderPdf',
      'checkCredentialStatus',
    ]);
    expect(emailSpy).not.toHaveBeenCalled();
  });

  it('FIX 8: forwards expectedCertificateId on admin recovery and surfaces SOURCE_MISMATCH cleanly', async () => {
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValueOnce({
      success: true,
      actor: {
        uid: 'admin-uid-1',
        email: 'admin@eihouseindia.in',
        role: 'ADMIN',
        isBootstrapAdmin: true,
        token: 'id_tok',
      },
    });

    const sentReservePayloads: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      if (parsed.action === 'reserveCredential') {
        sentReservePayloads.push(parsed);
        return new Response(
          JSON.stringify({
            success: false,
            code: 'SOURCE_MISMATCH',
            message: 'SOURCE_MISMATCH: Provided recipient/event details do not match target credentialId.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const req = new Request('https://eihouseindia.in/api/admin/credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'retryPdf',
        category: 'COURSE',
        eventId: 'wrong-event',
        credentialTitle: 'Embedded C Systems',
        participantName: 'Asha Rao',
        recipientEmail: 'wrong@example.com',
        issueDate: '2026-06-15',
        expectedCertificateId: 'EIH-CRED-2026-ABCDEF',
      }),
    });

    const res = await adminCredentialsPost(req);
    const json = (await res.json()) as {
      ok: boolean;
      outcome: string;
      certificateId?: string;
      message: string;
    };

    expect(sentReservePayloads[0]?.expectedCertificateId).toBe('EIH-CRED-2026-ABCDEF');
    expect(json.ok).toBe(false);
    expect(json.outcome).toBe('ERROR');
    expect(json.certificateId).toBe('EIH-CRED-2026-ABCDEF');
    expect(json.message).toContain('SOURCE_MISMATCH');
  });
});

describe('Legacy Schema Alignment & Final GAS Integration', () => {
  async function loadGasRuntime(options: {
    scriptProps?: Record<string, string>;
    sheets: Record<string, unknown[][]>;
    extraSandbox?: Record<string, unknown>;
  }) {
    const vm = await import('node:vm');
    const nodeCrypto = await import('node:crypto');
    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );

    const makeSheet = (name: string, rows: unknown[][]) => ({
      getName: () => name,
      getLastRow: () => rows.length,
      getLastColumn: () => (rows[0] ? rows[0].length : 0),
      getDataRange: () => ({
        getValues: () => rows.map((r) => [...r]),
      }),
      getRange: (row: number, col: number, numRows: number, numCols: number) => ({
        getValues: () =>
          rows
            .slice(row - 1, row - 1 + numRows)
            .map((r) => r.slice(col - 1, col - 1 + numCols)),
      }),
      appendRow: (row: unknown[]) => {
        rows.push(row);
      },
    });

    const propsMap = { ...(options.scriptProps || {}) };
    const sandbox: Record<string, unknown> = {
      SpreadsheetApp: {
        openById: () => ({
          getSheetByName: (name: string) =>
            options.sheets[name] ? makeSheet(name, options.sheets[name]) : null,
        }),
        flush: () => undefined,
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => (k in propsMap ? propsMap[k] : null),
          setProperty: (k: string, v: string) => {
            propsMap[k] = String(v);
          },
        }),
      },
      Logger: {
        log: () => undefined,
      },
      LockService: {
        getScriptLock: () => ({
          waitLock: () => undefined,
          releaseLock: () => undefined,
        }),
      },
      Utilities: {
        DigestAlgorithm: { SHA_256: 'SHA_256' },
        Charset: { UTF_8: 'UTF_8' },
        computeDigest: (_alg: string, input: string) => {
          const buf = nodeCrypto.createHash('sha256').update(String(input), 'utf8').digest();
          return Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
        },
        formatDate: (date: Date, timeZone: string, format: string) => {
          if (format === 'yyyy-MM-dd') {
            return new Intl.DateTimeFormat('en-CA', {
              timeZone: timeZone || 'Asia/Kolkata',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }).format(date);
          }
          return date.toISOString();
        },
      },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt: string) => ({
          _txt: txt,
          setMimeType: () => ({ getContent: () => txt }),
        }),
      },
      ...(options.extraSandbox || {}),
    };

    vm.createContext(sandbox);
    vm.runInContext(gasSource, sandbox);
    const VmDate = vm.runInContext('Date', sandbox) as DateConstructor;
    const rawIsWebinarFinished = sandbox.credIsWebinarFinished_ as (
      rawDate: unknown,
      tz: string,
      now?: Date
    ) => boolean;
    return {
      gasSource,
      credActionGetEligible_: sandbox.credActionGetEligible_ as (
        payload: Record<string, unknown>
      ) => Record<string, unknown>,
      credIsWebinarFinished_: (rawDate: unknown, tz: string, now?: Date) =>
        rawIsWebinarFinished(
          rawDate,
          tz,
          now instanceof Date ? new VmDate(now.getTime()) : now
        ),
      credActionReserveCredential_: sandbox.credActionReserveCredential_ as (
        payload: Record<string, unknown>
      ) => Record<string, unknown>,
      credActionVerify_: sandbox.credActionVerify_ as (
        payload: Record<string, unknown>
      ) => Record<string, unknown>,
      credActionListCredentials_: sandbox.credActionListCredentials_ as (
        payload: Record<string, unknown>
      ) => Record<string, unknown>,
      credNormalizeWebinarDateStr_: sandbox.credNormalizeWebinarDateStr_ as (
        rawDate: unknown,
        tz: string
      ) => string,
      credParseStrictPositiveNumber_: sandbox.credParseStrictPositiveNumber_ as (
        raw: unknown
      ) => number,
      credParseAttendedMinutes_: sandbox.credParseAttendedMinutes_ as (raw: unknown) => number,
      credNormalizeRegistrationId_: sandbox.credNormalizeRegistrationId_ as (raw: unknown) => string,
      credResolveRenderTemplate_: sandbox.credResolveRenderTemplate_ as (
        rawCategory: unknown,
        rawTemplateKey: unknown
      ) => Record<string, unknown>,
      credActionRenderPdf_: sandbox.credActionRenderPdf_ as (
        payload: Record<string, unknown>
      ) => Record<string, unknown>,
      credResolveQrPlacement_: sandbox.credResolveQrPlacement_ as (
        firstSlide: Record<string, unknown>,
        isNonWebinar?: boolean
      ) => Record<string, unknown>,
      credValidateTemplateSlide_: sandbox.credValidateTemplateSlide_ as (
        firstSlide: Record<string, unknown>,
        isNonWebinar?: boolean
      ) => Record<string, unknown>,
      inspectNeutralTemplateElements: sandbox.inspectNeutralTemplateElements as () => Record<
        string,
        unknown
      >,
      createNeutralTemplateCopyFromApproved: sandbox.createNeutralTemplateCopyFromApproved as (
        options?: Record<string, unknown>
      ) => Record<string, unknown>,
      validateAndConfigureNeutralTemplate: sandbox.validateAndConfigureNeutralTemplate as (
        templateId: string
      ) => Record<string, unknown>,
      getScriptPropsSnapshot: () => ({ ...propsMap }),
    };
  }

  function buildBaseSheets(overrides?: {
    settings?: unknown[][];
    registrations?: unknown[][];
    attendance?: unknown[][];
    certificates?: unknown[][];
  }) {
    return {
      Settings: overrides?.settings || [
        ['Webinar Name', 'PCB Design & DFM'],
        ['Webinar Date', '2026-12-13'],
        ['Duration', 60],
        ['Attendance Minimum Percentage', ''],
        ['Certificate System Status', 'ENABLED'],
        ['Time Zone', 'Asia/Kolkata'],
      ],
      Registrations: overrides?.registrations || [
        ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
        ['REG-OK', 'ok@example.com', 'Riya Sharma', 'REGISTERED'],
      ],
      Attendance: overrides?.attendance || [
        [
          'Registration ID',
          'Attendance Status',
          'Join Time',
          'Leave Time',
          'Duration (Minutes)',
          'Certificate Eligibility',
          'Verified By',
          'Remarks',
        ],
        [
          'REG-OK',
          'PRESENT',
          '18:00',
          '18:45',
          45,
          'VERIFIED ATTENDANCE',
          'Er. Monu Prajapati',
          'Full session',
        ],
      ],
      Certificates: overrides?.certificates || [
        [
          'Certificate ID',
          'Registration ID',
          'Participant Name',
          'Email Address',
          'Webinar Title',
          'Issue Date',
          'Certificate Status',
          'PDF Link',
          'Email Delivery Status',
          'Email Sent At',
          'Error Details',
        ],
      ],
    };
  }

  it('keeps EIH_LEGACY_ELIGIBILITY_VERIFIED fail-closed by default and never sets it in GAS source', async () => {
    const runtime = await loadGasRuntime({
      scriptProps: {},
      sheets: buildBaseSheets(),
    });

    expect(runtime.gasSource).not.toContain("setProperty('EIH_LEGACY_ELIGIBILITY_VERIFIED'");
    expect(runtime.gasSource).not.toContain('setProperty("EIH_LEGACY_ELIGIBILITY_VERIFIED"');

    const res = runtime.credActionGetEligible_({});
    expect(res.success).toBe(false);
    expect(res.code).toBe('ELIGIBILITY_SCHEMA_NOT_VERIFIED');
    expect(res.eligible).toEqual([]);

    // Non-webinar categories remain independent of EIH_LEGACY_ELIGIBILITY_VERIFIED
    const courseRuntime = await loadGasRuntime({
      scriptProps: {},
      sheets: {
        ...buildBaseSheets(),
        CredentialRegistry: [
          [
            'certificateId',
            'tokenHash',
            'sourceKeyHash',
            'category',
            'credentialTitle',
            'participantName',
            'issueDate',
            'status',
            'deliveryState',
            'issuerName',
            'createdAt',
            'updatedAt',
            'revokedAt',
            'revocationReason',
          ],
        ],
      },
    });
    const courseReserve = courseRuntime.credActionReserveCredential_({
      sourceKeyHash: 'c'.repeat(64),
      tokenHash: 'd'.repeat(64),
      certificateId: 'EIH-CRED-2026-NRW001',
      category: 'COURSE',
      credentialTitle: 'Embedded Systems Track',
      participantName: 'Riya Sharma',
      issueDate: '2026-12-14',
    });
    expect(courseReserve.success).toBe(true);
    expect(courseReserve.outcome).toBe('CREATED');
  });

  it('enforces Condition 1 (System ENABLED) & Condition 2 (complete Webinar Date passed in Time Zone)', async () => {
    // 1. Certificate System Status = DISABLED must fail closed even when verified flag is true
    const disabledSheets = buildBaseSheets({
      settings: [
        ['Webinar Name', 'PCB Design & DFM'],
        ['Webinar Date', '2026-12-10'],
        ['Duration', 60],
        ['Attendance Minimum Percentage', 75],
        ['Certificate System Status', 'DISABLED'],
        ['Time Zone', 'Asia/Kolkata'],
      ],
    });
    const disabledRt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: disabledSheets,
    });
    const disabledRes = disabledRt.credActionGetEligible_({
      _referenceNow: '2026-12-14T10:00:00+05:30',
    });
    expect(disabledRes.eligible).toEqual([]);
    expect(disabledRes.systemStatus).toBe('DISABLED');

    // 2. credIsWebinarFinished_ semantics (complete date must have passed in Time Zone)
    expect(
      disabledRt.credIsWebinarFinished_(
        '2026-12-13',
        'Asia/Kolkata',
        new Date('2026-12-14T00:05:00+05:30')
      )
    ).toBe(true);
    expect(
      disabledRt.credIsWebinarFinished_(
        '2026-12-14',
        'Asia/Kolkata',
        new Date('2026-12-14T23:59:00+05:30')
      )
    ).toBe(false);
    expect(
      disabledRt.credIsWebinarFinished_(
        '2026-12-20',
        'Asia/Kolkata',
        new Date('2026-12-14T10:00:00+05:30')
      )
    ).toBe(false);
    expect(
      disabledRt.credIsWebinarFinished_(
        'not-a-date',
        'Asia/Kolkata',
        new Date('2026-12-14T10:00:00+05:30')
      )
    ).toBe(false);

    // Same-day webinar returns webinarFinished: false and empty eligible list
    const sameDaySheets = buildBaseSheets({
      settings: [
        ['Webinar Name', 'PCB Design & DFM'],
        ['Webinar Date', '2026-12-14'],
        ['Duration', 60],
        ['Attendance Minimum Percentage', ''],
        ['Certificate System Status', 'ENABLED'],
        ['Time Zone', 'Asia/Kolkata'],
      ],
    });
    const sameDayRt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: sameDaySheets,
    });
    const sameDayRes = sameDayRt.credActionGetEligible_({
      _referenceNow: '2026-12-14T20:00:00+05:30',
    });
    expect(sameDayRes.webinarFinished).toBe(false);
    expect(sameDayRes.eligible).toEqual([]);
  });

  it('enforces exact legacy schema fields and fails closed on every invalid eligibility condition (3-12)', async () => {
    const comprehensiveSheets = buildBaseSheets({
      registrations: [
        ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
        ['REG-OK', 'riya@example.com', 'Riya Sharma', 'REGISTERED'],
        ['REG-CANCELLED', 'cancel@example.com', 'Cancel User', 'CANCELLED'],
        ['REG-ZERO-ATT', 'zero@example.com', 'No Att', 'REGISTERED'],
        ['REG-DUP-ATT', 'dup@example.com', 'Dup Att', 'REGISTERED'],
        ['REG-ABSENT', 'absent@example.com', 'Absent User', 'REGISTERED'],
        ['REG-UNVERIFIED', 'unver@example.com', 'Unverified User', 'REGISTERED'],
        ['REG-NO-VERIFIER', 'nover@example.com', 'No Verifier', 'REGISTERED'],
        ['REG-BAD-DUR', 'baddur@example.com', 'Bad Duration', 'REGISTERED'],
        ['REG-LOW-PCT', 'low@example.com', 'Low Pct', 'REGISTERED'],
        ['REG-NO-NAME', 'noname@example.com', '', 'REGISTERED'],
        ['REG-BAD-EMAIL', 'not-an-email', 'Bad Email', 'REGISTERED'],
        ['REG-ISSUED-LEGACY', 'issued@example.com', 'Already Issued', 'REGISTERED'],
      ],
      attendance: [
        [
          'Registration ID',
          'Attendance Status',
          'Join Time',
          'Leave Time',
          'Duration (Minutes)',
          'Certificate Eligibility',
          'Verified By',
          'Remarks',
        ],
        ['REG-OK', 'PRESENT', '18:00', '18:45', 45, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-CANCELLED', 'PRESENT', '18:00', '18:55', 55, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-DUP-ATT', 'PRESENT', '18:00', '18:50', 50, 'VERIFIED ATTENDANCE', 'Monu', 'Row 1'],
        ['REG-DUP-ATT', 'PRESENT', '18:00', '18:50', 50, 'VERIFIED ATTENDANCE', 'Monu', 'Row 2'],
        ['REG-ABSENT', 'ABSENT', '', '', 55, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-UNVERIFIED', 'PRESENT', '18:00', '18:55', 55, 'PENDING REVIEW', 'Monu', ''],
        ['REG-NO-VERIFIER', 'PRESENT', '18:00', '18:55', 55, 'VERIFIED ATTENDANCE', '', ''],
        ['REG-BAD-DUR', 'PRESENT', '18:00', '18:55', 'invalid', 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-LOW-PCT', 'PRESENT', '18:00', '18:44', 44, 'VERIFIED ATTENDANCE', 'Monu', '73.33%'],
        ['REG-NO-NAME', 'PRESENT', '18:00', '18:55', 55, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-BAD-EMAIL', 'PRESENT', '18:00', '18:55', 55, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ['REG-ISSUED-LEGACY', 'PRESENT', '18:00', '18:55', 55, 'VERIFIED ATTENDANCE', 'Monu', ''],
      ],
      certificates: [
        [
          'Certificate ID',
          'Registration ID',
          'Participant Name',
          'Email Address',
          'Webinar Title',
          'Issue Date',
          'Certificate Status',
          'PDF Link',
          'Email Delivery Status',
          'Email Sent At',
          'Error Details',
        ],
        [
          'EIH-PCB-20261213-0001',
          'REG-ISSUED-LEGACY',
          'Already Issued',
          'issued@example.com',
          'PCB Design & DFM',
          '2026-12-14',
          'ISSUED',
          '',
          'SENT',
          '',
          '',
        ],
      ],
    });

    const rt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: comprehensiveSheets,
    });

    const res = rt.credActionGetEligible_({ _referenceNow: '2026-12-14T10:00:00+05:30' });
    expect(res.success).toBe(true);
    expect(res.webinarFinished).toBe(true);
    expect(res.totalScanned).toBe(12);

    const eligibleList = res.eligible as Array<Record<string, unknown>>;
    expect(eligibleList).toHaveLength(1);
    expect(eligibleList[0]).toMatchObject({
      registrationId: 'REG-OK',
      category: 'WEBINAR',
      credentialTitle: 'PCB Design & DFM',
      participantName: 'Riya Sharma',
      recipientEmail: 'riya@example.com',
      issueDate: '2026-12-14',
      attendancePercent: 75,
      verifiedBy: 'Monu',
      legacyCertificateId: null,
    });

    // Condition 10 custom threshold (80%): 45/60=75% excluded, 48/60=80% included
    const customMinRt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: buildBaseSheets({
        settings: [
          ['Webinar Name', 'PCB Design & DFM'],
          ['Webinar Date', '2026-12-13'],
          ['Duration', 60],
          ['Attendance Minimum Percentage', 80],
          ['Certificate System Status', 'ENABLED'],
          ['Time Zone', 'Asia/Kolkata'],
        ],
        registrations: [
          ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
          ['REG-75', 'a75@example.com', 'User 75', 'REGISTERED'],
          ['REG-80', 'a80@example.com', 'User 80', 'REGISTERED'],
        ],
        attendance: [
          [
            'Registration ID',
            'Attendance Status',
            'Join Time',
            'Leave Time',
            'Duration (Minutes)',
            'Certificate Eligibility',
            'Verified By',
            'Remarks',
          ],
          ['REG-75', 'PRESENT', '18:00', '18:45', 45, 'VERIFIED ATTENDANCE', 'Monu', ''],
          ['REG-80', 'PRESENT', '18:00', '18:48', 48, 'VERIFIED ATTENDANCE', 'Monu', ''],
        ],
      }),
    });
    const customMinRes = customMinRt.credActionGetEligible_({
      _referenceNow: '2026-12-14T10:00:00+05:30',
    });
    const customEligible = customMinRes.eligible as Array<Record<string, unknown>>;
    expect(customEligible).toHaveLength(1);
    expect(customEligible[0].registrationId).toBe('REG-80');
    expect(customEligible[0].attendancePercent).toBe(80);
  });

  it('documents exact single doPost router, legacyCertificateVerifyDoPost_, ScriptLock risk & QR inspection', () => {
    const readme = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/README.md'),
      'utf8'
    );
    const apiContract = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/API_CONTRACT.md'),
      'utf8'
    );
    const setupGuide = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/SETUP_AND_VERIFICATION.md'),
      'utf8'
    );
    const gasSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );

    expect(gasSource).not.toMatch(/^\s*function\s+doPost\s*\(/m);
    expect(gasSource).not.toMatch(/^\s*function\s+doGet\s*\(/m);
    expect(gasSource).toContain("'checkCredentialStatus'");

    expect(readme).toContain('function legacyCertificateVerifyDoPost_(e)');
    expect(readme).toContain('return legacyCertificateVerifyDoPost_(e);');
    expect(readme).toContain('CRED_PLATFORM_ACTIONS.indexOf(parsed.action.trim()) !== -1');
    expect(readme).toContain('handleCertificateAutomationEdit(e)');
    expect(readme).toContain('runCertificateAutomation()');
    expect(readme).toContain('sendIssuedCertificateEmails_()');
    expect(readme).toContain('inspectApprovedTemplateElements()');
    expect(readme).toContain('1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM');

    expect(apiContract).toContain('Attendance Minimum Percentage');
    expect(apiContract).toContain('Duration (Minutes)');
    expect(apiContract).toContain('Certificate Eligibility');
    expect(apiContract).toContain('credIsWebinarFinished_()');

    expect(setupGuide).toContain('legacyCertificateVerifyDoPost_(e)');
    expect(setupGuide).toContain('EIH_LEGACY_ELIGIBILITY_VERIFIED');
    expect(setupGuide).toContain('EIH_QR_OBJECT_ID');
  });

  it('normalizes Google Sheets Date.toString() issueDate values without IST-to-UTC off-by-one day shifts', async () => {
    const {
      normalizeCredentialIssueDate,
      sanitizeCertificateVerificationResponse,
    } = await import('@/modules/certificates/certificate-shared');
    const { formatCredentialDisplayDate, parseIssueYearMonth } = await import(
      '@/modules/certificates/credential-sharing'
    );

    const decSheetsDate = 'Mon Dec 14 2026 00:00:00 GMT+0530 (India Standard Time)';
    const janSheetsDate = 'Fri Jan 01 2027 00:00:00 GMT+0530 (India Standard Time)';

    expect(normalizeCredentialIssueDate(decSheetsDate)).toBe('2026-12-14');
    expect(normalizeCredentialIssueDate(janSheetsDate)).toBe('2027-01-01');
    expect(formatCredentialDisplayDate(decSheetsDate)).toBe('December 14, 2026');
    expect(formatCredentialDisplayDate(janSheetsDate)).toBe('January 1, 2027');
    expect(parseIssueYearMonth(janSheetsDate)).toEqual({ year: '2027', month: '1' });

    const sanitized = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-CRED-2026-NVRGL7',
      category: 'COURSE',
      credentialTitle: 'Embedded Systems Course',
      participantName: 'Test Learner',
      issueDate: decSheetsDate,
      issuerName: 'Engineering Innovation House (EI House)',
    });
    expect(sanitized.issueDate).toBe('2026-12-14');

    const dateObj = new Date('2026-12-14T00:00:00+05:30');
    const rt = await loadGasRuntime({
      scriptProps: {},
      sheets: {
        ...buildBaseSheets(),
        CredentialRegistry: [
          [
            'certificateId',
            'tokenHash',
            'sourceKeyHash',
            'category',
            'credentialTitle',
            'participantName',
            'issueDate',
            'status',
            'deliveryState',
            'issuerName',
            'createdAt',
            'updatedAt',
            'revokedAt',
            'revocationReason',
          ],
          [
            'EIH-CRED-2026-DATE01',
            'e'.repeat(64),
            'f'.repeat(64),
            'COURSE',
            'Embedded Systems Course',
            'Test Learner',
            dateObj,
            'VALID',
            'SENT',
            'Engineering Innovation House (EI House)',
            dateObj,
            dateObj,
            '',
            '',
          ],
        ],
      },
    });

    const verified = rt.credActionVerify_({ credentialTokenHash: 'e'.repeat(64) });
    expect(verified.issueDate).toBe('2026-12-14');

    const listed = rt.credActionListCredentials_({ limit: 10 });
    const items = listed.credentials as Array<Record<string, unknown>>;
    expect(items).toHaveLength(1);
    expect(items[0].issueDate).toBe('2026-12-14');
    expect(items[0].createdAt).toBe(dateObj.toISOString());
  });

  it('supports owner-confirmed 12-col Registrations, 10-col Attendance, "60 Minutes" Duration, "20 December 2026" date, case-insensitive IDs, and excludes TEST registrations', async () => {
    const ownerSheets = buildBaseSheets({
      settings: [
        ['Webinar Name', 'PCB Design & Simulation: From Fundamentals to Manufacturing'],
        ['Organizer', 'Engineering Innovation House (EI House)'],
        ['Webinar Date', '20 December 2026'],
        ['Start Time', '5:00 PM'],
        ['Time Zone', 'Asia/Kolkata'],
        ['Duration', '60 Minutes'],
        ['Attendance Minimum Percentage', 75],
        ['Certificate System Status', 'ENABLED'],
        ['Certificate Eligibility', 'Verified Attendance'],
      ],
      registrations: [
        [
          'Registration ID',
          'Registration Timestamp',
          'Email Address',
          'Full Name',
          'WhatsApp Number',
          'City & State with Country',
          'Academic / Professional Status',
          'Educational Stream / Discipline',
          'PCB Design Experience',
          'Registration Status',
          'Confirmation Email Status',
          'Community Invitation Status',
        ],
        [
          'reg-real-01',
          '2026-12-10T10:00:00Z',
          'real.learner@domain.in',
          'Aarav Verma',
          '9999999999',
          'Noida, UP, India',
          'Student',
          'ECE',
          'Beginner',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
        [
          'REG-LEGACY-MIXED',
          '2026-12-10T10:05:00Z',
          'legacy.mixed@domain.in',
          'Kavya Nair',
          '9999999998',
          'Kochi, KL, India',
          'Engineer',
          'EEE',
          'Intermediate',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
        [
          'TEST-001',
          '2026-12-10T10:10:00Z',
          'owner.real.addr@domain.in',
          'Valid Looking Name',
          '9999999997',
          'Delhi, India',
          'Student',
          'ECE',
          'Beginner',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
        [
          'REG-TEST-EMAIL',
          '2026-12-10T10:15:00Z',
          'qa+test@domain.in',
          'QA Account',
          '9999999996',
          'Delhi, India',
          'Student',
          'ECE',
          'Beginner',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
        [
          'REG-TEST-NAME',
          '2026-12-10T10:20:00Z',
          'someone@domain.in',
          'Test User',
          '9999999995',
          'Delhi, India',
          'Student',
          'ECE',
          'Beginner',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
        [
          'REG-TEST-REMARK',
          '2026-12-10T10:25:00Z',
          'another@domain.in',
          'Another Person',
          '9999999994',
          'Delhi, India',
          'Student',
          'ECE',
          'Beginner',
          'REGISTERED',
          'SENT',
          'SENT',
        ],
      ],
      attendance: [
        [
          'Registration ID',
          'Email Address',
          'Full Name',
          'Attendance Status',
          'Join Time',
          'Leave Time',
          'Duration (Minutes)',
          'Certificate Eligibility',
          'Verified By',
          'Remarks',
        ],
        [
          'REG-REAL-01',
          'real.learner@domain.in',
          'Aarav Verma',
          'PRESENT',
          '17:00',
          '17:45',
          '45 Minutes',
          'Verified Attendance',
          'Er. Monu Prajapati',
          'Verified attendee',
        ],
        [
          'reg-legacy-mixed',
          'legacy.mixed@domain.in',
          'Kavya Nair',
          'PRESENT',
          '17:00',
          '17:58',
          58,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'TEST-001',
          'owner.real.addr@domain.in',
          'Valid Looking Name',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-TEST-EMAIL',
          'qa+test@domain.in',
          'QA Account',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-TEST-NAME',
          'someone@domain.in',
          'Test User',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-TEST-REMARK',
          'another@domain.in',
          'Another Person',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          'TEST RECORD - DO NOT ISSUE',
        ],
      ],
      certificates: [
        [
          'Certificate ID',
          'Registration ID',
          'Participant Name',
          'Email Address',
          'Webinar Title',
          'Issue Date',
          'Certificate Status',
          'PDF Link',
          'Email Delivery Status',
          'Email Sent At',
          'Error Details',
        ],
        [
          'EIH-PCB-20261221-0001',
          'reg-legacy-mixed',
          'Kavya Nair',
          'legacy.mixed@domain.in',
          'PCB Design & Simulation: From Fundamentals to Manufacturing',
          '2026-12-21',
          'ISSUED',
          '',
          'SENT',
          '',
          '',
        ],
      ],
    });

    const rt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: ownerSheets,
    });

    // Before webinar date finishes (20 Dec 2026 23:55 IST): must return empty
    const sameDayRes = rt.credActionGetEligible_({
      _referenceNow: '2026-12-20T23:55:00+05:30',
    });
    expect(sameDayRes.webinarFinished).toBe(false);
    expect(sameDayRes.eligible).toEqual([]);

    // After webinar calendar date passes (21 Dec 2026 00:05 IST): only REG-REAL-01 qualifies
    const nextDayRes = rt.credActionGetEligible_({
      _referenceNow: '2026-12-21T00:05:00+05:30',
    });
    expect(nextDayRes.success).toBe(true);
    expect(nextDayRes.webinarFinished).toBe(true);
    const eligible = nextDayRes.eligible as Array<Record<string, unknown>>;
    expect(eligible).toHaveLength(1);
    expect(eligible[0]).toMatchObject({
      registrationId: 'reg-real-01',
      credentialTitle: 'PCB Design & Simulation: From Fundamentals to Manufacturing',
      participantName: 'Aarav Verma',
      recipientEmail: 'real.learner@domain.in',
      issueDate: '2026-12-21',
      attendancePercent: 75,
    });

    // Invalid Duration unit (e.g. "60 hours") still fails closed
    const badDurRt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: {
        ...ownerSheets,
        Settings: [
          ['Webinar Name', 'PCB Design & Simulation: From Fundamentals to Manufacturing'],
          ['Webinar Date', '20 December 2026'],
          ['Time Zone', 'Asia/Kolkata'],
          ['Duration', '60 hours'],
          ['Attendance Minimum Percentage', 75],
          ['Certificate System Status', 'ENABLED'],
        ],
      },
    });
    const badDurRes = badDurRt.credActionGetEligible_({
      _referenceNow: '2026-12-21T09:00:00+05:30',
    });
    expect(badDurRes.eligible).toEqual([]);
  });

  it('validates Duration formats, explicit calendar dates, incidental "test" acceptance, Registration ID whitespace normalization, 75% boundary, and Certificates immutability', async () => {
    const rt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: buildBaseSheets(),
    });

    // 1. Duration parsing ("60", "60 Minutes", "60 minute", "60 mins", "60 min", decimals) & strict rejections
    expect(rt.credParseStrictPositiveNumber_(60)).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60')).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60 Minutes')).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60 minute')).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60 mins')).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60 min')).toBe(60);
    expect(rt.credParseStrictPositiveNumber_('60.5 Minutes')).toBe(60.5);
    expect(rt.credParseStrictPositiveNumber_('45.25 min')).toBe(45.25);

    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('0'))).toBe(true);
    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('-10 mins'))).toBe(true);
    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('60 hours'))).toBe(true);
    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('60.'))).toBe(true);
    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('.5'))).toBe(true);
    expect(Number.isNaN(rt.credParseStrictPositiveNumber_('sixty minutes'))).toBe(true);

    expect(rt.credParseAttendedMinutes_(0)).toBe(0);
    expect(rt.credParseAttendedMinutes_('45 Minutes')).toBe(45);
    expect(rt.credParseAttendedMinutes_('45.5 mins')).toBe(45.5);
    expect(Number.isNaN(rt.credParseAttendedMinutes_('45 hours'))).toBe(true);
    expect(Number.isNaN(rt.credParseAttendedMinutes_('-5 min'))).toBe(true);
    expect(Number.isNaN(rt.credParseAttendedMinutes_('invalid'))).toBe(true);

    // 2. Explicit DD Month YYYY parsing, cross-realm Date normalization & strict rejection of invalid/ambiguous strings
    expect(rt.credNormalizeWebinarDateStr_('20 December 2026', 'Asia/Kolkata')).toBe('2026-12-20');
    expect(rt.credNormalizeWebinarDateStr_('5 January 2026', 'Asia/Kolkata')).toBe('2026-01-05');
    expect(
      rt.credNormalizeWebinarDateStr_(new Date('2026-12-20T00:00:00+05:30'), 'Asia/Kolkata')
    ).toBe('2026-12-20');
    expect(rt.credNormalizeWebinarDateStr_('31 February 2026', 'Asia/Kolkata')).toBe('');
    expect(rt.credNormalizeWebinarDateStr_('2026-02-30', 'Asia/Kolkata')).toBe('');
    expect(rt.credNormalizeWebinarDateStr_('01/02/2026', 'Asia/Kolkata')).toBe('');
    expect(rt.credNormalizeWebinarDateStr_('20-12-2026', 'Asia/Kolkata')).toBe('');
    expect(rt.credNormalizeWebinarDateStr_('ambiguous date', 'Asia/Kolkata')).toBe('');

    // 3. Registration ID normalization helper
    expect(rt.credNormalizeRegistrationId_('  reg-real-01  ')).toBe('REG-REAL-01');
    expect(rt.credNormalizeRegistrationId_('reg   02')).toBe('REG 02');

    // 4. End-to-end eligibility: incidental "test" acceptance, explicit TEST markers rejection,
    //    case/whitespace Registration ID matching, 75% boundary, manual verification, and untouched 11-col Certificates
    const certificatesBefore = [
      [
        'Certificate ID',
        'Registration ID',
        'Participant Name',
        'Email Address',
        'Webinar Title',
        'Issue Date',
        'Certificate Status',
        'PDF Link',
        'Email Delivery Status',
        'Email Sent At',
        'Error Details',
      ],
      [
        'EIH-PCB-20261221-0009',
        '  reg-issued-ws  ',
        'Already Issued User',
        'issued.ws@domain.in',
        'PCB Design & Simulation: From Fundamentals to Manufacturing',
        '2026-12-21',
        'ISSUED',
        '',
        'SENT',
        '',
        '',
      ],
    ];
    const certificatesSnapshot = JSON.parse(JSON.stringify(certificatesBefore));

    const edgeSheets = buildBaseSheets({
      settings: [
        ['Webinar Name', 'PCB Design & Simulation: From Fundamentals to Manufacturing'],
        ['Webinar Date', '20 December 2026'],
        ['Time Zone', 'Asia/Kolkata'],
        ['Duration', '60 mins'],
        ['Attendance Minimum Percentage', 75],
        ['Certificate System Status', 'ENABLED'],
      ],
      registrations: [
        ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
        // Legitimate participant with incidental "test" substrings + whitespace/case mismatch in ID + exact 75% (45 mins)
        ['  reg-incidental-01  ', 'protester.member@domain.in', 'Testimony Contest', 'REGISTERED'],
        // Below 75% (44.9 / 60 = 74.83%) -> excluded
        ['REG-BELOW-75', 'below75@domain.in', 'Below Boundary', 'REGISTERED'],
        // Issued in Certificates with different case/whitespace -> excluded
        ['REG-ISSUED-WS', 'issued.ws@domain.in', 'Already Issued User', 'REGISTERED'],
        // Explicit TEST markers in each field -> all excluded
        ['REG-TEST-VERIFIER', 'real1@domain.in', 'Real Name One', 'REGISTERED'],
        ['  TEST   002 ', 'real2@domain.in', 'Real Name Two', 'REGISTERED'],
        ['REG-REAL-03', 'test.qa@domain.in', 'Real Name Three', 'REGISTERED'],
        ['REG-REAL-04', 'real4@domain.in', '  [TEST]   Candidate  ', 'REGISTERED'],
        ['REG-REAL-05', 'real5@domain.in', 'Real Name Five', 'REGISTERED'],
        // Invalid attendance unit -> excluded
        ['REG-BAD-UNIT', 'badunit@domain.in', 'Bad Unit User', 'REGISTERED'],
      ],
      attendance: [
        [
          'Registration ID',
          'Email Address',
          'Full Name',
          'Attendance Status',
          'Join Time',
          'Leave Time',
          'Duration (Minutes)',
          'Certificate Eligibility',
          'Verified By',
          'Remarks',
        ],
        [
          'REG-INCIDENTAL-01',
          'protester.member@domain.in',
          'Testimony Contest',
          'PRESENT',
          '17:00',
          '17:45',
          '45 min',
          'Verified Attendance',
          'Er. Monu Prajapati',
          'Attended latest PCB session',
        ],
        [
          'REG-BELOW-75',
          'below75@domain.in',
          'Below Boundary',
          'PRESENT',
          '17:00',
          '17:44',
          44.9,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-ISSUED-WS',
          'issued.ws@domain.in',
          'Already Issued User',
          'PRESENT',
          '17:00',
          '17:55',
          55,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-TEST-VERIFIER',
          'real1@domain.in',
          'Real Name One',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'TEST',
          '',
        ],
        [
          'TEST 002',
          'real2@domain.in',
          'Real Name Two',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-REAL-03',
          'test.qa@domain.in',
          'Real Name Three',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-REAL-04',
          'real4@domain.in',
          '[TEST] Candidate',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
        [
          'REG-REAL-05',
          'real5@domain.in',
          'Real Name Five',
          'PRESENT',
          '17:00',
          '18:00',
          60,
          'Verified Attendance',
          'Er. Monu Prajapati',
          '  test   record  ',
        ],
        [
          'REG-BAD-UNIT',
          'badunit@domain.in',
          'Bad Unit User',
          'PRESENT',
          '17:00',
          '18:00',
          '1 hour',
          'Verified Attendance',
          'Er. Monu Prajapati',
          '',
        ],
      ],
      certificates: certificatesBefore,
    });

    const edgeRt = await loadGasRuntime({
      scriptProps: { EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true' },
      sheets: edgeSheets,
    });
    const edgeRes = edgeRt.credActionGetEligible_({
      _referenceNow: '2026-12-21T09:00:00+05:30',
    });
    const edgeEligible = edgeRes.eligible as Array<Record<string, unknown>>;
    expect(edgeEligible).toHaveLength(1);
    expect(edgeEligible[0]).toMatchObject({
      registrationId: 'reg-incidental-01',
      participantName: 'Testimony Contest',
      recipientEmail: 'protester.member@domain.in',
      attendancePercent: 75,
    });

    // Legacy 11-column Certificates sheet remains completely untouched
    expect(edgeSheets.Certificates).toEqual(certificatesSnapshot);
  });

  it('enforces fail-closed template routing across WEBINAR, non-WEBINAR, missing config, invalid keys, and unauthorized IDs', async () => {
    const NEUTRAL_ID = '1NeutralValidTemplateCopyIdForTest123456';
    const COURSE_ID = '1CourseSpecificTemplateCopyIdForTest1234';

    // 1. Missing non-webinar template configuration fails closed BEFORE touching DriveApp
    const unconfiguredRt = await loadGasRuntime({
      scriptProps: {},
      sheets: buildBaseSheets(),
    });
    expect(unconfiguredRt.credResolveRenderTemplate_('WEBINAR', undefined)).toEqual({
      ok: true,
      templateId: '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM',
      templateKey: 'WEBINAR',
    });
    expect(unconfiguredRt.credResolveRenderTemplate_('WEBINAR', '  webinar ')).toEqual({
      ok: true,
      templateId: '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM',
      templateKey: 'WEBINAR',
    });
    for (const cat of ['COURSE', 'INTERNSHIP', 'WORKSHOP', 'TRAINING', 'ACHIEVEMENT', 'OTHER']) {
      const res = unconfiguredRt.credResolveRenderTemplate_(cat, cat);
      expect(res.ok).toBe(false);
      expect(res.code).toBe('TEMPLATE_NOT_CONFIGURED');

      const renderRes = unconfiguredRt.credActionRenderPdf_({
        certificateId: 'EIH-CRED-2026-TMPL01',
        qrPngBase64: 'ZmFrZQ==',
        templateKey: cat,
        fields: { category: cat, participantName: 'Test', credentialTitle: 'Course' },
      });
      expect(renderRes.success).toBe(false);
      expect(renderRes.code).toBe('TEMPLATE_NOT_CONFIGURED');
    }

    // 2. Non-WEBINAR routing with EIH_NEUTRAL_TEMPLATE_ID & EIH_TEMPLATE_ID_<KEY>
    const configuredRt = await loadGasRuntime({
      scriptProps: {
        EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID,
        EIH_TEMPLATE_ID_COURSE: COURSE_ID,
        EIH_TEMPLATE_ID_WEBINAR_PRO: '1WebinarCustomTemplateCopyIdForTest1234',
      },
      sheets: buildBaseSheets(),
    });
    expect(configuredRt.credResolveRenderTemplate_('COURSE', 'course')).toEqual({
      ok: true,
      templateId: COURSE_ID,
      templateKey: 'COURSE',
    });
    expect(configuredRt.credResolveRenderTemplate_('INTERNSHIP', undefined)).toEqual({
      ok: true,
      templateId: NEUTRAL_ID,
      templateKey: 'INTERNSHIP',
    });
    expect(configuredRt.credResolveRenderTemplate_('WORKSHOP', 'general')).toEqual({
      ok: true,
      templateId: NEUTRAL_ID,
      templateKey: 'GENERAL',
    });
    expect(configuredRt.credResolveRenderTemplate_('WEBINAR', 'webinar_pro')).toEqual({
      ok: true,
      templateId: '1WebinarCustomTemplateCopyIdForTest1234',
      templateKey: 'WEBINAR_PRO',
    });
    // Explicit custom key without configured Script Property must NOT silently fall back to neutral
    expect(configuredRt.credResolveRenderTemplate_('COURSE', 'COURSE_V2').code).toBe(
      'TEMPLATE_NOT_CONFIGURED'
    );
    expect(configuredRt.credResolveRenderTemplate_('WEBINAR', 'WEBINAR_MISSING').code).toBe(
      'TEMPLATE_NOT_CONFIGURED'
    );

    // 3. Invalid templateKey formats & categories fail closed
    expect(configuredRt.credResolveRenderTemplate_('COURSE', '../etc/passwd').code).toBe(
      'INVALID_TEMPLATE_KEY'
    );
    expect(configuredRt.credResolveRenderTemplate_('COURSE', 'BAD KEY!').code).toBe(
      'INVALID_TEMPLATE_KEY'
    );
    expect(configuredRt.credResolveRenderTemplate_('COURSE', 12345).code).toBe(
      'INVALID_TEMPLATE_KEY'
    );
    expect(configuredRt.credResolveRenderTemplate_('UNKNOWN_CAT', 'COURSE').code).toBe(
      'INVALID_TEMPLATE_KEY'
    );

    // 4. Unauthorized template IDs: WEBINAR key for COURSE, master ID, webinar template ID for non-webinar, malformed ID
    expect(configuredRt.credResolveRenderTemplate_('COURSE', 'WEBINAR').code).toBe(
      'UNAUTHORIZED_TEMPLATE_ID'
    );
    const masterLeakRt = await loadGasRuntime({
      scriptProps: {
        EIH_NEUTRAL_TEMPLATE_ID: '1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw',
      },
      sheets: buildBaseSheets(),
    });
    expect(masterLeakRt.credResolveRenderTemplate_('COURSE', 'COURSE').code).toBe(
      'UNAUTHORIZED_TEMPLATE_ID'
    );
    const webinarLeakRt = await loadGasRuntime({
      scriptProps: {
        EIH_NEUTRAL_TEMPLATE_ID: '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM',
        EIH_TEMPLATE_ID_WORKSHOP: 'too-short',
      },
      sheets: buildBaseSheets(),
    });
    expect(webinarLeakRt.credResolveRenderTemplate_('COURSE', 'COURSE').code).toBe(
      'UNAUTHORIZED_TEMPLATE_ID'
    );
    expect(webinarLeakRt.credResolveRenderTemplate_('WORKSHOP', 'WORKSHOP').code).toBe(
      'UNAUTHORIZED_TEMPLATE_ID'
    );

    // 5. Node.js issueUniversalCredential propagates TEMPLATE_NOT_CONFIGURED cleanly
    vi.stubEnv('GAS_CERT_VERIFY_SECRET', 'test-server-secret-value');
    vi.stubEnv(
      'GAS_CERT_VERIFY_URL',
      'https://script.google.com/macros/s/AKfycbz-test-deployment/exec'
    );
    const markPayloads: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-TMPL99',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: false,
            code: 'TEMPLATE_NOT_CONFIGURED',
            message: 'Category-neutral template not configured.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'markDeliveryStatus') {
        markPayloads.push(parsed);
      }
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const nodeResult = await issueUniversalCredential({
      eventId: 'COURSE-TMPL-TEST-1',
      category: 'COURSE',
      credentialTitle: 'Embedded C Course',
      participantName: 'Aarav Verma',
      recipientEmail: 'aarav@domain.in',
      issueDate: '2026-12-14',
    });
    expect(nodeResult.ok).toBe(false);
    expect(nodeResult.outcome).toBe('PDF_FAILED');
    expect(nodeResult.message).toContain('EIH_NEUTRAL_TEMPLATE_ID');
    expect(markPayloads[0]?.errorCode).toBe('TEMPLATE_NOT_CONFIGURED');

    // 6. credResolveQrPlacement_ supports EIH_NEUTRAL_QR_OBJECT_ID and fails closed if missing
    const neutralQrSlide = {
      pageElements: [
        {
          objectId: 'SLIDES_NEUTRAL_QR_99',
          image: {},
          title: 'QR Verification',
          size: { width: { magnitude: 1270000 }, height: { magnitude: 1270000 } },
          transform: { scaleX: 1, scaleY: 1, translateX: 2540000, translateY: 3810000 },
        },
      ],
    };
    const neutralQrRt = await loadGasRuntime({
      scriptProps: {
        EIH_QR_OBJECT_ID: 'SLIDES_API646199838_0',
        EIH_NEUTRAL_QR_OBJECT_ID: 'SLIDES_NEUTRAL_QR_99',
      },
      sheets: buildBaseSheets(),
    });
    expect(neutralQrRt.credResolveQrPlacement_(neutralQrSlide, true)).toMatchObject({
      ok: true,
      objectId: 'SLIDES_NEUTRAL_QR_99',
    });
    expect(neutralQrRt.credResolveQrPlacement_(neutralQrSlide, false)).toMatchObject({
      ok: false,
      code: 'QR_PLACEHOLDER_NOT_FOUND',
    });
  });

  it('loads backup/Code.gs and CredentialPlatform.gs together with zero collisions, routes all 8 actions + legacy EIH-PCB verify, and matches Code.gs attendance math', async () => {
    const vm = await import('node:vm');
    const nodeCrypto = await import('node:crypto');
    const codeGsSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/backup/Code.gs'),
      'utf8'
    );
    const credGsSource = fs.readFileSync(
      path.resolve(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs'),
      'utf8'
    );

    // 1. Verify zero duplicate global function declarations
    const codeFns = Array.from(codeGsSource.matchAll(/^\s*function\s+([A-Za-z0-9_$]+)\s*\(/gm)).map(
      (m) => m[1]
    );
    const credFns = Array.from(credGsSource.matchAll(/^\s*function\s+([A-Za-z0-9_$]+)\s*\(/gm)).map(
      (m) => m[1]
    );
    expect(codeFns.filter((fn) => credFns.includes(fn))).toEqual([]);
    expect(codeFns).toContain('doPost');
    expect(codeFns).toContain('legacyCertificateVerifyDoPost_');
    expect(credFns).not.toContain('doPost');
    expect(credFns).not.toContain('doGet');

    // 2. Load both files together in a single Apps Script V8 VM context and test live routing
    const sheetsData: Record<string, unknown[][]> = {
      ...buildBaseSheets({
        settings: [
          ['Webinar Name', 'PCB Design & Simulation: From Fundamentals to Manufacturing'],
          ['Webinar Date', '20 December 2026'],
          ['Time Zone', 'Asia/Kolkata'],
          ['Duration', 60.8],
          ['Attendance Minimum Percentage', 75],
          ['Certificate System Status', 'ENABLED'],
        ],
        registrations: [
          ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
          ['REG-FLOAT-75', 'float75@domain.in', 'Float Exact', 'REGISTERED'],
          ['REG-OVER-DUR', 'over@domain.in', 'Over Duration', 'REGISTERED'],
        ],
        attendance: [
          [
            'Registration ID',
            'Email Address',
            'Full Name',
            'Attendance Status',
            'Join Time',
            'Leave Time',
            'Duration (Minutes)',
            'Certificate Eligibility',
            'Verified By',
            'Remarks',
          ],
          [
            'REG-FLOAT-75',
            'float75@domain.in',
            'Float Exact',
            'PRESENT',
            '17:00',
            '17:46',
            45.6, // (45.6 / 60.8) * 100 === 74.99999999999999 in IEEE-754 -> must pass with 1e-9 epsilon
            'Verified Attendance',
            'Er. Monu Prajapati',
            '',
          ],
          [
            'REG-OVER-DUR',
            'over@domain.in',
            'Over Duration',
            'PRESENT',
            '17:00',
            '18:10',
            65, // > 60.8 total -> blocked like Code.gs calculateCertificateAttendance_
            'Verified Attendance',
            'Er. Monu Prajapati',
            '',
          ],
        ],
        certificates: [
          [
            'Certificate ID',
            'Registration ID',
            'Participant Name',
            'Email Address',
            'Webinar Title',
            'Issue Date',
            'Certificate Status',
            'PDF Link',
            'Email Delivery Status',
            'Email Sent At',
            'Error Details',
          ],
          [
            'EIH-PCB-20261212-0001',
            'REG-LEGACY-1',
            'Legacy Learner',
            'legacy@domain.in',
            'PCB Design & DFM',
            '2026-12-12',
            'ISSUED',
            'https://drive.google.com/file/d/fake/view',
            'SENT',
            '2026-12-12',
            '',
          ],
        ],
      }),
      CredentialRegistry: [
        [
          'certificateId',
          'tokenHash',
          'sourceKeyHash',
          'category',
          'credentialTitle',
          'participantName',
          'issueDate',
          'status',
          'deliveryState',
          'issuerName',
          'createdAt',
          'updatedAt',
          'revokedAt',
          'revocationReason',
        ],
      ],
    };

    const makeSheet = (name: string, rows: unknown[][]) => ({
      getName: () => name,
      getLastRow: () => rows.length,
      getLastColumn: () => (rows[0] ? rows[0].length : 0),
      getDataRange: () => ({ getValues: () => rows.map((r) => [...r]) }),
      getRange: (row: number, col: number, numRows: number, numCols: number) => ({
        getValues: () =>
          rows.slice(row - 1, row - 1 + numRows).map((r) => r.slice(col - 1, col - 1 + numCols)),
      }),
      appendRow: (row: unknown[]) => rows.push(row),
    });

    const propsMap: Record<string, string> = {
      EIH_CERT_VERIFY_SECRET: 'combined-test-secret-999',
      EIH_LEGACY_ELIGIBILITY_VERIFIED: 'true',
    };

    const sandbox: Record<string, unknown> = {
      console,
      Logger: { log: () => undefined },
      SpreadsheetApp: {
        openById: () => ({
          getSheetByName: (name: string) =>
            sheetsData[name] ? makeSheet(name, sheetsData[name]) : null,
        }),
        flush: () => undefined,
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => (k in propsMap ? propsMap[k] : null),
          setProperty: (k: string, v: string) => {
            propsMap[k] = String(v);
          },
        }),
      },
      LockService: {
        getScriptLock: () => ({
          waitLock: () => undefined,
          tryLock: () => true,
          releaseLock: () => undefined,
        }),
      },
      Utilities: {
        DigestAlgorithm: { SHA_256: 'SHA_256' },
        Charset: { UTF_8: 'UTF_8' },
        computeDigest: (_alg: string, input: string) => {
          const buf = nodeCrypto.createHash('sha256').update(String(input), 'utf8').digest();
          return Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
        },
        formatDate: (date: Date, timeZone: string, format: string) => {
          if (format === 'yyyy-MM-dd') {
            return new Intl.DateTimeFormat('en-CA', {
              timeZone: timeZone || 'Asia/Kolkata',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            }).format(date);
          }
          return date.toISOString();
        },
      },
      Session: { getScriptTimeZone: () => 'Asia/Kolkata' },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt: string) => ({
          _txt: txt,
          setMimeType: () => ({ getContent: () => txt }),
        }),
      },
    };

    vm.createContext(sandbox);
    vm.runInContext(codeGsSource, sandbox);
    vm.runInContext(credGsSource, sandbox);

    const doPost = sandbox.doPost as (e: unknown) => { getContent: () => string };

    // A. Route legacy EIH-PCB verification via Code.gs doPost -> legacyCertificateVerifyDoPost_
    const legacyRes = JSON.parse(
      doPost({
        postData: {
          contents: JSON.stringify({
            token: 'combined-test-secret-999',
            certificateId: 'EIH-PCB-20261212-0001',
          }),
        },
      }).getContent()
    );
    expect(legacyRes).toMatchObject({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-PCB-20261212-0001',
      participantName: 'Legacy Learner',
      webinarTitle: 'PCB Design & DFM',
      issueDate: '2026-12-12',
    });

    // B. Route Universal Credential Platform actions via Code.gs doPost -> credHandleDoPost_
    const listRes = JSON.parse(
      doPost({
        postData: {
          contents: JSON.stringify({
            token: 'combined-test-secret-999',
            action: 'listCredentials',
            limit: 5,
          }),
        },
      }).getContent()
    );
    expect(listRes).toEqual({ success: true, initialized: true, credentials: [] });

    // C. Verify float epsilon (45.6 / 60.8 = 75%) and attended > total rejection
    const eligRes = (
      sandbox.credActionGetEligible_ as (p: Record<string, unknown>) => Record<string, unknown>
    )({ _referenceNow: '2026-12-21T09:00:00+05:30' });
    const eligibleList = eligRes.eligible as Array<Record<string, unknown>>;
    expect(eligibleList).toHaveLength(1);
    expect(eligibleList[0].registrationId).toBe('REG-FLOAT-75');
    expect(eligibleList[0].attendancePercent).toBe(75);
  });

  it('validates all 7 credential category routes, inspects neutral templates for leftover WEBINAR artwork/missing IDs, and fails closed in renderPdf', async () => {
    const NEUTRAL_ID = '1NeutralValidTemplateCopyIdForTest123456';
    const ALL_NON_WEBINAR = [
      'COURSE',
      'INTERNSHIP',
      'WORKSHOP',
      'TRAINING',
      'ACHIEVEMENT',
      'OTHER',
    ] as const;

    // 1. All 7 category routes: WEBINAR uses approved template; all 6 non-WEBINAR fail closed when unconfigured and route when configured
    const configuredRt = await loadGasRuntime({
      scriptProps: {
        EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID,
      },
      sheets: buildBaseSheets(),
    });
    expect(configuredRt.credResolveRenderTemplate_('WEBINAR', undefined)).toEqual({
      ok: true,
      templateId: '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM',
      templateKey: 'WEBINAR',
    });
    for (const cat of ALL_NON_WEBINAR) {
      expect(configuredRt.credResolveRenderTemplate_(cat, undefined)).toEqual({
        ok: true,
        templateId: NEUTRAL_ID,
        templateKey: cat,
      });
      expect(configuredRt.credResolveRenderTemplate_(cat, 'WEBINAR').code).toBe(
        'UNAUTHORIZED_TEMPLATE_ID'
      );
    }

    // 2. inspectNeutralTemplateElements detects static WEBINAR artwork leaks & missing dynamic IDs, and passes when clean
    const makeShape = (objectId: string, text: string) => ({
      objectId,
      shape: {
        text: { textElements: [{ textRun: { content: text } }] },
      },
    });
    const qrImg = {
      objectId: 'SLIDES_NEUTRAL_QR_01',
      image: {},
      title: 'QR Verification',
      size: { width: { magnitude: 1270000 }, height: { magnitude: 1270000 } },
      transform: { scaleX: 1, scaleY: 1, translateX: 2540000, translateY: 3810000 },
    };

    const leakySlides = [
      makeShape('p1_i51', 'Participant Name'),
      makeShape('p1_i53', 'Program Title'),
      makeShape('p1_i44', 'EIH-CRED-2026-0001'),
      makeShape('p1_i22', '2026-12-14'),
      makeShape('static_badge', 'WEBINAR'),
      makeShape('static_footer', 'Awarded for VERIFIED ATTENDANCE'),
      qrImg,
    ];
    const leakyRt = await loadGasRuntime({
      scriptProps: { EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID },
      sheets: buildBaseSheets(),
      extraSandbox: {
        Slides: {
          Presentations: {
            get: () => ({ slides: [{ objectId: 'p1', pageElements: leakySlides }] }),
          },
        },
      },
    });
    const leakyInspection = leakyRt.inspectNeutralTemplateElements();
    const leakyValidation = leakyInspection.validation as Record<string, unknown>;
    expect(leakyValidation.ready).toBe(false);
    expect(leakyValidation.missingRequiredShapeIds).toEqual([]);
    expect((leakyValidation.staticWebinarTextLeaks as unknown[]).length).toBe(2);

    const cleanSlides = [
      makeShape('p1_i51', 'Participant Name'),
      makeShape('p1_i53', 'Program Title'),
      makeShape('p1_i54', '14 December 2026'),
      makeShape('p1_i44', 'EIH-CRED-2026-0001'),
      makeShape('p1_i22', '2026-12-14'),
      makeShape('static_badge', 'CERTIFICATE OF ACHIEVEMENT'),
      makeShape('static_footer', 'Issued upon verified program completion.'),
      qrImg,
    ];
    let trashedCount = 0;
    const cleanRt = await loadGasRuntime({
      scriptProps: { EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID },
      sheets: buildBaseSheets(),
      extraSandbox: {
        Slides: {
          Presentations: {
            get: () => ({ slides: [{ objectId: 'p1', pageElements: cleanSlides }] }),
          },
        },
      },
    });
    const cleanInspection = cleanRt.inspectNeutralTemplateElements();
    const cleanValidation = cleanInspection.validation as Record<string, unknown>;
    expect(cleanValidation.ready).toBe(true);
    expect(cleanValidation.optionalAttendanceShapePresent).toBe(false);
    expect(cleanValidation.staticWebinarTextLeaks).toEqual([]);

    // 3. credActionRenderPdf_ fails closed with TEMPLATE_WEBINAR_ARTWORK_DETECTED or TEMPLATE_FIELDS_MISSING and trashes temp copy
    const failArtworkRt = await loadGasRuntime({
      scriptProps: { EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID },
      sheets: buildBaseSheets(),
      extraSandbox: {
        DriveApp: {
          getFileById: () => ({
            makeCopy: () => ({
              getId: () => 'temp-copy-id-1',
            }),
            setTrashed: (flag: boolean) => {
              if (flag) trashedCount += 1;
            },
          }),
        },
        Slides: {
          Presentations: {
            get: () => ({ slides: [{ objectId: 'p1', pageElements: leakySlides }] }),
          },
        },
      },
    });
    const artworkRes = failArtworkRt.credActionRenderPdf_({
      certificateId: 'EIH-CRED-2026-ARTWK1',
      qrPngBase64: 'ZmFrZQ==',
      fields: { category: 'COURSE', participantName: 'Test', credentialTitle: 'PCB Course' },
    });
    expect(artworkRes.success).toBe(false);
    expect(artworkRes.code).toBe('TEMPLATE_WEBINAR_ARTWORK_DETECTED');
    expect(trashedCount).toBe(1);

    const missingFieldsRt = await loadGasRuntime({
      scriptProps: { EIH_NEUTRAL_TEMPLATE_ID: NEUTRAL_ID },
      sheets: buildBaseSheets(),
      extraSandbox: {
        DriveApp: {
          getFileById: () => ({
            makeCopy: () => ({
              getId: () => 'temp-copy-id-2',
            }),
            setTrashed: (flag: boolean) => {
              if (flag) trashedCount += 1;
            },
          }),
        },
        Slides: {
          Presentations: {
            get: () => ({
              slides: [{ objectId: 'p1', pageElements: [makeShape('p1_i53', 'Title Only'), qrImg] }],
            }),
          },
        },
      },
    });
    const missingFieldsRes = missingFieldsRt.credActionRenderPdf_({
      certificateId: 'EIH-CRED-2026-MISF01',
      qrPngBase64: 'ZmFrZQ==',
      fields: { category: 'COURSE', participantName: 'Test', credentialTitle: 'PCB Course' },
    });
    expect(missingFieldsRes.success).toBe(false);
    expect(missingFieldsRes.code).toBe('TEMPLATE_FIELDS_MISSING');
    expect(trashedCount).toBe(2);

    // 4. Node issueUniversalCredential maps TEMPLATE_WEBINAR_ARTWORK_DETECTED and TEMPLATE_FIELDS_MISSING cleanly
    vi.stubEnv('GAS_CERT_VERIFY_SECRET', 'test-server-secret-value');
    vi.stubEnv(
      'GAS_CERT_VERIFY_URL',
      'https://script.google.com/macros/s/AKfycbz-test-deployment/exec'
    );
    for (const errCode of ['TEMPLATE_WEBINAR_ARTWORK_DETECTED', 'TEMPLATE_FIELDS_MISSING']) {
      const recordedAuditCodes: string[] = [];
      global.fetch = vi.fn(async (_url, init) => {
        const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
        if (body.action === 'reserveCredential') {
          return new Response(
            JSON.stringify({
              success: true,
              outcome: 'CREATED',
              certificateId: 'EIH-CRED-2026-NODE99',
              status: 'VALID',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (body.action === 'renderPdf') {
          return new Response(
            JSON.stringify({ success: false, code: errCode, message: 'Failed cleanly.' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (body.action === 'markDeliveryStatus') {
          recordedAuditCodes.push(String(body.errorCode || ''));
        }
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }) as typeof fetch;

      const issueRes = await issueUniversalCredential({
        eventId: 'COURSE-GUARD-1',
        category: 'COURSE',
        credentialTitle: 'Embedded C Course',
        participantName: 'Aarav Verma',
        recipientEmail: 'aarav@domain.in',
        issueDate: '2026-12-14',
      });
      expect(issueRes.ok).toBe(false);
      expect(issueRes.outcome).toBe('PDF_FAILED');
      expect(recordedAuditCodes[0]).toBe(errCode);
    }
  });

  it('keeps placeholder Resend API keys fail-closed and completes controlled owner email E2E with PDF attachment and SENT mark when mocked active', async () => {
    vi.stubEnv('GAS_CERT_VERIFY_SECRET', 'test-server-secret-value');
    vi.stubEnv(
      'GAS_CERT_VERIFY_URL',
      'https://script.google.com/macros/s/AKfycbz-test-deployment/exec'
    );

    const samplePayload = {
      to: 'eihouseindia@gmail.com',
      credential: {
        success: true,
        valid: true,
        status: 'VALID' as const,
        certificateId: 'EIH-CRED-2026-MAIL01',
        category: 'COURSE' as const,
        credentialTitle: 'Controlled Email Test Course',
        webinarTitle: null,
        participantName: 'Owner Test Learner',
        issueDate: '2026-12-14',
        issuerName: 'Engineering Innovation House (EI House)',
      },
      credentialUrl: 'https://eihouseindia.in/credentials/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG',
      pdfBuffer: Buffer.from('%PDF-1.4\n', 'utf8'),
      pdfFileName: 'EIH-CRED-2026-MAIL01.pdf',
    };

    // Placeholder key must NOT send email
    vi.stubEnv('RESEND_API_KEY', 're_YOUR_RESEND_API_KEY');
    vi.stubEnv('RESEND_API_MAIN', '');
    vi.stubEnv('EMAIL_PROVIDER_API_KEY', '');
    const placeholderRes = await credentialEmail.sendCredentialIssuedEmail(samplePayload);
    expect(placeholderRes).toMatchObject({ sent: false, provider: 'unconfigured' });

    // Controlled full issuance E2E with mocked pre-email check + owner email dispatch + SENT status update
    const emailSpy = vi
      .spyOn(credentialEmail, 'sendCredentialIssuedEmail')
      .mockResolvedValueOnce({ sent: true, provider: 'resend', id: 're_mock_owner_001' });

    const gasActions: Array<Record<string, unknown>> = [];
    global.fetch = vi.fn(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      gasActions.push(parsed);
      if (parsed.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            outcome: 'CREATED',
            certificateId: 'EIH-CRED-2026-MAIL02',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'renderPdf') {
        return new Response(
          JSON.stringify({
            success: true,
            pdfBase64: Buffer.from('%PDF-1.4\nMockPdf').toString('base64'),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'checkCredentialStatus') {
        return new Response(
          JSON.stringify({
            success: true,
            certificateId: 'EIH-CRED-2026-MAIL02',
            status: 'VALID',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (parsed.action === 'markDeliveryStatus') {
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ success: false }), { status: 400 });
    }) as typeof fetch;

    const e2eResult = await issueUniversalCredential({
      eventId: 'OWNER-EMAIL-E2E-1',
      category: 'COURSE',
      credentialTitle: 'Controlled Email Verification Course',
      participantName: 'Owner Test Learner',
      recipientEmail: 'eihouseindia@gmail.com',
      issueDate: '2026-12-14',
    });

    expect(e2eResult.ok).toBe(true);
    expect(e2eResult.outcome).toBe('ISSUED');
    expect(emailSpy).toHaveBeenCalledTimes(1);
    const emailArg = emailSpy.mock.calls[0]?.[0];
    expect(emailArg?.to).toBe('eihouseindia@gmail.com');
    expect(emailArg?.pdfFileName).toBe('EIH-CRED-2026-MAIL02.pdf');
    expect(emailArg?.credentialUrl).toMatch(/^https:\/\/eihouseindia\.in\/credentials\/[A-Za-z0-9_-]{43}$/);
    expect(gasActions.map((a) => a.action)).toEqual([
      'reserveCredential',
      'renderPdf',
      'checkCredentialStatus',
      'markDeliveryStatus',
    ]);
    expect(gasActions[3]).toMatchObject({
      action: 'markDeliveryStatus',
      certificateId: 'EIH-CRED-2026-MAIL02',
      deliveryState: 'SENT',
    });

    // Placeholder RESEND_API_MAIN must not shadow a real RESEND_API_KEY
    vi.stubEnv('EMAIL_PROVIDER_API_KEY', '');
    vi.stubEnv('RESEND_API_MAIN', 're_YOUR_RESEND_API_KEY');
    vi.stubEnv('RESEND_API_KEY', 're_live_mock_non_placeholder_key');
    global.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ id: 're_mock_fallback_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    ) as typeof fetch;
    const fallbackSendRes = await credentialEmail.sendCredentialIssuedEmail(samplePayload);
    expect(fallbackSendRes).toMatchObject({
      sent: true,
      provider: 'resend',
      id: 're_mock_fallback_1',
    });
  });

  it('rejects placeholder FIREBASE_PRIVATE_KEY in isFirebaseAdminConfigured while keeping admin routes fail-closed', () => {
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT_KEY', '');
    vi.stubEnv('FIREBASE_PROJECT_ID', 'eihouseindia');
    vi.stubEnv('FIREBASE_CLIENT_EMAIL', 'firebase-adminsdk@eihouseindia.iam.gserviceaccount.com');
    vi.stubEnv(
      'FIREBASE_PRIVATE_KEY',
      '-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n'
    );
    expect(isFirebaseAdminConfigured()).toBe(false);

    vi.stubEnv(
      'FIREBASE_PRIVATE_KEY',
      '-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQTestMockKeyMaterial\n-----END PRIVATE KEY-----\n'
    );
    expect(isFirebaseAdminConfigured()).toBe(true);
  });

  it('creates an idempotent category-neutral Slides copy preserving required objectIds and validates before setting EIH_NEUTRAL_TEMPLATE_ID', async () => {
    const APPROVED_ID = '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM';
    const NEW_COPY_ID = '1GeneratedNeutralCopyIdForTest1234567890';
    const driveFiles: Record<
      string,
      { id: string; name: string; trashed: boolean; elements: Array<Record<string, unknown>> }
    > = {
      [APPROVED_ID]: {
        id: APPROVED_ID,
        name: 'Approved Webinar Certificate',
        trashed: false,
        elements: [],
      },
    };
    const makeShapeEl = (objectId: string, text: string) => ({
      objectId,
      shape: { text: { textElements: [{ textRun: { content: text } }] } },
    });
    const seedWebinarElements = () => [
      makeShapeEl('p1_i51', 'Participant Name'),
      makeShapeEl('p1_i53', 'Webinar Title'),
      makeShapeEl('p1_i54', '20 December 2026'),
      makeShapeEl('p1_i26', '95.0%'),
      makeShapeEl('p1_i44', 'EIH-PCB-20261220-0001'),
      makeShapeEl('p1_i22', 'ISSUE DATE: 20 December 2026'),
      makeShapeEl('static_badge', 'WEBINAR'),
      makeShapeEl('static_date_label', 'WEBINAR DATE'),
      makeShapeEl('static_att_label', 'VERIFIED ATTENDANCE'),
      makeShapeEl(
        'static_footer',
        'This certificate confirms participation in an EI House technical webinar. Attendance is calculated from verified session records. This is not a degree qualification.'
      ),
      {
        objectId: 'SLIDES_API646199838_0',
        image: {},
        size: { width: { magnitude: 48 * 12700 }, height: { magnitude: 48 * 12700 } },
        transform: { scaleX: 1, scaleY: 1, translateX: 397 * 12700, translateY: 500 * 12700 },
      },
    ];
    let makeCopyCount = 0;

    const rt = await loadGasRuntime({
      scriptProps: {
        EIH_APPROVED_TEMPLATE_ID: APPROVED_ID,
        EIH_QR_OBJECT_ID: 'SLIDES_API646199838_0',
        EIH_CERT_VERIFY_SECRET: 'test-secret-keep-unchanged',
      },
      sheets: buildBaseSheets(),
      extraSandbox: {
        DriveApp: {
          getFileById: (id: string) => {
            const f = driveFiles[id];
            if (!f) throw new Error('Not found: ' + id);
            return {
              getId: () => f.id,
              getName: () => f.name,
              isTrashed: () => f.trashed,
              makeCopy: (name: string) => {
                makeCopyCount += 1;
                const copyId = makeCopyCount === 1 ? NEW_COPY_ID : `${NEW_COPY_ID}_${makeCopyCount}`;
                driveFiles[copyId] = {
                  id: copyId,
                  name,
                  trashed: false,
                  elements: seedWebinarElements(),
                };
                return {
                  getId: () => copyId,
                  getName: () => name,
                  isTrashed: () => false,
                };
              },
            };
          },
          getFilesByName: (name: string) => {
            const matches = Object.values(driveFiles).filter((f) => f.name === name && !f.trashed);
            let idx = 0;
            return {
              hasNext: () => idx < matches.length,
              next: () => {
                const cur = matches[idx++];
                return {
                  getId: () => cur.id,
                  getName: () => cur.name,
                  isTrashed: () => cur.trashed,
                };
              },
            };
          },
        },
        Slides: {
          Presentations: {
            get: (id: string) => ({
              presentationId: id,
              slides: [{ objectId: 'p1', pageElements: driveFiles[id]?.elements || [] }],
            }),
            batchUpdate: (body: { requests: Array<Record<string, unknown>> }, id: string) => {
              const target = driveFiles[id];
              if (!target) throw new Error('Missing presentation');
              for (const req of body.requests) {
                if (req.deleteObject) {
                  const objId = (req.deleteObject as { objectId: string }).objectId;
                  target.elements = target.elements.filter((el) => el.objectId !== objId);
                } else if (req.deleteText) {
                  const objId = (req.deleteText as { objectId: string }).objectId;
                  const el = target.elements.find((x) => x.objectId === objId) as
                    | { shape?: { text?: { textElements?: Array<{ textRun?: { content?: string } }> } } }
                    | undefined;
                  if (el?.shape?.text) el.shape.text.textElements = [{ textRun: { content: '' } }];
                } else if (req.insertText) {
                  const { objectId, text } = req.insertText as { objectId: string; text: string };
                  const el = target.elements.find((x) => x.objectId === objectId) as
                    | { shape?: { text?: { textElements?: Array<{ textRun?: { content?: string } }> } } }
                    | undefined;
                  if (el?.shape?.text) el.shape.text.textElements = [{ textRun: { content: text } }];
                }
              }
            },
          },
        },
      },
    });

    // 1. First invocation creates ONE copy, updates static artwork, preserves dynamic IDs, and does NOT set Script Properties
    const createRes = rt.createNeutralTemplateCopyFromApproved();
    expect(createRes.created).toBe(true);
    expect(createRes.configured).toBe(false);
    expect(createRes.templateId).toBe(NEW_COPY_ID);
    expect(createRes.batchError).toBeNull();
    expect(makeCopyCount).toBe(1);
    const val = createRes.validation as Record<string, unknown>;
    expect(val.ready).toBe(true);
    expect(val.staticWebinarTextLeaks).toEqual([]);
    expect(val.missingRequiredShapeIds).toEqual([]);
    expect(val.optionalAttendanceShapePresent).toBe(false);
    expect(createRes.preservedObjectIds).toEqual({
      participantName: true,
      credentialTitle: true,
      certificateId: true,
      issueDate: true,
      dateText: true,
      qrObjectId: 'SLIDES_API646199838_0',
    });
    expect(driveFiles[NEW_COPY_ID].elements.find((e) => e.objectId === 'static_badge')).toMatchObject({
      shape: { text: { textElements: [{ textRun: { content: 'CERTIFICATE' } }] } },
    });
    expect(driveFiles[NEW_COPY_ID].elements.find((e) => e.objectId === 'static_date_label')).toMatchObject({
      shape: { text: { textElements: [{ textRun: { content: 'DATE' } }] } },
    });
    expect(driveFiles[NEW_COPY_ID].elements.find((e) => e.objectId === 'static_att_label')).toBeUndefined();
    expect(rt.getScriptPropsSnapshot().EIH_NEUTRAL_TEMPLATE_ID).toBeUndefined();

    // 2. Second invocation is idempotent and must NOT create a duplicate copy
    const repeatRes = rt.createNeutralTemplateCopyFromApproved();
    expect(repeatRes.created).toBe(false);
    expect(repeatRes.alreadyExists).toBe(true);
    expect(repeatRes.requiresExplicitDecision).toBe(true);
    expect(makeCopyCount).toBe(1);

    // 3. Reject master, approved webinar template, and leaky template in validateAndConfigureNeutralTemplate
    expect(
      rt.validateAndConfigureNeutralTemplate('1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw')
    ).toMatchObject({ configured: false, valid: false, code: 'UNAUTHORIZED_TEMPLATE_ID' });
    expect(rt.validateAndConfigureNeutralTemplate(APPROVED_ID)).toMatchObject({
      configured: false,
      valid: false,
      code: 'UNAUTHORIZED_TEMPLATE_ID',
    });

    driveFiles['1LeakyCopyTemplateId12345678901234'] = {
      id: '1LeakyCopyTemplateId12345678901234',
      name: 'Leaky Copy',
      trashed: false,
      elements: seedWebinarElements(),
    };
    expect(rt.validateAndConfigureNeutralTemplate('1LeakyCopyTemplateId12345678901234')).toMatchObject({
      configured: false,
      valid: false,
      code: 'TEMPLATE_VALIDATION_FAILED',
    });
    expect(rt.getScriptPropsSnapshot().EIH_NEUTRAL_TEMPLATE_ID).toBeUndefined();

    // 4. Calling validateAndConfigureNeutralTemplate() with no argument resolves the single generated copy cleanly,
    //    validates it, and sets EIH_NEUTRAL_TEMPLATE_ID while keeping QR & approved properties untouched
    const configRes = rt.validateAndConfigureNeutralTemplate(undefined as unknown as string);
    expect(configRes).toMatchObject({
      configured: true,
      valid: true,
      templateId: NEW_COPY_ID,
      configuredProperties: ['EIH_NEUTRAL_TEMPLATE_ID'],
    });
    expect(rt.getScriptPropsSnapshot()).toEqual({
      EIH_APPROVED_TEMPLATE_ID: APPROVED_ID,
      EIH_QR_OBJECT_ID: 'SLIDES_API646199838_0',
      EIH_CERT_VERIFY_SECRET: 'test-secret-keep-unchanged',
      EIH_NEUTRAL_TEMPLATE_ID: NEW_COPY_ID,
    });
  });

  it('enforces resolveResendApiKey fallback rules, Firebase 503 fail-closed admin guard, and rejects x-internal-test-secret on admin credentials', async () => {
    // 1. Placeholder keys in higher-priority vars must never shadow valid keys
    vi.stubEnv('EMAIL_PROVIDER_API_KEY', 're_YOUR_PLACEHOLDER');
    vi.stubEnv('RESEND_API_MAIN', 're_YOUR_RESEND_API_KEY');
    vi.stubEnv('RESEND_API_KEY', 're_live_valid_fallback_key');
    expect(resolveResendApiKey()).toBe('re_live_valid_fallback_key');

    vi.stubEnv('RESEND_API_KEY', 're_YOUR_RESEND_API_KEY');
    expect(resolveResendApiKey()).toBeNull();

    // 2. Without Firebase Admin configured, Bearer auth fails closed with 503 and x-internal-test-secret is rejected (401)
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT_KEY', '');
    vi.stubEnv('FIREBASE_PRIVATE_KEY', '');
    vi.stubEnv('INTERNAL_TEST_SECRET', 'very-long-internal-secret-value-123456');

    const bypassAttempt = await adminCredentialsGet(
      new Request('https://eihouseindia.in/api/admin/credentials?view=all', {
        headers: { 'x-internal-test-secret': 'very-long-internal-secret-value-123456' },
      })
    );
    expect(bypassAttempt.status).toBe(401);
    expect(bypassAttempt.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const get503 = await adminCredentialsGet(
      new Request('https://eihouseindia.in/api/admin/credentials?view=all', {
        headers: { Authorization: 'Bearer fake.firebase.id.token' },
      })
    );
    expect(get503.status).toBe(503);
    expect(get503.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const post503 = await adminCredentialsPost(
      new Request('https://eihouseindia.in/api/admin/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer fake.firebase.id.token',
        },
        body: JSON.stringify({
          action: 'revoke',
          certificateId: 'EIH-CRED-2026-REV111',
          reason: 'Auth guard check',
        }),
      })
    );
    expect(post503.status).toBe(503);
    expect(post503.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(post503.headers.get('Cache-Control')).toBe('no-store, max-age=0');

    // 3. Even with ADMIN session mocked, invalid Certificate ID and invalid category fail closed with 400
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValue({
      success: true,
      actor: {
        uid: 'admin-1',
        email: 'er.monuprajapati.2024@gmail.com',
        role: 'ADMIN',
        isBootstrapAdmin: true,
        token: 'tok',
      },
    });
    const badCertRes = await adminCredentialsPost(
      new Request('https://eihouseindia.in/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'revoke',
          certificateId: 'INVALID_ID',
          reason: 'Bad ID test',
        }),
      })
    );
    expect(badCertRes.status).toBe(400);

    const badCatRes = await adminCredentialsPost(
      new Request('https://eihouseindia.in/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'issue',
          eventId: 'EVT-1',
          category: 'UNKNOWN_CATEGORY',
          credentialTitle: 'Test',
          participantName: 'Test User',
          recipientEmail: 'test@example.com',
          issueDate: '2026-12-14',
        }),
      })
    );
    expect(badCatRes.status).toBe(400);
  });

  it('builds the approved credential issued email with exact subject, PDF note, LinkedIn, Facebook, WhatsApp links, and EI House caption', () => {
    const rawToken = generateVerificationToken();
    const credUrl = buildPermanentCredentialUrl(rawToken);
    const credential = sanitizeCertificateVerificationResponse({
      success: true,
      valid: true,
      status: 'VALID',
      certificateId: 'EIH-CRED-2026-MAIL01',
      category: 'WEBINAR',
      credentialTitle: 'PCB Design & Embedded Hardware Session',
      webinarTitle: 'PCB Design & Embedded Hardware Session',
      participantName: 'Ananya Verma',
      issueDate: '2026-12-15',
      issuerName: DEFAULT_ISSUER_NAME,
    });

    const emailPayload = buildCredentialIssuedEmailPayload({
      to: 'ananya@example.com',
      credential,
      credentialUrl: credUrl,
      pdfFileName: 'EIH-CRED-2026-MAIL01.pdf',
    });

    expect(emailPayload.subject).toBe('EI House — Your Credential Has Been Issued');
    expect(emailPayload.html).toContain('Certificate Issued to Ananya Verma');
    expect(emailPayload.html).toContain('https://eihouseindia.in/images/logo.png');
    expect(emailPayload.html).toContain('Official Digital Credential Registry');
    expect(emailPayload.html).toContain('EIH-CRED-2026-MAIL01');
    expect(emailPayload.html).toContain('Attached (EIH-CRED-2026-MAIL01.pdf)');
    expect(emailPayload.html).toContain('View Verified Credential');
    expect(emailPayload.html).toContain('Add to LinkedIn Profile');
    expect(emailPayload.html).toContain(credUrl);
    expect(emailPayload.html).toContain('linkedin.com/profile/add');
    expect(emailPayload.html).toContain('linkedin.com/sharing/share-offsite');
    expect(emailPayload.html).toContain('facebook.com/sharer/sharer.php');
    expect(emailPayload.html).toContain('https://wa.me/?text=');
    expect(emailPayload.html).toContain('Engineering Innovation House');
    expect(emailPayload.html).toContain('info@eihouseindia.in');

    expect(emailPayload.text).toContain('Certificate Issued to Ananya Verma');
    expect(emailPayload.text).toContain('EIH-CRED-2026-MAIL01.pdf');
    expect(emailPayload.text).toContain('Share on LinkedIn:');
    expect(emailPayload.text).toContain('Share on Facebook:');
    expect(emailPayload.text).toContain('Share on WhatsApp:');
    expect(emailPayload.text).toContain('#EIHouseIndia');

    // XSS escaping check in email HTML
    const xssPayload = buildCredentialIssuedEmailPayload({
      to: 'xss@example.com',
      credential: {
        ...credential,
        participantName: '<script>alert(1)</script>',
        credentialTitle: 'PCB "<img onerror=alert(2)>"',
      },
      credentialUrl: credUrl,
    });
    expect(xssPayload.html).not.toContain('<script>');
    expect(xssPayload.html).not.toContain('<img onerror=');
    expect(xssPayload.html).toContain('&lt;script&gt;');
  });

  it('supports admin rejectCandidate and restoreCandidate workflow blocking issuance while rejected', async () => {
    const decisionStore = new Map<string, Record<string, unknown>>();
    const auditStore = new Map<string, Record<string, unknown>>();
    const storeFor = (collectionName: string) =>
      collectionName === 'adminAuditLogs' ? auditStore : decisionStore;
    const mockDb = {
      collection: vi.fn((collectionName: string) => {
        const targetStore = storeFor(collectionName);
        return {
          doc: vi.fn((docId: string) => ({
            set: vi.fn(async (data: Record<string, unknown>) => {
              targetStore.set(docId, data);
            }),
            get: vi.fn(async () => ({
              exists: targetStore.has(docId),
              data: () => targetStore.get(docId),
            })),
            delete: vi.fn(async () => {
              targetStore.delete(docId);
            }),
          })),
        };
      }),
    };

    const firebaseAdmin = await import('@/config/firebase-admin');
    const dbSpy = vi.spyOn(firebaseAdmin, 'getAdminDb').mockReturnValue(mockDb as never);
    vi.spyOn(accessControl, 'authorizeRequest').mockResolvedValue({
      success: true,
      actor: {
        uid: 'admin-1',
        email: 'er.monuprajapati.2024@gmail.com',
        role: 'ADMIN',
        isBootstrapAdmin: true,
        token: 'tok',
      },
    });

    try {
      const rejectRes = await adminCredentialsPost(
        new Request('https://eihouseindia.in/api/admin/credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'rejectCandidate',
            eventId: 'WEBINAR-2026-12-20',
            category: 'WEBINAR',
            recipientEmail: 'candidate@example.com',
            reason: 'Attendance log under manual review',
          }),
        })
      );
      expect(rejectRes.status).toBe(200);
      expect(await rejectRes.json()).toMatchObject({ ok: true, outcome: 'CANDIDATE_REJECTED' });

      // Attempting to issue for the rejected candidate fails closed with 409 Conflict
      const blockedIssue = await adminCredentialsPost(
        new Request('https://eihouseindia.in/api/admin/credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'issue',
            eventId: 'WEBINAR-2026-12-20',
            category: 'WEBINAR',
            credentialTitle: 'EI House Webinar',
            participantName: 'Candidate User',
            recipientEmail: 'candidate@example.com',
            issueDate: '2026-12-20',
          }),
        })
      );
      expect(blockedIssue.status).toBe(409);
      expect(await blockedIssue.json()).toMatchObject({ ok: false, outcome: 'REJECTED_BY_ADMIN' });

      // GET /api/admin/credentials?view=eligible annotates adminDecision = REJECTED
      const fetchMock = vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            systemStatus: 'DISABLED',
            approvedTemplateConfigured: true,
            totalScanned: 1,
            eligible: [
              {
                registrationId: 'EIH-PCB-20261220-0001',
                eventId: 'WEBINAR-2026-12-20',
                category: 'WEBINAR',
                credentialTitle: 'EI House Webinar',
                participantName: 'Candidate User',
                recipientEmail: 'candidate@example.com',
                issueDate: '2026-12-20',
                attendancePercent: 85,
                verifiedBy: 'Admin',
                legacyCertificateId: null,
                registryStatus: null,
                registryDeliveryState: null,
                existingCertificateId: null,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const eligibleGet = await adminCredentialsGet(
        new Request('https://eihouseindia.in/api/admin/credentials?view=eligible')
      );
      expect(eligibleGet.status).toBe(200);
      const eligibleBody = await eligibleGet.json();
      expect(eligibleBody.eligible[0]).toMatchObject({
        adminDecision: 'REJECTED',
        adminDecisionReason: 'Attendance log under manual review',
      });

      const restoreRes = await adminCredentialsPost(
        new Request('https://eihouseindia.in/api/admin/credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'restoreCandidate',
            eventId: 'WEBINAR-2026-12-20',
            category: 'WEBINAR',
            recipientEmail: 'candidate@example.com',
          }),
        })
      );
      expect(restoreRes.status).toBe(200);
      expect(await restoreRes.json()).toMatchObject({ ok: true, outcome: 'CANDIDATE_RESTORED' });
      expect(decisionStore.size).toBe(0);
    } finally {
      dbSpy.mockRestore();
    }
  });

  it('verifies Code.gs handleNewRegistration captures 12-column records, validates required fields, and prevents duplicates', () => {
    const codeGsPath = path.join(process.cwd(), 'apps-script/credential-platform/backup/Code.gs');
    const codeSource = fs.readFileSync(codeGsPath, 'utf8');

    const sheets: Record<string, unknown[][]> = {
      'Form Responses 1': [
        ['Timestamp', 'Email', 'Full Name', 'WhatsApp', 'Location', 'Status', 'Discipline', 'Experience'],
        ['2026-12-15T10:00:00Z', 'User1@Example.com', 'Rohan Mehta', '9876543210', 'Pune', 'Student', 'ECE', 'Beginner'],
        ['2026-12-15T10:05:00Z', 'user1@example.com', 'Rohan Mehta', '9876543210', 'Pune', 'Student', 'ECE', 'Beginner'],
        ['2026-12-15T10:10:00Z', '', 'No Email', '', '', '', '', ''],
      ],
      Registrations: [
        [
          'Registration ID',
          'Registration Timestamp',
          'Email Address',
          'Full Name',
          'WhatsApp Number',
          'City & State with Country',
          'Academic / Professional Status',
          'Educational Stream / Discipline',
          'PCB Design Experience',
          'Registration Status',
          'Confirmation Email Status',
          'Community Invitation Status',
        ],
      ],
      Settings: [
        ['Key', 'Value'],
        ['Webinar Name', 'EI House Embedded Webinar'],
        ['Webinar Date', '2026-12-20'],
        ['Start Time', '7:00 PM IST'],
        ['Duration', '60'],
      ],
      'Email Logs': [
        ['Log ID', 'Timestamp', 'Registration ID', 'Email', 'Name', 'Type', 'Subject', 'Status', 'Sent At', 'Error'],
      ],
    };

    const makeMockSheet = (name: string) => ({
      getName: () => name,
      getLastRow: () => sheets[name].length,
      getDataRange: () => ({
        getValues: () => sheets[name],
      }),
      getRange: (row: number, col: number) => ({
        getValues: () => [sheets[name][row - 1].slice(col - 1)],
        setValue: (val: unknown) => {
          while (sheets[name][row - 1].length < col) sheets[name][row - 1].push('');
          sheets[name][row - 1][col - 1] = val;
        },
      }),
      appendRow: (row: unknown[]) => {
        sheets[name].push([...row]);
      },
    });

    const lockCalls = { acquire: 0, release: 0 };
    const ctx: Record<string, unknown> = {
      SpreadsheetApp: {
        openById: () => ({
          getSheetByName: (n: string) => makeMockSheet(n),
        }),
        flush: () => undefined,
      },
      LockService: {
        getScriptLock: () => ({
          waitLock: () => {
            lockCalls.acquire += 1;
          },
          releaseLock: () => {
            lockCalls.release += 1;
          },
        }),
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => (k === 'RESEND_API_KEY' ? 're_mock_key' : null),
        }),
      },
      UrlFetchApp: {
        fetch: () => ({
          getResponseCode: () => 200,
          getContentText: () => JSON.stringify({ id: 'resend_reg_1' }),
        }),
      },
      Utilities: {
        formatDate: () => '20261215',
        getUuid: () => 'abcd1234-5678-90ef-1234-567890abcdef',
      },
      Logger: { log: () => undefined },
      Date,
      RegExp,
      Math,
      Number,
      String,
      Object,
      JSON,
      Error,
    };

    vm.createContext(ctx);
    vm.runInContext(codeSource, ctx);

    const handleReg = ctx.handleNewRegistration as (e: unknown) => void;
    const formSheet = makeMockSheet('Form Responses 1');

    // 1. Valid registration captures 12 columns and dispatches confirmation log
    handleReg({ range: { getSheet: () => formSheet, getRow: () => 2 } });
    expect(sheets.Registrations.length).toBe(2);
    expect(sheets.Registrations[1][0]).toBe('EIH-PCB-20261215-0001');
    expect(sheets.Registrations[1][2]).toBe('user1@example.com');
    expect(sheets.Registrations[1][9]).toBe('REGISTERED');
    expect(sheets.Registrations[1][10]).toBe('SENT');
    expect(sheets['Email Logs'].length).toBe(2);

    // 2. Duplicate registration with different casing is skipped safely
    handleReg({ range: { getSheet: () => formSheet, getRow: () => 3 } });
    expect(sheets.Registrations.length).toBe(2);

    // 3. Missing email/name fails validation cleanly
    expect(() => handleReg({ range: { getSheet: () => formSheet, getRow: () => 4 } })).toThrow(
      /Participant email or name is missing/i
    );
    expect(lockCalls.acquire).toBe(3);
    expect(lockCalls.release).toBe(3);
  });
});

describe('Distributed rate limiting & reliability guards', () => {
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetRateLimitStore();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = originalUrl;
    if (originalToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = originalToken;
  });

  it('uses memory-fallback cleanly when Upstash Redis REST env vars are not configured and enforces burst ceilings', async () => {
    expect(isDistributedRateLimitConfigured()).toBe(false);
    const results = await Promise.all([
      checkDistributedRateLimit('verify:198.51.100.10', 2, 60_000),
      checkDistributedRateLimit('verify:198.51.100.10', 2, 60_000),
      checkDistributedRateLimit('verify:198.51.100.10', 2, 60_000),
    ]);
    expect(results.every((r) => r.backend === 'memory-fallback')).toBe(true);
    expect(results.filter((r) => r.allowed)).toHaveLength(2);
    expect(results.filter((r) => !r.allowed)).toHaveLength(1);
    expect(results[2].remaining).toBe(0);
    expect(results[2].retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it('uses Upstash Redis REST pipeline when configured with HTTPS URL and falls back safely on upstream errors', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io/';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-upstash-token';
    expect(isDistributedRateLimitConfigured()).toBe(true);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 1 }, { result: -1 }]), { status: 200 })
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ result: 1 }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ result: 3 }, { result: 45_000 }]), { status: 200 })
      )
      .mockResolvedValueOnce(new Response('Internal Error', { status: 500 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const first = await checkDistributedRateLimit('verify:203.0.113.5', 2, 60_000);
    expect(first).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSec: 60,
      backend: 'upstash-redis',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example-redis.upstash.io/pipeline',
      expect.objectContaining({ method: 'POST' })
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'https://example-redis.upstash.io/pexpire/rl%3Averify%3A203.0.113.5/60000',
      expect.objectContaining({ method: 'POST' })
    );

    const limited = await checkDistributedRateLimit('verify:203.0.113.5', 2, 60_000);
    expect(limited).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSec: 45,
      backend: 'upstash-redis',
    });

    const degraded = await checkDistributedRateLimit('verify:203.0.113.5', 2, 60_000);
    expect(degraded.backend).toBe('memory-fallback');
    expect(degraded.allowed).toBe(true);
  });

  it('exports 60s maxDuration on /api/admin/credentials and records PDF_FAILED without sending email if renderPdf aborts on timeout', async () => {
    expect(adminCredentialsMaxDuration).toBe(60);
    process.env.GAS_CERT_VERIFY_URL = 'https://script.google.com/macros/s/test-deploy/exec';
    process.env.GAS_CERT_VERIFY_SECRET = 'test-secret-1234567890';
    const sendSpy = vi.spyOn(credentialEmail, 'sendCredentialIssuedEmail');

    const abortErr = new Error('The operation was aborted due to timeout');
    abortErr.name = 'AbortError';

    const markedStates: string[] = [];
    globalThis.fetch = vi.fn(async (_url, init) => {
      const payload = JSON.parse(String(init?.body || '{}'));
      if (payload.action === 'reserveCredential') {
        return new Response(
          JSON.stringify({
            success: true,
            certificateId: payload.certificateId,
            status: 'VALID',
            deliveryState: 'RESERVED',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (payload.action === 'renderPdf') {
        throw abortErr;
      }
      if (payload.action === 'markDeliveryStatus') {
        markedStates.push(String(payload.deliveryState));
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response('{}', { status: 400 });
    }) as unknown as typeof fetch;

    const res = await issueUniversalCredential({
      eventId: 'EVT-TIMEOUT-1',
      category: 'COURSE',
      credentialTitle: 'Latency Hardening Course',
      participantName: 'Test Engineer',
      recipientEmail: 'engineer@example.com',
      issueDate: '2026-12-15',
    });

    expect(res.ok).toBe(false);
    expect(res.outcome).toBe('PDF_FAILED');
    expect(markedStates).toEqual(['PDF_FAILED']);
    expect(sendSpy).not.toHaveBeenCalled();
    sendSpy.mockRestore();
  });
});

describe('Phase 3 & Phase 4: GAS Reminder Post-Webinar Cutoff, Dry-Run, Retry & inspectOwnerReadiness', () => {
  function loadGasVm(
    customSettings?: unknown[][],
    customRegs?: unknown[][],
    extraOpts?: {
      sessionTimeZone?: string;
      lockSucceeds?: boolean;
      emailLogsFail?: boolean;
      propsThrowOnGet?: boolean;
      customAttendance?: unknown[][];
    }
  ) {
    const codeGsPath = path.join(process.cwd(), 'apps-script/credential-platform/Code.gs');
    const credGsPath = path.join(process.cwd(), 'apps-script/credential-platform/CredentialPlatform.gs');
    const codeSource = fs.readFileSync(codeGsPath, 'utf8');
    const credSource = fs.readFileSync(credGsPath, 'utf8');

    const sheets: Record<string, unknown[][]> = {
      'Form Responses 1': [['Timestamp', 'Email Address']],
      Registrations:
        customRegs || [
          ['Registration ID', 'Registration Timestamp', 'Email Address', 'Full Name', 'WhatsApp Number', 'City & State', 'Status', 'Discipline', 'Experience', 'Registration Status', 'Confirmation Email Status', 'Community Invitation Status'],
          ['EIH-PCB-20261215-0001', '2026-12-15T10:00:00Z', 'alice@example.com', 'Alice Rao', '', '', '', '', '', 'REGISTERED', 'SENT', 'SHARED'],
          ['EIH-PCB-20261215-0002', '2026-12-15T10:01:00Z', 'bob@example.com', 'Bob Nair', '', '', '', '', '', 'REGISTERED', 'SENT', 'SHARED'],
          ['EIH-PCB-20261215-0003', '2026-12-15T10:02:00Z', 'invalid-email', 'Bad Email', '', '', '', '', '', 'REGISTERED', 'FAILED', 'PENDING'],
          ['EIH-PCB-20261215-0004', '2026-12-15T10:03:00Z', 'alice@example.com', 'Duplicate Alice', '', '', '', '', '', 'REGISTERED', 'SENT', 'SHARED'],
          ['EIH-PCB-20261215-0005', '2026-12-15T10:04:00Z', 'cancelled@example.com', 'Cancelled User', '', '', '', '', '', 'CANCELLED', 'SENT', 'PENDING'],
        ],
      Attendance:
        extraOpts?.customAttendance || [
          ['Registration ID', 'Email Address', 'Full Name', 'Attendance Status', 'Duration (Minutes)', 'Attendance Percentage', 'Certificate Eligibility', 'Verified By'],
          ['EIH-PCB-20261215-0001', 'alice@example.com', 'Alice Rao', 'PRESENT', 60, 100, 'ELIGIBLE', 'Owner'],
        ],
      Certificates: [['Certificate ID', 'Registration ID', 'Participant Name', 'Email Address', 'Webinar Title', 'Issue Date', 'Certificate Status', 'PDF Link', 'Email Delivery Status', 'Email Sent At', 'Error Details']],
      Settings:
        customSettings || [
          ['Key', 'Value'],
          ['Webinar Name', 'EI House PCB Design Webinar'],
          ['Webinar Date', '2026-12-20'],
          ['Start Time', '5:00 PM IST'],
          ['Duration', '60 minutes'],
          ['Time Zone', 'Asia/Kolkata'],
          ['Google Meet Link', 'https://meet.google.com/abc-defg-hij'],
          ['Community URL', 'https://chat.whatsapp.com/SECRETINVITETOKEN99'],
          ['Registration Form Link', 'https://docs.google.com/forms/d/e/test-form/viewform'],
          ['Certificate System Status', 'DISABLED'],
        ],
      'Email Logs': [['Log ID', 'Timestamp', 'Registration ID', 'Email', 'Name', 'Type', 'Subject', 'Status', 'Sent At', 'Error']],
      CredentialRegistry: [['certificateId', 'tokenHash', 'sourceKeyHash', 'category', 'credentialTitle', 'participantName', 'issueDate', 'status', 'deliveryState', 'issuerName', 'createdAt', 'updatedAt', 'revokedAt', 'revocationReason']],
      IssuanceAuditLog: [['logId', 'timestamp', 'certificateId', 'event', 'actor', 'outcome', 'errorCode']],
    };

    const propsStore = new Map<string, string>([
      ['RESEND_API_KEY', 're_test_secret_never_print'],
      ['EIH_CERT_VERIFY_SECRET', 'gas_secret_for_unit_test_123456'],
      ['EIH_APPROVED_TEMPLATE_ID', '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM'],
      ['EIH_NEUTRAL_TEMPLATE_ID', '1BX_YU_16Eftb2R2PeyxKZJdhBu5SVYnIn3nkPzEDXLs'],
    ]);

    const sentPayloads: Array<{ to: string[]; subject: string }> = [];
    let failOnRecipient: string | null = null;
    let lockBusy = extraOpts?.lockSucceeds === false;
    let lockHeld = false;
    let triggerCreateCalled = false;
    let driveMutated = false;

    const projectTriggers: Array<{
      _id: string;
      getUniqueId: () => string;
      getHandlerFunction: () => string;
      getTriggerSource: () => string;
      getEventType: () => string;
      getTriggerSourceId: () => string;
    }> = [
      { _id: 't1', getUniqueId: () => 't1', getHandlerFunction: () => 'handleNewRegistration', getTriggerSource: () => 'SPREADSHEETS', getEventType: () => 'ON_FORM_SUBMIT', getTriggerSourceId: () => '1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw' },
      { _id: 't2', getUniqueId: () => 't2', getHandlerFunction: () => 'sendWebinarReminder3Days_', getTriggerSource: () => 'CLOCK', getEventType: () => 'CLOCK', getTriggerSourceId: () => '' },
      { _id: 't3', getUniqueId: () => 't3', getHandlerFunction: () => 'sendWebinarReminder1Day_', getTriggerSource: () => 'CLOCK', getEventType: () => 'CLOCK', getTriggerSourceId: () => '' },
      { _id: 't4', getUniqueId: () => 't4', getHandlerFunction: () => 'sendWebinarReminder1Hour_', getTriggerSource: () => 'CLOCK', getEventType: () => 'CLOCK', getTriggerSourceId: () => '' },
      { _id: 't5', getUniqueId: () => 't5', getHandlerFunction: () => 'handleCertificateAutomationEdit', getTriggerSource: () => 'SPREADSHEETS', getEventType: () => 'ON_EDIT', getTriggerSourceId: () => '1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw' },
    ];

    const makeSheet = (name: string) => {
      if (!sheets[name]) return null;
      return {
        getName: () => name,
        getLastRow: () => sheets[name].length,
        getLastColumn: () => (sheets[name][0] ? sheets[name][0].length : 0),
        getDataRange: () => ({ getValues: () => sheets[name] }),
        getRange: (r: number, c: number, nr?: number, nc?: number) => ({
          getValues: () =>
            sheets[name]
              .slice(r - 1, r - 1 + (nr || 1))
              .map((row) => row.slice(c - 1, nc ? c - 1 + nc : undefined)),
          setValue: (v: unknown) => {
            sheets[name][r - 1][c - 1] = v;
          },
        }),
        appendRow: (row: unknown[]) => {
          if (name === 'Email Logs' && extraOpts?.emailLogsFail) {
            throw new Error('Simulated Email Logs write failure');
          }
          sheets[name].push([...row]);
        },
      };
    };

    const ctx: Record<string, unknown> = {
      SpreadsheetApp: {
        openById: () => ({ getSheetByName: makeSheet }),
        flush: vi.fn(),
      },
      DriveApp: {
        getFileById: () => {
          driveMutated = true;
          throw new Error('DriveApp should not be called while certificate gates are closed');
        },
        getFolderById: () => {
          driveMutated = true;
          throw new Error('DriveApp should not be called while certificate gates are closed');
        },
      },
      SlidesApp: {
        openById: () => {
          driveMutated = true;
          throw new Error('SlidesApp should not be called while certificate gates are closed');
        },
      },
      PropertiesService: {
        getScriptProperties: () => ({
          getProperty: (k: string) => {
            if (extraOpts?.propsThrowOnGet && k.startsWith('EI_REMINDER_SENT_')) {
              throw new Error('Simulated property read error');
            }
            return propsStore.get(k) ?? null;
          },
          setProperty: (k: string, v: string) => {
            propsStore.set(k, v);
          },
        }),
      },
      LockService: {
        getScriptLock: () => ({
          waitLock: vi.fn(),
          tryLock: () => {
            if (lockBusy || lockHeld) return false;
            lockHeld = true;
            return true;
          },
          releaseLock: () => {
            lockHeld = false;
          },
        }),
      },
      ScriptApp: {
        getProjectTriggers: () => [...projectTriggers],
        newTrigger: (handlerName: string) => {
          triggerCreateCalled = true;
          const builder = {
            timeBased: () => builder,
            everyMinutes: (_m: number) => {
              void _m;
              return builder;
            },
            at: (_d: Date) => {
              void _d;
              return builder;
            },
            forSpreadsheet: () => builder,
            onFormSubmit: () => builder,
            onEdit: () => builder,
            create: () => {
              const id = `t_${projectTriggers.length + 1}`;
              projectTriggers.push({
                _id: id,
                getUniqueId: () => id,
                getHandlerFunction: () => handlerName,
                getTriggerSource: () => 'CLOCK',
                getEventType: () => 'CLOCK',
                getTriggerSourceId: () => '',
              });
            },
          };
          return builder;
        },
        deleteTrigger: (t: { getUniqueId?: () => string }) => {
          triggerCreateCalled = true;
          const idx = projectTriggers.findIndex((x) => x.getUniqueId() === t.getUniqueId?.());
          if (idx !== -1) projectTriggers.splice(idx, 1);
        },
      },
      Session: {
        getScriptTimeZone: () => extraOpts?.sessionTimeZone ?? 'Asia/Kolkata',
      },
      UrlFetchApp: {
        fetch: (_url: string, opts: { payload?: string }) => {
          const parsed = JSON.parse(String(opts?.payload || '{}'));
          const recipient = String((parsed.to || [])[0] || '');
          sentPayloads.push({ to: parsed.to, subject: parsed.subject });
          if (failOnRecipient && recipient === failOnRecipient) {
            return {
              getResponseCode: () => 502,
              getContentText: () => '{"message":"Upstream temporary error"}',
            };
          }
          return {
            getResponseCode: () => 200,
            getContentText: () => JSON.stringify({ id: `re_msg_${sentPayloads.length}` }),
          };
        },
      },
      ContentService: {
        MimeType: { JSON: 'application/json' },
        createTextOutput: (txt: string) => ({
          _txt: txt,
          setMimeType: () => ({ getContent: () => txt }),
        }),
      },
      Utilities: {
        getUuid: () => crypto.randomUUID(),
        base64EncodeWebSafe: (v: string) => Buffer.from(v, 'utf8').toString('base64url'),
        formatDate: (d: Date, tz: string, fmt: string) => {
          const ist = new Date(d.getTime() + 330 * 60 * 1000);
          const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
          if (fmt === 'yyyy-MM-dd') {
            return `${ist.getUTCFullYear()}-${String(ist.getUTCMonth() + 1).padStart(2, '0')}-${String(ist.getUTCDate()).padStart(2, '0')}`;
          }
          if (fmt === 'yyyyMMdd') {
            return `${ist.getUTCFullYear()}${String(ist.getUTCMonth() + 1).padStart(2, '0')}${String(ist.getUTCDate()).padStart(2, '0')}`;
          }
          if (fmt === 'dd MMMM yyyy') {
            return `${String(ist.getUTCDate()).padStart(2, '0')} ${months[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
          }
          if (fmt === 'HH:mm') {
            return `${String(ist.getUTCHours()).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')}`;
          }
          if (fmt === 'h:mm a') {
            const h = ist.getUTCHours();
            return `${h % 12 === 0 ? 12 : h % 12}:${String(ist.getUTCMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
          }
          return `${tz}:${ist.toISOString()}`;
        },
      },
      Logger: { log: vi.fn() },
      Date,
      RegExp,
      Math,
      JSON,
      Object,
      Array,
      String,
      Number,
      Boolean,
      Error,
      isNaN,
      isFinite,
    };

    vm.createContext(ctx);
    vm.runInContext(credSource, ctx);
    vm.runInContext(codeSource, ctx);

    return {
      ctx,
      sheets,
      propsStore,
      sentPayloads,
      projectTriggers,
      setFailRecipient: (r: string | null) => {
        failOnRecipient = r;
      },
      setLockBusy: (b: boolean) => {
        lockBusy = b;
      },
      wasTriggerModified: () => triggerCreateCalled,
      wasDriveMutated: () => driveMutated,
    };
  }

  it('enforces exact Asia/Kolkata inclusive-start and exclusive-expiry reminder stage windows, dry-run zero transport, retryability, and post-webinar cutoff', () => {
    const { ctx, sheets, propsStore, sentPayloads, setFailRecipient } = loadGasVm();

    // Webinar: 20 Dec 2026, 5:00 PM - 6:00 PM IST (11:30Z - 12:30Z)
    const before3Days = new Date('2026-12-17T11:29:59Z'); // 17 Dec 16:59:59 IST
    const exact3DaysStart = new Date('2026-12-17T11:30:00Z'); // 17 Dec 17:00:00 IST
    const justBefore3DaysExp = new Date('2026-12-19T11:29:59Z'); // 19 Dec 16:59:59 IST
    const exact1DayStartAnd3DaysExp = new Date('2026-12-19T11:30:00Z'); // 19 Dec 17:00:00 IST
    const justBefore1DayExp = new Date('2026-12-20T10:29:59Z'); // 20 Dec 15:59:59 IST
    const exact1HourStartAnd1DayExp = new Date('2026-12-20T10:30:00Z'); // 20 Dec 16:00:00 IST
    const justBefore1HourExp = new Date('2026-12-20T12:29:59Z'); // 20 Dec 17:59:59 IST
    const exactWebinarEnd = new Date('2026-12-20T12:30:00Z'); // 20 Dec 18:00:00 IST
    const afterWebinarEnd = new Date('2026-12-20T12:30:01Z'); // 20 Dec 18:00:01 IST

    // Test 1: Before 17 Dec 5 PM -> NO 3_DAYS send (neither real nor dry-run triggers transport)
    const early3Days = (ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({ referenceNow: before3Days });
    expect(early3Days.ok).toBe(false);
    expect(early3Days.code).toBe('BEFORE_STAGE_START');
    expect(sentPayloads).toHaveLength(0);

    // Dry-run inside open 3_DAYS window -> calculates intendedCount=2 with ZERO transport or sheet/prop mutations
    const dry3Days = (ctx.sendWebinarReminderDryRun3Days_ as (o: unknown) => Record<string, unknown>)({ referenceNow: exact3DaysStart });
    expect(dry3Days.ok).toBe(true);
    expect(dry3Days.code).toBe('DRY_RUN_READY');
    expect(dry3Days.intendedCount).toBe(2);
    expect(dry3Days.invalidEmails).toBe(1);
    expect(dry3Days.duplicateEmailCount).toBe(1);
    expect(sentPayloads).toHaveLength(0);
    expect(sheets['Email Logs']).toHaveLength(1);

    // Test 2 & 15 & 16: Early run did NOT strand 3_DAYS; at 17 Dec 5 PM IST Alice succeeds, Bob 5xx -> retry succeeds once without duplicating Alice
    setFailRecipient('bob@example.com');
    const run3Days1 = (ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({ referenceNow: exact3DaysStart });
    expect(run3Days1.accepted).toBe(1);
    expect(run3Days1.failed).toBe(1);
    expect(propsStore.get('EI_REMINDER_SENT_3_DAYS_' + Buffer.from('EIH-PCB-20261215-0001').toString('base64url'))).toBe('SENT');
    expect(propsStore.has('EI_REMINDER_SENT_3_DAYS_' + Buffer.from('EIH-PCB-20261215-0002').toString('base64url'))).toBe(false);

    setFailRecipient(null);
    const run3DaysRetry = (ctx.dispatchWebinarReminders_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore3DaysExp });
    const retryStage3 = (run3DaysRetry.stages as Record<string, Record<string, unknown>>)['3_DAYS'];
    expect(retryStage3.ok).toBe(true);
    expect(retryStage3.accepted).toBe(1);
    expect(retryStage3.alreadySentCount).toBe(1);
    // Test 17: Subsequent run after 2xx sends zero duplicates
    const dup3Days = (ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore3DaysExp });
    expect(dup3Days.accepted).toBe(0);
    expect(sentPayloads.filter((p) => p.to[0] === 'alice@example.com' && p.subject.includes('3 days'))).toHaveLength(1);
    expect(sentPayloads.filter((p) => p.to[0] === 'bob@example.com' && p.subject.includes('3 days'))).toHaveLength(2); // 1 failed + 1 retry

    // Test 3: Before 19 Dec 5 PM IST -> NO 1_DAY send
    const early1Day = (ctx.sendWebinarReminder1Day_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore3DaysExp });
    expect(early1Day.code).toBe('BEFORE_STAGE_START');

    // Test 4, 8 & 20: At 19 Dec 5:00 PM IST -> 3_DAYS expires permanently, 1_DAY opens cleanly & sends independently
    const dispatchAt1Day = (ctx.dispatchWebinarReminders_ as (o: unknown) => Record<string, unknown>)({ referenceNow: exact1DayStartAnd3DaysExp });
    const d1Stages = dispatchAt1Day.stages as Record<string, Record<string, unknown>>;
    expect(d1Stages['3_DAYS'].code).toBe('STAGE_WINDOW_EXPIRED');
    expect(d1Stages['1_DAY'].ok).toBe(true);
    expect(d1Stages['1_DAY'].accepted).toBe(2);
    expect(d1Stages['1_HOUR'].code).toBe('BEFORE_STAGE_START');

    // Test 5 & 7: Before 20 Dec 4 PM IST -> 1_DAY still valid immediately before expiry, 1_HOUR rejected BEFORE_STAGE_START
    const dry1DayBeforeExp = (ctx.sendWebinarReminderDryRun1Day_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore1DayExp });
    expect(dry1DayBeforeExp.code).toBe('DRY_RUN_READY');
    expect(dry1DayBeforeExp.alreadySentCount).toBe(2);
    const early1Hour = (ctx.sendWebinarReminder1Hour_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore1DayExp });
    expect(early1Hour.code).toBe('BEFORE_STAGE_START');

    // Test 6 & 8: At 20 Dec 4:00 PM IST -> 1_DAY expires permanently, 1_HOUR opens & sends
    const dispatchAt1Hour = (ctx.dispatchWebinarReminders_ as (o: unknown) => Record<string, unknown>)({ referenceNow: exact1HourStartAnd1DayExp });
    const d2Stages = dispatchAt1Hour.stages as Record<string, Record<string, unknown>>;
    expect(d2Stages['1_DAY'].code).toBe('STAGE_WINDOW_EXPIRED');
    expect(d2Stages['1_HOUR'].ok).toBe(true);
    expect(d2Stages['1_HOUR'].accepted).toBe(2);

    // Test 7: 1_HOUR remains valid 1 second before 6:00 PM IST
    const dry1HourBeforeExp = (ctx.sendWebinarReminderDryRun1Hour_ as (o: unknown) => Record<string, unknown>)({ referenceNow: justBefore1HourExp });
    expect(dry1HourBeforeExp.code).toBe('DRY_RUN_READY');
    expect(dry1HourBeforeExp.alreadySentCount).toBe(2);

    // Test 8 & 9: At 6:00 PM IST and 6:00:01 PM IST -> ALL stages fail closed with WEBINAR_ALREADY_ENDED
    const sentCountAtEnd = sentPayloads.length;
    for (const ts of [exactWebinarEnd, afterWebinarEnd]) {
      const dispatchEnded = (ctx.dispatchWebinarReminders_ as (o: unknown) => Record<string, unknown>)({ referenceNow: ts });
      expect(dispatchEnded.ok).toBe(false);
      expect(dispatchEnded.code).toBe('WEBINAR_ALREADY_ENDED');
      for (const fnName of ['sendWebinarReminder3Days_', 'sendWebinarReminder1Day_', 'sendWebinarReminder1Hour_', 'sendWebinarReminderDryRun1Hour_']) {
        const res = (ctx[fnName] as (o: unknown) => Record<string, unknown>)({ referenceNow: ts });
        expect(res.ok).toBe(false);
        expect(res.code).toBe('WEBINAR_ALREADY_ENDED');
      }
    }
    expect(sentPayloads.length).toBe(sentCountAtEnd);
  });

  it('fails closed on missing/invalid Webinar Date, Start Time, Duration, Time Zone, or invalid stage configuration', () => {
    const scenarios: Array<{ label: string; settings: unknown[][]; sessionTz?: string; expectedCode: string; stage?: string }> = [
      {
        label: 'missing webinar date',
        settings: [['Key', 'Value'], ['Webinar Date', ''], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        expectedCode: 'MISSING_OR_INVALID_WEBINAR_DATE',
      },
      {
        label: 'invalid webinar date',
        settings: [['Key', 'Value'], ['Webinar Date', 'To Be Announced'], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        expectedCode: 'MISSING_OR_INVALID_WEBINAR_DATE',
      },
      {
        label: 'calendar-invalid date',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-02-30'], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        expectedCode: 'MISSING_OR_INVALID_WEBINAR_DATE',
      },
      {
        label: 'missing start time',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-12-20'], ['Start Time', ''], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        expectedCode: 'MISSING_OR_INVALID_START_TIME',
      },
      {
        label: 'missing/zero duration',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-12-20'], ['Start Time', '5:00 PM'], ['Duration', '0'], ['Time Zone', 'Asia/Kolkata']],
        expectedCode: 'MISSING_OR_INVALID_DURATION',
      },
      {
        label: 'invalid settings timezone',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-12-20'], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'America/New_York']],
        expectedCode: 'MISSING_OR_INVALID_TIMEZONE',
      },
      {
        label: 'invalid script session timezone',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-12-20'], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        sessionTz: 'UTC',
        expectedCode: 'MISSING_OR_INVALID_TIMEZONE',
      },
      {
        label: 'invalid stage',
        settings: [['Key', 'Value'], ['Webinar Date', '2026-12-20'], ['Start Time', '5:00 PM'], ['Duration', '60'], ['Time Zone', 'Asia/Kolkata']],
        stage: '2_HOURS',
        expectedCode: 'INVALID_REMINDER_STAGE',
      },
    ];

    for (const sc of scenarios) {
      const vmRun = loadGasVm(sc.settings, undefined, { sessionTimeZone: sc.sessionTz });
      const res = sc.stage
        ? (vmRun.ctx.sendWebinarReminder_ as (s: string, h: string, o: unknown) => Record<string, unknown>)(sc.stage, 'Bad', {
            referenceNow: new Date('2026-12-17T12:00:00Z'),
          })
        : (vmRun.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
            referenceNow: new Date('2026-12-17T12:00:00Z'),
          });
      expect(res.ok, sc.label).toBe(false);
      expect(res.aborted, sc.label).toBe(true);
      expect(res.code, sc.label).toBe(sc.expectedCode);
      expect(vmRun.sentPayloads, sc.label).toHaveLength(0);
    }
  });

  it('prevents expired stage retries, handles logging failures without retry, fails safely on corrupt markers and lock contention, and migrates triggers safely', () => {
    // 1. Test 19: Expired stage fails permanently even if never sent
    const expVm = loadGasVm();
    const expiredRun = (expVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-19T11:30:05Z'), // 19 Dec 17:00:05 IST (3_DAYS expired)
    });
    expect(expiredRun.ok).toBe(false);
    expect(expiredRun.code).toBe('STAGE_WINDOW_EXPIRED');
    expect(expVm.sentPayloads).toHaveLength(0);

    // 2. Test 17 + C3 #10: Email Logs write failure AFTER Resend 2xx preserves SENT marker & accepted count without retrying
    const logFailVm = loadGasVm(undefined, undefined, { emailLogsFail: true });
    const logFailRun = (logFailVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:00:00Z'),
    });
    expect(logFailRun.ok).toBe(true);
    expect(logFailRun.accepted).toBe(2);
    expect(logFailRun.failed).toBe(0);
    expect(logFailVm.sentPayloads).toHaveLength(2);
    expect(logFailVm.propsStore.get('EI_REMINDER_SENT_3_DAYS_' + Buffer.from('EIH-PCB-20261215-0001').toString('base64url'))).toBe('SENT');
    const secondTry = (logFailVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:05:00Z'),
    });
    expect(secondTry.accepted).toBe(0);
    expect(secondTry.alreadySentCount).toBe(2);
    expect(logFailVm.sentPayloads).toHaveLength(2);

    // 3. Test 21: Corrupt/invalid sent-marker fails safely (skips without sending duplicate); property read throw fails safely
    const corruptVm = loadGasVm();
    corruptVm.propsStore.set('EI_REMINDER_SENT_3_DAYS_' + Buffer.from('EIH-PCB-20261215-0001').toString('base64url'), 'CORRUPT_STATE');
    const corruptRun = (corruptVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:00:00Z'),
    });
    expect(corruptRun.ok).toBe(true);
    expect(corruptRun.corruptMarkerCount).toBe(1);
    expect(corruptRun.accepted).toBe(1); // Only Bob sent; Alice skipped safely
    expect(corruptVm.sentPayloads.filter((p) => p.to[0] === 'alice@example.com')).toHaveLength(0);

    const throwPropsVm = loadGasVm(undefined, undefined, { propsThrowOnGet: true });
    const throwPropsRun = (throwPropsVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:00:00Z'),
    });
    expect(throwPropsRun.corruptMarkerCount).toBe(2);
    expect(throwPropsRun.accepted).toBe(0);
    expect(throwPropsVm.sentPayloads).toHaveLength(0);

    // 4. Test 18 & 22: Lock acquisition failure fails closed with zero unprotected sends
    const lockBusyVm = loadGasVm(undefined, undefined, { lockSucceeds: false });
    const busy1 = (lockBusyVm.ctx.dispatchWebinarReminders_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:00:00Z'),
    });
    const busy2 = (lockBusyVm.ctx.sendWebinarReminder3Days_ as (o: unknown) => Record<string, unknown>)({
      referenceNow: new Date('2026-12-17T12:00:00Z'),
    });
    expect(busy1.ok).toBe(false);
    expect(busy1.code).toBe('LOCK_ACQUISITION_FAILED');
    expect(busy2.ok).toBe(false);
    expect(busy2.code).toBe('LOCK_ACQUISITION_FAILED');
    expect(lockBusyVm.sentPayloads).toHaveLength(0);

    // 5. Trigger migration preserves registration + cert edit triggers and SENT markers while installing recurring dispatcher
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T12:00:00Z'));
    try {
      const migVm = loadGasVm();
      migVm.propsStore.set('EI_REMINDER_SENT_3_DAYS_EXISTING', 'SENT');
      (migVm.ctx.setupWebinarReminderTriggers as () => void)();
      const handlers = migVm.projectTriggers.map((t) => t.getHandlerFunction());
      expect(handlers).toContain('handleNewRegistration');
      expect(handlers).toContain('handleCertificateAutomationEdit');
      expect(handlers).toContain('dispatchWebinarReminders_');
      expect(handlers).not.toContain('sendWebinarReminder3Days_');
      expect(handlers).not.toContain('sendWebinarReminder1Day_');
      expect(handlers).not.toContain('sendWebinarReminder1Hour_');
      expect(migVm.propsStore.get('EI_REMINDER_SENT_3_DAYS_EXISTING')).toBe('SENT');
    } finally {
      vi.useRealTimers();
    }
  });

  it('Section D: proves handleCertificateAutomationEdit, runCertificateAutomation, and credActionGetEligible_ fail closed while gates are DISABLED / unset', () => {
    const vmRun = loadGasVm();

    // 1. Invalid / irrelevant edit events exit safely without throwing or mutating
    (vmRun.ctx.handleCertificateAutomationEdit as (e: unknown) => void)(null);
    (vmRun.ctx.handleCertificateAutomationEdit as (e: unknown) => void)({});
    (vmRun.ctx.handleCertificateAutomationEdit as (e: unknown) => void)({
      range: { getSheet: () => ({ getName: () => 'Registrations' }) },
    });

    // 2. Edit on Attendance or Settings with Certificate System Status = DISABLED exits before issuance/Drive/email
    for (const sheetName of ['Attendance', 'Settings']) {
      (vmRun.ctx.handleCertificateAutomationEdit as (e: unknown) => void)({
        range: { getSheet: () => ({ getName: () => sheetName }) },
      });
    }
    expect(vmRun.sheets.Certificates).toHaveLength(1);
    expect(vmRun.sheets.CredentialRegistry).toHaveLength(1);
    expect(vmRun.sheets['Email Logs']).toHaveLength(1);
    expect(vmRun.sentPayloads).toHaveLength(0);
    expect(vmRun.wasDriveMutated()).toBe(false);

    // 3. Direct runCertificateAutomation & sendIssuedCertificateEmails_ fail closed when DISABLED or before webinar end
    (vmRun.ctx.runCertificateAutomation as () => void)();
    (vmRun.ctx.sendIssuedCertificateEmails_ as () => void)();
    expect(vmRun.sheets.Certificates).toHaveLength(1);
    expect(vmRun.sentPayloads).toHaveLength(0);
    expect(vmRun.wasDriveMutated()).toBe(false);

    // 4. credActionGetEligible_ fails closed when EIH_LEGACY_ELIGIBILITY_VERIFIED is unset or false
    const doPost = vmRun.ctx.doPost as (e: unknown) => { getContent: () => string };
    const eligOut = JSON.parse(
      doPost({
        postData: {
          contents: JSON.stringify({
            token: 'gas_secret_for_unit_test_123456',
            action: 'getEligible',
          }),
        },
      }).getContent()
    );
    expect(eligOut.success).toBe(false);
    expect(eligOut.code).toBe('ELIGIBILITY_SCHEMA_NOT_VERIFIED');
    expect(eligOut.eligible).toEqual([]);
  });

  it('inspectOwnerReadiness reports triggers/sheets/WhatsApp invite and stage windows cleanly without creating triggers, leaking secrets, or emitting PII', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T12:00:00Z'));
    try {
      const { ctx, sentPayloads, wasTriggerModified } = loadGasVm();
      const doPost = ctx.doPost as (e: unknown) => { getContent: () => string };
      const out = JSON.parse(
        doPost({
          postData: {
            contents: JSON.stringify({
              token: 'gas_secret_for_unit_test_123456',
              action: 'inspectOwnerReadiness',
            }),
          },
        }).getContent()
      );

      expect(out.success).toBe(true);
      expect(out.readOnly).toBe(true);
      expect(wasTriggerModified()).toBe(false);
      expect(sentPayloads).toHaveLength(0);
      expect(out.triggers.missingHandlers).toEqual([]);
      expect(out.triggers.scheduleApiExposedByGas).toBe(false);
      expect(out.triggers.installed.every((t: { triggerSource: string; matchesProductionSpreadsheet: boolean | null }) => t.triggerSource !== 'SPREADSHEETS' || t.matchesProductionSpreadsheet === true)).toBe(true);
      expect(out.sheets.Registrations.headersOk).toBe(true);
      expect(out.sheets.IssuanceAuditLog.headersOk).toBe(true);
      expect(out.settingsSummary.certificateSystemStatus).toBe('DISABLED');
      expect(out.settingsSummary.communityUrl.isWhatsAppChatInvite).toBe(true);
      expect(out.scriptPropertiesPresence.RESEND_API_KEY).toBe(true);
      expect(out.scriptPropertiesPresence.EIH_LEGACY_ELIGIBILITY_VERIFIED).toBe(false);
      expect(out.reminderReadiness.stageWindows['3_DAYS'].code).toBe('BEFORE_STAGE_START');

      const serialized = JSON.stringify(out);
      expect(serialized).not.toContain('re_test_secret_never_print');
      expect(serialized).not.toContain('gas_secret_for_unit_test_123456');
      expect(serialized).not.toContain('SECRETINVITETOKEN99');
      expect(serialized).not.toContain('alice@example.com');
    } finally {
      vi.useRealTimers();
    }
  });

  it('allows includeDisabledPreview getEligible after webinar end timestamp while Certificate System Status remains DISABLED', () => {
    const vmRun = loadGasVm(
      undefined,
      [
        ['Registration ID', 'Email Address', 'Full Name', 'Registration Status'],
        ['EIH-PCB-20261220-0001', 'alice@example.com', 'Alice Learner', 'REGISTERED'],
      ],
      {
        customAttendance: [
          [
            'Registration ID',
            'Email Address',
            'Full Name',
            'Attendance Status',
            'Join Time',
            'Leave Time',
            'Duration (Minutes)',
            'Certificate Eligibility',
            'Verified By',
            'Remarks',
          ],
          [
            'EIH-PCB-20261220-0001',
            'alice@example.com',
            'Alice Learner',
            'PRESENT',
            '5:00 PM',
            '6:00 PM',
            60,
            'VERIFIED ATTENDANCE',
            'Monu Prajapati',
            'Verified',
          ],
        ],
      }
    );

    const utilities = vmRun.ctx.Utilities as Record<string, unknown>;
    utilities.DigestAlgorithm = { SHA_256: 'SHA_256' };
    utilities.Charset = { UTF_8: 'UTF_8' };
    utilities.computeDigest = (_alg: unknown, val: string) =>
      Array.from(crypto.createHash('sha256').update(val, 'utf8').digest()).map((b) =>
        b > 127 ? b - 256 : b
      );

    const getEligible = vmRun.ctx.credActionGetEligible_ as (p: Record<string, unknown>) => Record<string, unknown>;

    // Before webinar end (17:30 IST): still fails closed even with includeDisabledPreview
    const beforeEnd = getEligible({
      includeDisabledPreview: true,
      _referenceNow: '2026-12-20T17:30:00+05:30',
    });
    expect(beforeEnd.webinarFinished).toBe(false);
    expect(beforeEnd.eligible).toEqual([]);

    // Without includeDisabledPreview: still fails closed on unverified schema
    const withoutPreview = getEligible({
      _referenceNow: '2026-12-20T19:30:00+05:30',
    });
    expect(withoutPreview.code).toBe('ELIGIBILITY_SCHEMA_NOT_VERIFIED');
    expect(withoutPreview.eligible).toEqual([]);

    // With includeDisabledPreview after webinar end (18:00 IST) & verified headers: returns verified candidate safely while DISABLED
    const afterEnd = getEligible({
      includeDisabledPreview: true,
      _referenceNow: '2026-12-20T19:30:00+05:30',
    });
    expect(afterEnd.success).toBe(true);
    expect(afterEnd.systemStatus).toBe('DISABLED');
    expect(afterEnd.webinarFinished).toBe(true);
    expect(afterEnd.eligible).toHaveLength(1);
    expect((afterEnd.eligible as Array<Record<string, unknown>>)[0]).toMatchObject({
      registrationId: 'EIH-PCB-20261220-0001',
      participantName: 'Alice Learner',
      recipientEmail: 'alice@example.com',
      attendancePercent: 100,
    });
  });
});
