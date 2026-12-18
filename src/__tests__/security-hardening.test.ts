import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { checkRateLimit, resetRateLimitStore } from '@/lib/rate-limit';
import { middleware } from '@/middleware';

const mockVerifyIdToken = vi.fn();
const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
};

const mockGetDoc = vi.fn();
const mockSetDoc = vi.fn().mockResolvedValue(undefined);
const mockDeleteDoc = vi.fn().mockResolvedValue(undefined);

const mockAdminDb = {
  collection: vi.fn(() => ({
    doc: vi.fn(() => ({
      get: mockGetDoc,
      set: mockSetDoc,
      delete: mockDeleteDoc,
    })),
  })),
};

vi.mock('@/config/firebase-admin', () => ({
  getAdminAuth: vi.fn(() => mockAdminAuth),
  getAdminDb: vi.fn(() => mockAdminDb),
  isFirebaseAdminConfigured: vi.fn(() => true),
}));

vi.mock('@/config/cloudinary', () => ({
  cloudinary: { uploader: { upload: vi.fn(), destroy: vi.fn() } },
  isCloudinaryConfigured: vi.fn(() => false),
}));

import { POST as postRevalidate } from '@/app/api/revalidate/route';
import { POST as postMedia } from '@/app/api/media/route';
import { GET as getMediaById, DELETE as deleteMediaById } from '@/app/api/media/[id]/route';
import { POST as postResendWebhook } from '@/app/api/webhooks/resend/route';
import { POST as postNotificationsEmail } from '@/app/api/notifications/email/route';
import { GET as getHealth } from '@/app/api/health/route';
import { POST as postLabProjects } from '@/app/api/engineering-lab/projects/route';
import { GET as getAuthRole } from '@/app/api/auth/role/route';

