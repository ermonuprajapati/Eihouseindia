import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resetRateLimitStore } from '@/lib/rate-limit';
import { hashEmailKey, hashOtp } from '@/lib/auth-server';
import { sanitizeExternalHttpUrl } from '@/lib/validation';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { safeParseProjectJson } from '@/modules/engineering-lab/utils/export-helpers';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import { DEFAULT_SYMPOSIUM_EVENTS } from '@/modules/webinar/symposium-catalog';

type DocMap = Record<string, Record<string, unknown>>;

const state: {
  adminConfigured: boolean;
  docs: DocMap;
  throwInTransaction: boolean;
  throwInEmail: boolean;
  emailSent: boolean;
  emailReason?: string;
} = {
  adminConfigured: true,
  docs: {},
  throwInTransaction: false,
  throwInEmail: false,
  emailSent: true,
  emailReason: undefined,
};

const {
  mockGeneratePasswordResetLink,
  mockGetUserByEmail,
  mockUpdateUser,
  mockRevokeRefreshTokens,
  mockSendEditorialEmail,
} = vi.hoisted(() => ({
  mockGeneratePasswordResetLink: vi
    .fn()
    .mockResolvedValue('https://eihouseindia.in/__/auth/action?oobCode=test'),
  mockGetUserByEmail: vi.fn(),
  mockUpdateUser: vi.fn().mockResolvedValue({}),
  mockRevokeRefreshTokens: vi.fn().mockResolvedValue(undefined),
  mockSendEditorialEmail: vi.fn(),
}));

const mockAdminAuth = {
  generatePasswordResetLink: mockGeneratePasswordResetLink,
  getUserByEmail: mockGetUserByEmail,
  updateUser: mockUpdateUser,
  revokeRefreshTokens: mockRevokeRefreshTokens,
};

function makeDocRef(colPath: string, docId: string) {
  const fullKey = `${colPath}/${docId}`;
  return {
    _key: fullKey,
    async get() {
      const data = state.docs[fullKey];
      return {
        exists: Boolean(data),
        id: docId,
        data: () => (data ? { ...data } : undefined),
      };
    },
  };
}

const mockAdminDb = {
  collection: vi.fn((colPath: string) => {
    const buildQuery = (filters: Array<{ field: string; op: string; value: unknown }>) => ({
      where: vi.fn((field: string, op: string, value: unknown) =>
        buildQuery([...filters, { field, op, value }])
      ),
      limit: vi.fn((maxCount: number) => ({
        async get() {
          const prefix = `${colPath}/`;
          const matchedDocs = Object.entries(state.docs)
            .filter(([key, data]) => {
              if (!key.startsWith(prefix)) return false;
              return filters.every((f) => {
                if (f.op === '==') return data[f.field] === f.value;
                return false;
              });
            })
            .slice(0, maxCount)
            .map(([key, data]) => {
              const id = key.slice(prefix.length);
              return {
                id,
                exists: true,
                data: () => ({ ...data }),
              };
            });
          return {
            empty: matchedDocs.length === 0,
            docs: matchedDocs,
          };
        },
      })),
    });

    return {
      doc: vi.fn((docId: string) => makeDocRef(colPath, docId)),
      where: vi.fn((field: string, op: string, value: unknown) =>
        buildQuery([{ field, op, value }])
      ),
    };
  }),
  runTransaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => {
    if (state.throwInTransaction) {
      throw new Error('SECRET_INTERNAL_FIRESTORE_DETAIL_DO_NOT_LEAK');
    }
    const tx = {
      get: async (ref: { get: () => Promise<unknown> }) => ref.get(),
      set: (ref: { _key: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        if (opts?.merge && state.docs[ref._key]) {
          state.docs[ref._key] = { ...state.docs[ref._key], ...data };
        } else {
          state.docs[ref._key] = { ...data };
        }
      },
      update: (ref: { _key: string }, data: Record<string, unknown>) => {
        state.docs[ref._key] = { ...(state.docs[ref._key] || {}), ...data };
      },
      delete: (ref: { _key: string }) => {
        delete state.docs[ref._key];
      },
    };
    return fn(tx);
  }),
};

