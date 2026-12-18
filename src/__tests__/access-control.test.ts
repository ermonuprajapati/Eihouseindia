import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  extractBearerToken,
  requireAdmin,
  requireEditorOrAdmin,
} from '@/lib/access-control';
import { sanitizeRedirectPath } from '@/lib/redirect';
import { middleware } from '@/middleware';
import { GET as getAdminFeedback } from '@/app/api/admin/feedback/route';
import { DELETE as deleteAdminFeedback } from '@/app/api/admin/feedback/[id]/route';

const mockVerifyIdToken = vi.fn();
const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
};

const mockGetDoc = vi.fn();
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

describe('Access Control & Security Gates Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Token Extraction & Header Parsing', () => {
    it('extracts Bearer token properly from standard Authorization header', () => {
      const req = new Request('http://localhost:3000/api/test', {
        headers: { Authorization: 'Bearer test-valid-jwt-token-123' },
      });
      expect(extractBearerToken(req)).toBe('test-valid-jwt-token-123');
    });

    it('returns null when Authorization header is absent or not Bearer', () => {
      const req1 = new Request('http://localhost:3000/api/test');
      expect(extractBearerToken(req1)).toBeNull();

      const req2 = new Request('http://localhost:3000/api/test', {
        headers: { Authorization: 'Basic dXNlcjpwYXNz' },
      });
      expect(extractBearerToken(req2)).toBeNull();
    });
  });

  describe('2. Server Access Control Authorizer (authorizeRequest)', () => {
    it('rejects unauthenticated requests with 401 status', async () => {
      const req = new Request('http://localhost:3000/api/admin/mail');
      const res = await authorizeRequest(req);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.response.status).toBe(401);
        const data = await res.response.json();
        expect(data.error).toContain('Missing or malformed Bearer token');
      }
    });

    it('rejects invalid or expired tokens with 401 status', async () => {
      mockVerifyIdToken.mockRejectedValueOnce(new Error('Firebase ID token has expired'));
      const req = new Request('http://localhost:3000/api/admin/mail', {
        headers: { Authorization: 'Bearer expired-jwt-token' },
      });

      const res = await authorizeRequest(req);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.response.status).toBe(401);
        const data = await res.response.json();
        expect(data.error).toContain('Invalid or expired authentication credentials');
      }
    });

    it('rejects users with standard USER role when ADMIN role is required (403 Forbidden)', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'user_123',
        email: 'engineer@example.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'USER', phoneNormalized: '9876543210' }),
      });

      const req = new Request('http://localhost:3000/api/admin/settings', {
        headers: { Authorization: 'Bearer valid-user-token' },
      });

      const res = await requireAdmin(req);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.response.status).toBe(403);
        const data = await res.response.json();
        expect(data.error).toContain('Forbidden: Requires [ADMIN] role');
      }
    });

    it('authorizes verified EDITOR for editor-accessible routes', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'editor_456',
        email: 'editor@eihouseindia.in',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'EDITOR', phoneNormalized: '9876543210' }),
      });

      const req = new Request('http://localhost:3000/api/admin/moderate', {
        headers: { Authorization: 'Bearer valid-editor-token' },
      });

      const res = await requireEditorOrAdmin(req);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.actor.role).toBe('EDITOR');
        expect(res.actor.uid).toBe('editor_456');
      }
    });

    it('authorizes verified ADMIN for admin-only routes', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'admin_789',
        email: 'founder@eihouseindia.in',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'ADMIN', phoneNormalized: '9876543210' }),
      });

      const req = new Request('http://localhost:3000/api/admin/users/role', {
        headers: { Authorization: 'Bearer valid-admin-token' },
      });

      const res = await requireAdmin(req);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.actor.role).toBe('ADMIN');
        expect(res.actor.uid).toBe('admin_789');
      }
    });

    it('authorizes bootstrap admin email as ADMIN when active profile with phone exists', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'bootstrap_superadmin',
        email: 'er.monuprajapati.2024@gmail.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'ADMIN', status: 'ACTIVE', phoneNormalized: '9876543210' }),
      });

      const req = new Request('http://localhost:3000/api/admin/secure', {
        headers: { Authorization: 'Bearer valid-bootstrap-token' },
      });

      const res = await requireAdmin(req);
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.actor.isBootstrapAdmin).toBe(true);
        expect(res.actor.role).toBe('ADMIN');
      }
      expect(mockVerifyIdToken).toHaveBeenCalledWith('valid-bootstrap-token', true);
    });

    it('rejects hardcoded dev secret on requireEditorOrAdmin and allows explicit allowInternalSecret only when INTERNAL_TEST_SECRET is configured', async () => {
      delete process.env.INTERNAL_TEST_SECRET;
      const devKeyReq = new Request('http://localhost:3000/api/admin/mail/simulate', {
        headers: { 'x-internal-test-secret': 'eihouse-internal-dev-key' },
      });

      const rejected = await requireEditorOrAdmin(devKeyReq);
      expect(rejected.success).toBe(false);
      if (!rejected.success) {
        expect(rejected.response.status).toBe(401);
      }

      process.env.INTERNAL_TEST_SECRET = 'super-strong-internal-secret-value-1234';
      try {
        const optInReq = new Request('http://localhost:3000/api/internal/worker', {
          headers: { 'x-internal-test-secret': 'super-strong-internal-secret-value-1234' },
        });
        const allowed = await authorizeRequest(optInReq, {
          allowedRoles: ['ADMIN'],
          allowInternalSecret: true,
        });
        expect(allowed.success).toBe(true);
        if (allowed.success) {
          expect(allowed.actor.uid).toBe('internal_system');
          expect(allowed.actor.role).toBe('ADMIN');
        }
      } finally {
        delete process.env.INTERNAL_TEST_SECRET;
      }
    });

    it('rejects suspended non-bootstrap accounts via custom claim or Firestore status with 403', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'suspended_claim_uid',
        email: 'suspended@example.com',
        email_verified: true,
        suspended: true,
      });

      const claimReq = new Request('http://localhost:3000/api/admin/credentials', {
        headers: { Authorization: 'Bearer suspended-claim-token' },
      });
      const claimRes = await requireAdmin(claimReq);
      expect(claimRes.success).toBe(false);
      if (!claimRes.success) {
        expect(claimRes.response.status).toBe(403);
      }

      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'suspended_doc_uid',
        email: 'suspended2@example.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'ADMIN', status: 'SUSPENDED' }),
      });

      const docReq = new Request('http://localhost:3000/api/admin/credentials', {
        headers: { Authorization: 'Bearer suspended-doc-token' },
      });
      const docRes = await requireAdmin(docReq);
      expect(docRes.success).toBe(false);
      if (!docRes.success) {
        expect(docRes.response.status).toBe(403);
      }
    });

    it('rejects unverified email accounts (email_verified !== true) for ADMIN and EDITOR access with 403', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'unverified_admin_uid',
        email: 'unverified-admin@eihouseindia.in',
        email_verified: false,
        role: 'ADMIN',
      });

      const req = new Request('http://localhost:3000/api/admin/credentials', {
        headers: { Authorization: 'Bearer unverified-admin-token' },
      });

      const res = await requireAdmin(req);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.response.status).toBe(403);
        const body = await res.response.json();
        expect(body.error).toContain('Email verification is required');
      }
    });

    it('rejects SUSPENDED accounts even when token carries ADMIN claim (403)', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'suspended_admin_uid',
        email: 'admin@eihouseindia.in',
        email_verified: true,
        role: 'ADMIN',
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'ADMIN', status: 'SUSPENDED', phoneNormalized: '9876543210' }),
      });

      const req = new Request('http://localhost:3000/api/admin/credentials', {
        headers: { Authorization: 'Bearer suspended-admin-token' },
      });

      const res = await requireAdmin(req);
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.response.status).toBe(403);
        const body = await res.response.json();
        expect(body.error).toContain('suspended');
      }
    });

    it('rejects users with missing profile (PROFILE_NOT_FOUND) and empty phone (PHONE_REQUIRED)', async () => {
      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'ghost_api_uid',
        email: 'ghost@example.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({ exists: false });

      const missingRes = await authorizeRequest(
        new Request('http://localhost:3000/api/engineering-lab/projects', {
          headers: { Authorization: 'Bearer ghost-token' },
        })
      );
      expect(missingRes.success).toBe(false);
      if (!missingRes.success) {
        expect(missingRes.response.status).toBe(403);
        expect((await missingRes.response.json()).code).toBe('PROFILE_NOT_FOUND');
      }

      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'legacy_no_phone_uid',
        email: 'legacy@example.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'USER', status: 'ACTIVE', phoneNormalized: '' }),
      });

      const noPhoneRes = await authorizeRequest(
        new Request('http://localhost:3000/api/engineering-lab/projects', {
          headers: { Authorization: 'Bearer legacy-token' },
        })
      );
      expect(noPhoneRes.success).toBe(false);
      if (!noPhoneRes.success) {
        expect(noPhoneRes.response.status).toBe(403);
        expect((await noPhoneRes.response.json()).code).toBe('PHONE_REQUIRED');
      }

      mockVerifyIdToken.mockResolvedValueOnce({
        uid: 'malformed_phone_uid',
        email: 'badphone@example.com',
        email_verified: true,
      });
      mockGetDoc.mockResolvedValueOnce({
        exists: true,
        data: () => ({ role: 'USER', status: 'ACTIVE', phone: 'not-a-phone', phoneNormalized: '123' }),
      });

      const malformedPhoneRes = await authorizeRequest(
        new Request('http://localhost:3000/api/engineering-lab/projects', {
          headers: { Authorization: 'Bearer badphone-token' },
        })
      );
      expect(malformedPhoneRes.success).toBe(false);
      if (!malformedPhoneRes.success) {
        expect(malformedPhoneRes.response.status).toBe(403);
        expect((await malformedPhoneRes.response.json()).code).toBe('PHONE_REQUIRED');
      }
    });
  });

  describe('3. Edge Middleware Route Protection & Security Headers', () => {
    it('injects mandatory production security headers on all responses', () => {
      const req = new NextRequest('http://localhost:3000/articles');
      const res = middleware(req);

      expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
      expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('Permissions-Policy')).toContain('camera=()');
      expect(res.headers.get('X-DNS-Prefetch-Control')).toBe('on');
      expect(res.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'self'");
    });

    it('blocks unauthenticated requests to /api/admin/* at the edge with 401', async () => {
      const req = new NextRequest('http://localhost:3000/api/admin/feedback');
      const res = middleware(req);

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Unauthorized: Admin authentication credentials required');
    });

    it('allows /api/admin/* requests containing Bearer tokens through to handlers', () => {
      const req = new NextRequest('http://localhost:3000/api/admin/feedback', {
        headers: { Authorization: 'Bearer some-auth-token' },
      });
      const res = middleware(req);
      expect(res.status).toBe(200);
    });

    it('allows public routes (/auth/login, /about, /blog) to pass through cleanly', () => {
      const req = new NextRequest('http://localhost:3000/auth/login');
      const res = middleware(req);
      expect(res.status).toBe(200);
    });
  });

  describe('4. Admin API Endpoint Gates', () => {
    it('rejects unauthenticated GET /api/admin/feedback with 401', async () => {
      const req = new Request('http://localhost:3000/api/admin/feedback');
      const res = await getAdminFeedback(req);
      expect(res.status).toBe(401);
    });

    it('rejects unauthenticated DELETE /api/admin/feedback/:id with 401', async () => {
      const req = new Request('http://localhost:3000/api/admin/feedback/fb_123', {
        method: 'DELETE',
      });
      const res = await deleteAdminFeedback(req, { params: Promise.resolve({ id: 'fb_123' }) });
      expect(res.status).toBe(401);
    });
  });

  describe('5. Safe Redirect Path Sanitization (sanitizeRedirectPath)', () => {
    it('allows valid relative paths and preserves query parameters and hashes', () => {
      expect(sanitizeRedirectPath('/engineering-lab')).toBe('/engineering-lab');
      expect(sanitizeRedirectPath('/dashboard/editor')).toBe('/dashboard/editor');
      expect(sanitizeRedirectPath('/products?action=order&productId=p123')).toBe(
        '/products?action=order&productId=p123'
      );
      expect(sanitizeRedirectPath('/contact?subject=Platform+Feedback#comments')).toBe(
        '/contact?subject=Platform+Feedback#comments'
      );
    });

    it('rejects external absolute URLs and protocol-relative evasions', () => {
      expect(sanitizeRedirectPath('https://evil.com')).toBe('/');
      expect(sanitizeRedirectPath('http://attacker.com/steal')).toBe('/');
      expect(sanitizeRedirectPath('//evil.com')).toBe('/');
      expect(sanitizeRedirectPath('//evil.com/path')).toBe('/');
    });

    it('rejects backslash escapes and script schemes', () => {
      expect(sanitizeRedirectPath('/\\evil.com')).toBe('/');
      expect(sanitizeRedirectPath('/\\/evil.com')).toBe('/');
      expect(sanitizeRedirectPath('javascript:alert(1)')).toBe('/');
      expect(sanitizeRedirectPath('data:text/html,test')).toBe('/');
    });

    it('falls back to provided fallback or default / on invalid or empty inputs', () => {
      expect(sanitizeRedirectPath(null)).toBe('/');
      expect(sanitizeRedirectPath(undefined)).toBe('/');
      expect(sanitizeRedirectPath('')).toBe('/');
      expect(sanitizeRedirectPath('   ')).toBe('/');
      expect(sanitizeRedirectPath('invalid-no-slash', '/fallback-path')).toBe('/fallback-path');
    });
  });
});