describe('Phase 1 Security & Anti-Hack Hardening Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
  });

  it('blocks /api/admin/* edge requests carrying hardcoded dev secret fallback', () => {
    delete process.env.INTERNAL_TEST_SECRET;
    const req = new NextRequest('https://eihouseindia.in/api/admin/feedback', {
      headers: { 'x-internal-test-secret': 'eihouse-internal-dev-key' },
    });
    const res = middleware(req);
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated and non-editor POST /api/revalidate requests', async () => {
    const unauthRes = await postRevalidate(
      new Request('http://localhost:3000/api/revalidate', {
        method: 'POST',
        body: JSON.stringify({ path: '/products' }),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'user@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });

    const userRes = await postRevalidate(
      new Request('http://localhost:3000/api/revalidate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-user-token',
        },
        body: JSON.stringify({ path: '/products' }),
      })
    );
    expect(userRes.status).toBe(403);
  });

  it('blocks unauthenticated POST /api/media, rejects SVG uploads, and enforces ownership on DELETE', async () => {
    const unauthUpload = await postMedia(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaId: 'med_unauth_1',
          fileName: 'evil.png',
          mimeType: 'image/png',
          sizeBytes: 120,
          base64: 'iVBORw0KGgoAAAANSUhEUg==',
        }),
      })
    );
    expect(unauthUpload.status).toBe(401);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'user@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });

    const svgRes = await postMedia(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-user-token',
        },
        body: JSON.stringify({
          mediaId: 'med_svg_1',
          fileName: 'xss.svg',
          mimeType: 'image/svg+xml',
          sizeBytes: 120,
          base64: 'PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+',
        }),
      })
    );
    expect(svgRes.status).toBe(400);

    // Owner check on DELETE /api/media/:id
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_attacker', email: 'attacker@example.com' });
    mockGetDoc
      .mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) }) // users role lookup
      .mockResolvedValueOnce({ exists: true, data: () => ({ uploaderId: 'user_victim' }) }); // media doc

    const delRes = await deleteMediaById(
      new Request('http://localhost:3000/api/media/med_123', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer attacker-token' },
      }),
      { params: Promise.resolve({ id: 'med_123' }) }
    );
    expect(delRes.status).toBe(403);
    expect(mockDeleteDoc).not.toHaveBeenCalled();

    // Rejects spoofed PNG magic bytes
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'user@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });
    const fakePngRes = await postMedia(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-user-token',
        },
        body: JSON.stringify({
          mediaId: 'med_fake_png',
          fileName: 'fake.png',
          mimeType: 'image/png',
          sizeBytes: 32,
          base64: Buffer.from('<script>alert(1)</script>').toString('base64'),
        }),
      })
    );
    expect(fakePngRes.status).toBe(400);

    // Rejects overwriting an existing mediaId owned by another user
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_attacker', email: 'attacker@example.com' });
    mockGetDoc
      .mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) })
      .mockResolvedValueOnce({ exists: true, data: () => ({ uploaderId: 'user_victim' }) })
      .mockResolvedValueOnce({ exists: false });
    const validPngBase64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]).toString('base64');
    const overwriteRes = await postMedia(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer attacker-token',
        },
        body: JSON.stringify({
          mediaId: 'med_victim_owned',
          fileName: 'avatar.png',
          mimeType: 'image/png',
          sizeBytes: 9,
          base64: validPngBase64,
        }),
      })
    );
    expect(overwriteRes.status).toBe(403);
  });

  it('serves legacy SVG media with sandbox CSP, nosniff, and attachment disposition', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        mimeType: 'image/svg+xml',
        data: Buffer.from('<svg onload="alert(1)"></svg>').toString('base64'),
      }),
    });

    const res = await getMediaById(new Request('http://localhost:3000/api/media/legacy_svg'), {
      params: Promise.resolve({ id: 'legacy_svg' }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Content-Security-Policy')).toContain('sandbox');
    expect(res.headers.get('Content-Disposition')).toContain('attachment');
  });

  it('rejects unsigned or unconfigured POST /api/webhooks/resend requests', async () => {
    delete process.env.RESEND_WEBHOOK_SECRET;
    const unconfigured = await postResendWebhook(
      new Request('http://localhost:3000/api/webhooks/resend', {
        method: 'POST',
        body: JSON.stringify({ type: 'email.received', data: {} }),
      })
    );
    expect(unconfigured.status).toBe(503);

    process.env.RESEND_WEBHOOK_SECRET = 'whsec_test_secret_value';
    try {
      const unsigned = await postResendWebhook(
        new Request('http://localhost:3000/api/webhooks/resend', {
          method: 'POST',
          body: JSON.stringify({ type: 'email.received', data: {} }),
        })
      );
      expect(unsigned.status).toBe(401);
    } finally {
      delete process.env.RESEND_WEBHOOK_SECRET;
    }
  });

  it('prevents non-staff users from sending admin receipt emails or spoofing recipient via /api/notifications/email', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'student@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });

    const receiptRes = await postNotificationsEmail(
      new Request('http://localhost:3000/api/notifications/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer user-token',
        },
        body: JSON.stringify({
          to: 'victim@example.com',
          event: 'PAYMENT_RECEIPT',
          recipientName: 'Victim',
        }),
      })
    );
    expect(receiptRes.status).toBe(403);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'student@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });

    const spoofRes = await postNotificationsEmail(
      new Request('http://localhost:3000/api/notifications/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer user-token',
        },
        body: JSON.stringify({
          to: 'someone-else@example.com',
          event: 'WELCOME',
          recipientName: 'Student',
        }),
      })
    );
    expect(spoofRes.status).toBe(403);
  });

  it('sanitizes XSS vectors including slash-tag, interactive media, and entity-encoded URIs', () => {
    const dirty =
      '<p>Hello <strong>Engineer</strong></p><script>alert(1)</script><img src=x onerror="fetch(\'https://evil.com\')" /><img/onerror="alert(1)" src=x><details open ontoggle="alert(1)">x</details><video><source onerror="alert(1)"></video><a href="javascript:alert(2)">Click</a><a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;alert(3)">Hex</a><iframe src="https://evil.com"></iframe>';
    const clean = sanitizeEmailHtml(dirty);
    expect(clean).toContain('<p>Hello <strong>Engineer</strong></p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('<details');
    expect(clean).not.toContain('<video');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('ontoggle');
    expect(clean).not.toContain('javascript:');
  });

  it('enforces bounded rate limits and strips sensitive config from /api/health', async () => {
    expect(checkRateLimit('test:ip', 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit('test:ip', 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit('test:ip', 2, 60_000);
    expect(third.allowed).toBe(false);

    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const json = await healthRes.json();
    expect(json.status).toBe('ok');
    expect(json.projectId).toBeUndefined();
    expect(json.firebaseAdminConfigured).toBeUndefined();
    expect(json.resendConfigured).toBeUndefined();
  });

  it('requires auth and validates/rate-limits POST /api/engineering-lab/projects', async () => {
    const unauthRes = await postLabProjects(
      new NextRequest('http://localhost:3000/api/engineering-lab/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'LED Blinker Test Circuit',
          author: 'Guest Student',
          category: 'mcu',
          projectData: { components: [{ id: 'c1' }], wires: [] },
        }),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'lab_user_1', email: 'maker@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', status: 'ACTIVE', phoneNormalized: '9876543210' }) });

    const invalidRes = await postLabProjects(
      new NextRequest('http://localhost:3000/api/engineering-lab/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-lab-token',
        },
        body: JSON.stringify({ title: 'x' }),
      })
    );
    expect(invalidRes.status).toBe(400);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'lab_user_1', email: 'maker@example.com' });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', status: 'ACTIVE', phoneNormalized: '9876543210' }) });

    const validRes = await postLabProjects(
      new NextRequest('http://localhost:3000/api/engineering-lab/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-lab-token',
        },
        body: JSON.stringify({
          title: 'LED Blinker Test Circuit',
          author: 'Maker Student',
          category: 'mcu',
          projectData: { components: [{ id: 'c1' }], wires: [] },
        }),
      })
    );
    expect(validRes.status).toBe(200);
    const validData = await validRes.json();
    expect(validData.success).toBe(true);
    expect(validData.projectId).toBeDefined();
  });

  it('protects GET /api/auth/role with 401 when unauthenticated', async () => {
    const res = await getAuthRole(new Request('http://localhost:3000/api/auth/role'));
    expect(res.status).toBe(401);
  });
});
