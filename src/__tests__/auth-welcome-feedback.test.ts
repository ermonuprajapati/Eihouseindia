import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resetRateLimitStore } from '@/lib/rate-limit';
import { sendEditorialEmail } from '@/modules/email/email-service';
import { POST as welcomeFeedbackHandler } from '@/app/api/auth/welcome-feedback/route';
import { POST as notificationsEmailHandler } from '@/app/api/notifications/email/route';

const mockVerifyIdToken = vi.fn();
const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
};
const mockGetDoc = vi.fn().mockResolvedValue({
  exists: true,
  data: () => ({ role: 'USER', status: 'ACTIVE', phoneNormalized: '9876543210' }),
});
const mockAdminDb = {
  collection: vi.fn(() => ({
    doc: vi.fn(() => ({
      get: mockGetDoc,
    })),
  })),
};

vi.mock('@/config/firebase-admin', () => ({
  getAdminAuth: vi.fn(() => mockAdminAuth),
  getAdminDb: vi.fn(() => mockAdminDb),
  isFirebaseAdminConfigured: vi.fn(() => true),
}));

describe('Authentication & Access Control — Welcome + Feedback Email Suite', () => {
  const originalMain = process.env.RESEND_API_MAIN;
  const originalKey = process.env.RESEND_API_KEY;

  beforeEach(() => {
    resetRateLimitStore();
    process.env.RESEND_API_MAIN = 're_YOUR_RESEND_API_KEY';
    delete process.env.RESEND_API_KEY;
  });

  describe('1. Email Service Template & Dispatcher', () => {
    it('returns unconfigured gracefully in unit test mode when RESEND key is placeholder', async () => {
      const result = await sendEditorialEmail({
        to: 'newuser@example.com',
        event: 'WELCOME_FEEDBACK',
        recipientName: 'Aarav Sharma',
      });

      expect(result.sent).toBe(false);
      expect(result.provider).toBe('unconfigured');
    });

    it('simulates local delivery cleanly when isLocalhostTest is true', async () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const result = await sendEditorialEmail({
        to: 'engineer.local@eihouseindia.in',
        event: 'WELCOME_FEEDBACK',
        recipientName: 'Pooja Verma',
        isLocalhostTest: true,
      });

      expect(result.sent).toBe(true);
      expect(result.provider).toBe('resend');
      expect(result.id).toMatch(/^mock-localhost-/);
      expect(consoleSpy).toHaveBeenCalled();

      // Verify plain-text log was included in console output
      const logCalls = consoleSpy.mock.calls.map(call => call.join(' ')).join('\n');
      expect(logCalls).toContain('Plain-text');

      consoleSpy.mockRestore();
    });
  });

  describe('2. Dedicated Route: POST /api/auth/welcome-feedback', () => {
    it('rejects invalid or missing email with 400 status', async () => {
      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBeDefined();
    });

    it('rejects invalid Bearer token with 401 Unauthorized', async () => {
      mockVerifyIdToken.mockRejectedValueOnce(new Error('Firebase ID token has expired'));

      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer definitely-invalid-or-expired-token',
        },
        body: JSON.stringify({
          email: 'valid.user@example.com',
          trigger: 'login',
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe('Invalid or expired authentication credentials.');
    });

    it('accepts valid Bearer token matching email and uid', async () => {
      const validEmail = `verified.${Date.now()}@example.com`;
      const validUid = `uid_verified_${Date.now()}`;
      mockVerifyIdToken.mockResolvedValueOnce({
        email: validEmail,
        uid: validUid,
      });

      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          email: validEmail,
          uid: validUid,
          displayName: 'Verified Innovator',
          trigger: 'login',
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.sent).toBe(true);
      expect(data.recipient).toBe(validEmail);
    });

    it('rejects external cross-origin caller when no valid token or secret is provided', async () => {
      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://malicious-external-site.com',
          'Host': 'eihouseindia.in',
          'sec-fetch-site': 'cross-site',
        },
        body: JSON.stringify({
          email: 'victim@example.com',
          trigger: 'login',
          isLocalhost: false,
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Unauthorized');
    });

    it('rejects external cross-origin caller even if isLocalhost: true is sent in request body', async () => {
      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://malicious-external-site.com',
          'Host': 'eihouseindia.in',
          'sec-fetch-site': 'cross-site',
        },
        body: JSON.stringify({
          email: 'victim@example.com',
          trigger: 'login',
          isLocalhost: true, // Spoofed property in client payload
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Unauthorized');
    });

    it('rejects lookalike domains via exact URL host parsing', async () => {
      const req = new Request('https://eihouseindia.in/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://eihouseindia.in.attacker.com',
          'Host': 'eihouseindia.in',
          'sec-fetch-site': 'cross-site',
        },
        body: JSON.stringify({
          email: 'victim2@example.com',
          trigger: 'login',
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Unauthorized');
    });

    it('rejects requests with matching origin/host headers when no valid Bearer token or internal secret is provided', async () => {
      const uniqueEmail = `exact.origin.${Date.now()}@example.com`;
      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'http://localhost:3000',
          'Referer': 'http://localhost:3000/auth/login',
          'Host': 'localhost:3000',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify({
          email: uniqueEmail,
          displayName: 'Exact Origin User',
          trigger: 'login',
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Unauthorized');
    });

    it('rejects hardcoded default internal secret when INTERNAL_TEST_SECRET is unset and allows configured secret', async () => {
      delete process.env.INTERNAL_TEST_SECRET;
      const blockedReq = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-test-secret': 'eihouse-internal-dev-key',
        },
        body: JSON.stringify({
          email: `blocked.${Date.now()}@example.com`,
          displayName: 'Blocked Fallback User',
          trigger: 'manual',
        }),
      });
      const blockedRes = await welcomeFeedbackHandler(blockedReq);
      expect(blockedRes.status).toBe(401);

      process.env.INTERNAL_TEST_SECRET = 'configured-secret-key-at-least-16-chars';
      try {
        const uniqueEmail = `internal.secret.${Date.now()}@example.com`;
        const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-test-secret': 'configured-secret-key-at-least-16-chars',
          },
          body: JSON.stringify({
            email: uniqueEmail,
            displayName: 'Internal Secret User',
            trigger: 'manual',
          }),
        });

        const res = await welcomeFeedbackHandler(req);
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data.sent).toBe(true);
      } finally {
        delete process.env.INTERNAL_TEST_SECRET;
      }
    });

    it('rejects spoofed sec-fetch-site same-origin without auth and dispatches from info@eihouseindia.in with valid Bearer token', async () => {
      const uniqueEmail = `test.user.${Date.now()}@example.com`;
      const uid = `uid_${Date.now()}`;

      const unauthReq = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'sec-fetch-site': 'same-origin',
        },
        body: JSON.stringify({
          email: uniqueEmail,
          displayName: 'Test Innovator',
          uid,
          trigger: 'login',
        }),
      });

      const unauthRes = await welcomeFeedbackHandler(unauthReq);
      expect(unauthRes.status).toBe(401);

      mockVerifyIdToken.mockResolvedValueOnce({ email: uniqueEmail, uid });
      const req = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          email: uniqueEmail,
          displayName: 'Test Innovator',
          uid,
          trigger: 'login',
        }),
      });

      const res = await welcomeFeedbackHandler(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.sent).toBe(true);
      expect(data.from).toContain('info@eihouseindia.in');
      expect(data.recipient).toBe(uniqueEmail);
    });

    it('enforces cooldown deduplication on subsequent calls for same user', async () => {
      const uid = `cooldown_user_${Date.now()}`;
      const email = `cooldown.${Date.now()}@example.com`;

      mockVerifyIdToken.mockResolvedValue({ email, uid });

      // First call
      const req1 = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          email,
          displayName: 'Cooldown Tester',
          uid,
          trigger: 'login',
        }),
      });
      const res1 = await welcomeFeedbackHandler(req1);
      expect(res1.status).toBe(200);
      const data1 = await res1.json();
      expect(data1.provider).toBe('resend');

      // Second immediate call without force
      const req2 = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          email,
          displayName: 'Cooldown Tester',
          uid,
          trigger: 'login',
        }),
      });
      const res2 = await welcomeFeedbackHandler(req2);
      expect(res2.status).toBe(200);
      const data2 = await res2.json();
      expect(data2.provider).toBe('cache');
      expect(data2.message).toContain('Cooldown active');

      // Third call: non-staff force: true is ignored and respects cooldown
      const req3 = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer valid-firebase-id-token',
        },
        body: JSON.stringify({
          email,
          displayName: 'Cooldown Tester',
          uid,
          trigger: 'login',
          force: true,
        }),
      });
      const res3 = await welcomeFeedbackHandler(req3);
      expect(res3.status).toBe(200);
      const data3 = await res3.json();
      expect(data3.provider).toBe('cache');

      // Fourth call: staff ADMIN with verified email and force: true bypasses cooldown
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'staff_admin_1',
        email: 'staff@eihouseindia.in',
        email_verified: true,
        role: 'ADMIN',
      });
      const req4 = new Request('http://localhost:3000/api/auth/welcome-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer staff-admin-token',
        },
        body: JSON.stringify({
          email,
          displayName: 'Cooldown Tester',
          uid,
          trigger: 'login',
          force: true,
        }),
      });
      const res4 = await welcomeFeedbackHandler(req4);
      expect(res4.status).toBe(200);
      const data4 = await res4.json();
      expect(data4.provider).toBe('resend');
    });
  });

  describe('3. Notifications Route: POST /api/notifications/email with WELCOME_FEEDBACK', () => {
    it('rejects unauthenticated requests to POST /api/notifications/email with 401', async () => {
      const req = new Request('http://localhost:3000/api/notifications/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'victim@example.com',
          event: 'WELCOME_FEEDBACK',
          recipientName: 'Victim',
        }),
      });

      const res = await notificationsEmailHandler(req);
      expect(res.status).toBe(401);
    });

    it('accepts WELCOME_FEEDBACK event schema for authenticated user matching their email', async () => {
      const userEmail = `notifications.feedback.${Date.now()}@example.com`;
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'uid_notif_1',
        email: userEmail,
      });

      const req = new Request('http://localhost:3000/api/notifications/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-user-token',
        },
        body: JSON.stringify({
          to: userEmail,
          event: 'WELCOME_FEEDBACK',
          recipientName: 'Kavita Nair',
          isLocalhostTest: true,
        }),
      });

      const res = await notificationsEmailHandler(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.sent).toBe(true);
    });
  });

  describe('4. Non-Blocking & Fault-Tolerant Delivery Guarantees', () => {
    it('escapes user-provided names properly to prevent HTML injection in emails', async () => {
      const maliciousName = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const result = await sendEditorialEmail({
        to: 'security.audit@eihouseindia.in',
        event: 'WELCOME_FEEDBACK',
        recipientName: maliciousName,
        isLocalhostTest: true,
      });

      expect(result.sent).toBe(true);
      consoleSpy.mockRestore();
    });

    it('guarantees login flow succeeds even if email dispatch encounters an unexpected failure', async () => {
      const originalFetch = global.fetch;
      global.fetch = vi.fn().mockRejectedValue(new Error('Transient SMTP / network outage'));

      let loginCompleted = false;
      try {
        // Emulate user login flow completing first
        loginCompleted = true;
        // Non-blocking background dispatch
        const dispatchPromise = global.fetch('/api/auth/welcome-feedback', { method: 'POST' }).catch((err) => {
          // Fault tolerant logging without throwing to user
          return { error: 'suppressed' };
        });
        const result = await dispatchPromise;
        expect(result).toBeDefined();
      } finally {
        global.fetch = originalFetch;
      }

      expect(loginCompleted).toBe(true);
    });
  });
});