vi.mock('@/config/firebase-admin', () => ({
  getAdminAuth: vi.fn(() => (state.adminConfigured ? mockAdminAuth : null)),
  getAdminDb: vi.fn(() => (state.adminConfigured ? mockAdminDb : null)),
}));

vi.mock('@/modules/email/email-service', () => ({
  sendEditorialEmail: mockSendEditorialEmail,
}));

vi.mock('@/lib/access-control', () => ({
  requireEditorOrAdmin: vi.fn(async () => ({
    success: true,
    actor: {
      uid: 'staff_admin_1',
      email: 'admin@eihouseindia.in',
      role: 'ADMIN',
      isBootstrapAdmin: true,
      emailVerified: true,
    },
  })),
  requireAdmin: vi.fn(async () => ({
    success: true,
    actor: {
      uid: 'staff_admin_1',
      email: 'admin@eihouseindia.in',
      role: 'ADMIN',
      isBootstrapAdmin: true,
      emailVerified: true,
    },
  })),
  requireAuth: vi.fn(async () => ({
    success: true,
    actor: {
      uid: 'user_1',
      email: 'user@eihouseindia.in',
      role: 'USER',
      isBootstrapAdmin: false,
      emailVerified: true,
    },
  })),
}));

import { POST as postSendResetLink } from '@/app/api/auth/forgot-password/send-reset-link/route';
import { POST as postSendOtp } from '@/app/api/auth/forgot-password/send-otp/route';
import { POST as postVerifyOtp } from '@/app/api/auth/forgot-password/verify-otp/route';
import { POST as postWebinarRegister } from '@/app/api/webinars/register/route';
import { POST as postMailSimulate } from '@/app/api/admin/mail/simulate/route';

