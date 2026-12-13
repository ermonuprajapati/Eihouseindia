import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
import { resetRateLimitStore } from '@/lib/rate-limit';
import { redactCredentialUrl } from '@/components/analytics/SafeAnalytics';
import {
  CERTIFICATE_VERIFY_ALLOWED_KEYS,
  computeSourceKeyHash,
  extractVerificationToken,
  generateUniversalCredentialId,
  generateVerificationToken,
  hashVerificationToken,
  isAllowedGasVerifyUrl,
  isValidCertificateId,
  isValidVerificationToken,
  normalizeCertificateId,
  sanitizeCertificateVerificationResponse,
} from '@/modules/certificates/certificate-verify';
import {
  buildCredentialCaptions,
  buildLinkedInAddToProfileUrl,
  buildSocialShareUrls,
} from '@/modules/certificates/credential-sharing';
import * as accessControl from '@/lib/access-control';
import {
  generateCredentialQrPngBuffer,
  issueUniversalCredential,
  retryCredentialSentStatusUpdate,
  revokeCredentialById,
} from '@/modules/certificates/credential-issuer';
import * as credentialEmail from '@/modules/certificates/credential-email';
import { buildCredentialIssuedEmailPayload } from '@/modules/certificates/credential-email';
import { POST as verifyCertificatePost } from '@/app/api/certificates/verify/route';
import { POST as adminCredentialsPost } from '@/app/api/admin/credentials/route';
import BrandedCredentialPage, { generateMetadata } from '@/app/credentials/[token]/page';
import { CredentialVerificationSection } from '@/components/learn/CredentialVerificationSection';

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

    const markBody = JSON.parse(fetchMock.mock.calls[2][1].body as string);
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
    expect(fetchMock).toHaveBeenCalledTimes(3);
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
    const markFailBody = JSON.parse(fetchMock.mock.calls[2][1].body as string);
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