describe('Final release hardening regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStore();
    state.adminConfigured = true;
    state.docs = {};
    state.throwInTransaction = false;
    state.throwInEmail = false;
    state.emailSent = true;
    state.emailReason = undefined;
    mockGetUserByEmail.mockResolvedValue({ uid: 'u1', displayName: 'Test Engineer' });
    mockSendEditorialEmail.mockImplementation(async () => {
      if (state.throwInEmail) {
        throw new Error('SECRET_SMTP_HOST_PASSWORD_LEAK');
      }
      return state.emailSent
        ? { sent: true, id: 'mock-id-1' }
        : {
            sent: false,
            reason:
              state.emailReason || 'RESEND_API_KEY missing or suppressed internal reason',
          };
    });
  });

  describe('forgot-password API hardening', () => {
    it('does not leak .env.local or env var names on 503 when Admin SDK is unconfigured', async () => {
      state.adminConfigured = false;
      const res = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.1' },
          body: JSON.stringify({ email: 'eng@eihouseindia.in' }),
        })
      );
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.missingEnv).toBe(true);
      expect(body.fallbackToClientLink).toBe(true);
      expect(JSON.stringify(body)).not.toMatch(/\.env\.local|FIREBASE_|RESEND_API_KEY/);
    });

    it('enforces payload size cap, identifier length cap, and email format on send-reset-link and send-otp', async () => {
      const hugePayload = JSON.stringify({ email: 'a'.repeat(5000) + '@eihouseindia.in' });
      const link413 = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
          body: hugePayload,
        })
      );
      expect(link413.status).toBe(413);

      const badEmail = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.3' },
          body: JSON.stringify({ email: 'bad@@' }),
        })
      );
      expect(badEmail.status).toBe(400);

      const longId = 'a'.repeat(250) + '@b.in';
      const linkLong = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.4' },
          body: JSON.stringify({ email: longId }),
        })
      );
      expect(linkLong.status).toBe(400);

      const otp413 = await postSendOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.5' },
          body: hugePayload,
        })
      );
      expect(otp413.status).toBe(413);

      const otpLong = await postSendOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.6' },
          body: JSON.stringify({ identifier: longId }),
        })
      );
      expect(otpLong.status).toBe(400);
    });

    it('never leaks mailRes.reason or internal error.message on send-reset-link or send-otp failures', async () => {
      state.emailSent = false;
      state.emailReason = 'Suppressed: recipient bounced INTERNAL_REASON_XYZ';

      const resLink = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.7' },
          body: JSON.stringify({ email: 'alice@eihouseindia.in' }),
        })
      );
      expect(resLink.status).toBe(500);
      expect(JSON.stringify(await resLink.json())).not.toContain('INTERNAL_REASON_XYZ');

      const email = 'bob@eihouseindia.in';
      const docId = hashEmailKey(email);
      state.docs[`emailIndex/${docId}`] = { uid: 'uid_bob', email };
      state.docs['users/uid_bob'] = { uid: 'uid_bob', email, displayName: 'Bob' };

      const resOtp = await postSendOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.8' },
          body: JSON.stringify({ identifier: email }),
        })
      );
      expect(resOtp.status).toBe(500);
      expect(JSON.stringify(await resOtp.json())).not.toContain('INTERNAL_REASON_XYZ');

      state.throwInEmail = true;
      const resThrow = await postSendResetLink(
        new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.9' },
          body: JSON.stringify({ email: 'carol@eihouseindia.in' }),
        })
      );
      expect(resThrow.status).toBe(500);
      expect(JSON.stringify(await resThrow.json())).not.toContain('SECRET_SMTP_HOST_PASSWORD_LEAK');
    });

    it('applies per-account cooldown on send-reset-link across rotating IPs without enumerating accounts', async () => {
      for (let i = 1; i <= 4; i++) {
        const res = await postSendResetLink(
          new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `203.0.113.${i}` },
            body: JSON.stringify({ email: 'victim@eihouseindia.in' }),
          })
        );
        expect(res.status).toBe(200);
      }
      // 4th request suppressed silently by per-account cooldown
      expect(mockSendEditorialEmail).toHaveBeenCalledTimes(3);
    });

    it('unifies verify-otp errors across missing/expired/wrong-code/locked states and caps password length', async () => {
      const longPwd = await postVerifyOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.20' },
          body: JSON.stringify({
            identifier: 'u@eihouseindia.in',
            otp: '123456',
            newPassword: 'P'.repeat(201),
          }),
        })
      );
      expect(longPwd.status).toBe(400);

      // Missing user
      const rMissing = await postVerifyOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.21' },
          body: JSON.stringify({
            identifier: 'nobody@eihouseindia.in',
            otp: '123456',
            newPassword: 'ValidPassword#1',
          }),
        })
      );
      const bodyMissing = await rMissing.json();

      // Active OTP wrong guess -> identical generic error (no attempts remaining oracle)
      const email = 'target@eihouseindia.in';
      const docId = hashEmailKey(email);
      state.docs[`emailIndex/${docId}`] = { uid: 'uid_t', email };
      state.docs['users/uid_t'] = { uid: 'uid_t', email, displayName: 'Target' };
      state.docs[`passwordResetOtps/${docId}`] = {
        email,
        otpHash: hashOtp('654321', email),
        expiresAt: Date.now() + 60_000,
        attempts: 0,
        createdAt: Date.now(),
      };

      const rWrong = await postVerifyOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.22' },
          body: JSON.stringify({
            identifier: email,
            otp: '000000',
            newPassword: 'ValidPassword#1',
          }),
        })
      );
      expect(rWrong.status).toBe(400);
      expect(await rWrong.json()).toEqual(bodyMissing);

      // Locked out after MAX_ATTEMPTS -> still returns identical generic 400 and deletes OTP doc
      state.docs[`passwordResetOtps/${docId}`].attempts = 5;
      const rLocked = await postVerifyOtp(
        new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.23' },
          body: JSON.stringify({
            identifier: email,
            otp: '654321',
            newPassword: 'ValidPassword#1',
          }),
        })
      );
      expect(rLocked.status).toBe(400);
      expect(await rLocked.json()).toEqual(bodyMissing);
      expect(state.docs[`passwordResetOtps/${docId}`]).toBeUndefined();
    });
  });

  describe('webinars/register hardening', () => {
    it('rejects duplicate email with 409 without overwriting existing registration', async () => {
      const event = DEFAULT_SYMPOSIUM_EVENTS[0];
      const email = 'attendee@eihouseindia.in';

      const firstRes = await postWebinarRegister(
        new Request('https://eihouseindia.in/api/webinars/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.30' },
          body: JSON.stringify({
            webinarId: event.id,
            name: 'Original Attendee',
            email,
            organization: 'IIT Bombay',
            role: 'Student',
          }),
        })
      );
      expect(firstRes.status).toBe(200);
      const firstBody = await firstRes.json();
      const regKey = `webinarRegistrations/${firstBody.registration.id}`;

      const dupRes = await postWebinarRegister(
        new Request('https://eihouseindia.in/api/webinars/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.31' },
          body: JSON.stringify({
            webinarId: event.id,
            name: 'Attacker Overwrite',
            email,
            organization: 'Malicious Corp',
          }),
        })
      );
      expect(dupRes.status).toBe(409);
      expect((await dupRes.json()).error).toContain('already registered');
      expect(state.docs[regKey]?.name).toBe('Original Attendee');
      expect(state.docs[regKey]?.organization).toBe('IIT Bombay');
    });

    it('rejects registration with 409 when webinar capacity is reached', async () => {
      const event = DEFAULT_SYMPOSIUM_EVENTS[0];
      state.docs[`webinars/${event.id}`] = {
        ...event,
        seatsTotal: 50,
        seatsRegistered: 50,
      };

      const fullRes = await postWebinarRegister(
        new Request('https://eihouseindia.in/api/webinars/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.32' },
          body: JSON.stringify({
            webinarId: event.id,
            name: 'Late Attendee',
            email: 'late@eihouseindia.in',
            organization: 'NIT Trichy',
          }),
        })
      );
      expect(fullRes.status).toBe(409);
      expect((await fullRes.json()).error).toContain('full');
      expect(state.docs[`webinars/${event.id}`].seatsRegistered).toBe(50);
    });

    it('rejects oversized body (>16KB) with 413 and hides internal error.message on 500', async () => {
      const event = DEFAULT_SYMPOSIUM_EVENTS[0];
      const huge = JSON.stringify({
        webinarId: event.id,
        name: 'Test',
        email: 'a@b.in',
        organization: 'Org',
        notes: 'X'.repeat(20_000),
      });

      const res413 = await postWebinarRegister(
        new Request('https://eihouseindia.in/api/webinars/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.33' },
          body: huge,
        })
      );
      expect(res413.status).toBe(413);

      state.throwInTransaction = true;
      const res500 = await postWebinarRegister(
        new Request('https://eihouseindia.in/api/webinars/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.34' },
          body: JSON.stringify({
            webinarId: event.id,
            name: 'Test User',
            email: 'errtest@eihouseindia.in',
            organization: 'Org',
          }),
        })
      );
      expect(res500.status).toBe(500);
      expect(JSON.stringify(await res500.json())).not.toContain('SECRET_INTERNAL_FIRESTORE_DETAIL_DO_NOT_LEAK');
    });
  });

  describe('admin catalog shard byte cap', () => {
    it('ensures generated admin catalog manifest and all shard files are under 10 MiB', () => {
      const catalogDir = path.resolve(process.cwd(), 'public', 'data', 'catalog');
      const manifestPath = path.join(catalogDir, 'admin-catalog-manifest.json');
      if (!fs.existsSync(manifestPath)) return;

      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
        shardCount: number;
        maxShardBytes: number;
        shards: { file: string; count: number; bytes: number }[];
      };

      expect(manifest.shardCount).toBe(manifest.shards.length);
      expect(manifest.shards.length).toBeGreaterThanOrEqual(4);
      const tenMiB = 10 * 1024 * 1024;
      const eightPointFiveMiB = 8.5 * 1024 * 1024;
      for (const shard of manifest.shards) {
        const shardPath = path.join(catalogDir, shard.file);
        expect(fs.existsSync(shardPath)).toBe(true);
        const actualBytes = fs.statSync(shardPath).size;
        expect(actualBytes).toBeLessThanOrEqual(tenMiB);
        expect(actualBytes).toBeLessThanOrEqual(eightPointFiveMiB);
        expect(shard.bytes).toBeLessThanOrEqual(eightPointFiveMiB);
      }
    });
  });

  describe('safeParseProjectJson, URL sanitizer & admin mail hardening', () => {
    it('strips __proto__/constructor/prototype keys, rejects oversized counts, and accepts NE555/OLED projects', () => {
      const poisoned =
        '{"id":"p1","title":"Test","__proto__":{"polluted":true},"constructor":{"bad":1},"components":[{"id":"c1","type":"RESISTOR","prototype":{"x":1}}],"wires":[]}';
      const parsed = safeParseProjectJson(poisoned) as unknown as Record<string, unknown>;
      expect(parsed).not.toBeNull();
      expect(Object.prototype.hasOwnProperty.call(parsed, '__proto__')).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(parsed, 'constructor')).toBe(false);
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      const firstComp = (parsed.components as Record<string, unknown>[])[0];
      expect(Object.prototype.hasOwnProperty.call(firstComp, 'prototype')).toBe(false);

      const tooManyComps = JSON.stringify({
        components: Array.from({ length: 501 }, (_, i) => ({ id: `c${i}` })),
        wires: [],
      });
      expect(safeParseProjectJson(tooManyComps)).toBeNull();

      const tooManyWires = JSON.stringify({
        components: [],
        wires: Array.from({ length: 2001 }, (_, i) => ({ id: `w${i}` })),
      });
      expect(safeParseProjectJson(tooManyWires)).toBeNull();

      const validNe555 = safeParseProjectJson(JSON.stringify(TEMPLATE_555_ASTABLE));
      expect(validNe555?.id).toBe('tmpl_555_astable');
      expect(validNe555?.components).toHaveLength(9);

      const validOled = safeParseProjectJson(
        JSON.stringify({
          id: 'proj_oled',
          title: 'Uno OLED',
          components: [{ id: 'oled1', type: 'DISPLAY_OLED_SSD1306' }],
          wires: [],
        })
      );
      expect(validOled?.components[0]?.type).toBe('DISPLAY_OLED_SSD1306');
    });

    it('rejects javascript:/data: URLs in sanitizeExternalHttpUrl and allows http/https', () => {
      expect(sanitizeExternalHttpUrl('javascript:alert(1)')).toBeNull();
      expect(sanitizeExternalHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
      expect(sanitizeExternalHttpUrl('https://eihouseindia.in/lab')).toBe('https://eihouseindia.in/lab');
      expect(sanitizeExternalHttpUrl('http://example.com')).toBe('http://example.com/');
    });

    it('sanitizes inbound HTML via sanitizeEmailHtml and enforces Zod bounds on admin/mail/simulate', async () => {
      const cleaned = sanitizeEmailHtml(
        '<p>Hello</p><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">x</a>'
      );
      expect(cleaned).not.toContain('<script');
      expect(cleaned).not.toContain('onerror');
      expect(cleaned).not.toContain('javascript:');

      const badSimRes = await postMailSimulate(
        new Request('http://localhost:3000/api/admin/mail/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'M'.repeat(20_500) }),
        })
      );
      expect(badSimRes.status).toBe(400);
    });
  });
});
