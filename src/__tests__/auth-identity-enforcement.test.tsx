import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Firebase Client SDK mocks for real AuthProvider ghost-session & claim tests
// ---------------------------------------------------------------------------
let mockAuthStateCallback: ((user: unknown) => void) | null = null;
let mockOnSnapshotCallback: ((snap: unknown) => void) | null = null;
const mockClientSignOut = vi.fn().mockResolvedValue(undefined);

vi.mock('@/config/firebase', () => ({
  auth: { currentUser: null },
  db: {},
}));

const mockSignInWithPopup = vi.fn();

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: unknown) => void) => {
    mockAuthStateCallback = cb;
    return vi.fn();
  }),
  signOut: (...args: unknown[]) => mockClientSignOut(...args),
  signInWithCustomToken: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
  signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn().mockResolvedValue(null),
  GoogleAuthProvider: vi.fn(() => ({ setCustomParameters: vi.fn() })),
  browserPopupRedirectResolver: {},
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db: unknown, col: string, id: string) => ({ path: `${col}/${id}`, id })),
  onSnapshot: vi.fn((_ref: unknown, onNext: (snap: unknown) => void) => {
    mockOnSnapshotCallback = onNext;
    return vi.fn();
  }),
  getDoc: vi.fn(),
  setDoc: vi.fn().mockResolvedValue(undefined),
  serverTimestamp: vi.fn(() => 'SERVER_TS'),
}));

// ---------------------------------------------------------------------------
// Firebase Admin SDK mocks for API route tests
// ---------------------------------------------------------------------------
const mockVerifyIdToken = vi.fn();
const mockGetUserByEmail = vi.fn();
const mockCreateUser = vi.fn();
const mockDeleteUser = vi.fn().mockResolvedValue(undefined);
const mockGetUser = vi.fn();
const mockCreateCustomToken = vi.fn().mockResolvedValue('mock-custom-token');
const mockUpdateUser = vi.fn().mockResolvedValue(undefined);
const mockRevokeRefreshTokens = vi.fn().mockResolvedValue(undefined);
const mockGeneratePasswordResetLink = vi.fn().mockResolvedValue('https://eihouseindia.in/__/auth/action?oobCode=mock');

const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
  getUserByEmail: mockGetUserByEmail,
  createUser: mockCreateUser,
  deleteUser: mockDeleteUser,
  getUser: mockGetUser,
  createCustomToken: mockCreateCustomToken,
  updateUser: mockUpdateUser,
  revokeRefreshTokens: mockRevokeRefreshTokens,
  generatePasswordResetLink: mockGeneratePasswordResetLink,
};

type DocDataMap = Record<string, Record<string, unknown> | undefined>;
let mockStore: DocDataMap = {};
const mockTxSet = vi.fn();
const mockTxGetCalls: unknown[] = [];

function makeDocRef(collectionName: string, docId: string) {
  const key = `${collectionName}/${docId}`;
  return {
    id: docId,
    path: key,
    get: vi.fn(async () => {
      const data = mockStore[key];
      return {
        exists: Boolean(data),
        id: docId,
        data: () => data,
      };
    }),
    set: vi.fn(async (payload: Record<string, unknown>, options?: { merge?: boolean }) => {
      mockStore[key] = options?.merge ? { ...(mockStore[key] || {}), ...payload } : payload;
    }),
    update: vi.fn(async (payload: Record<string, unknown>) => {
      mockStore[key] = { ...(mockStore[key] || {}), ...payload };
    }),
    delete: vi.fn(async () => {
      delete mockStore[key];
    }),
  };
}

const mockAdminDb = {
  collection: vi.fn((collectionName: string) => ({
    doc: vi.fn((docId: string) => makeDocRef(collectionName, docId)),
    where: vi.fn((field: string, _op: string, value: unknown) => ({
      limit: vi.fn(() => ({
        __queryType: `${collectionName}:${field}`,
        get: vi.fn(async () => {
          const matches = Object.entries(mockStore)
            .filter(([k, val]) => k.startsWith(`${collectionName}/`) && val && val[field] === value)
            .map(([k, val]) => ({
              id: k.split('/')[1],
              data: () => val!,
            }));
          return {
            empty: matches.length === 0,
            docs: matches,
          };
        }),
      })),
    })),
  })),
  runTransaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
    const tx = {
      get: vi.fn(async (ref: { get: () => Promise<unknown> }) => {
        mockTxGetCalls.push(ref);
        return ref.get();
      }),
      set: vi.fn((ref: { path: string }, data: Record<string, unknown>, options?: { merge?: boolean }) => {
        mockTxSet(ref.path, data);
        mockStore[ref.path] = options?.merge ? { ...(mockStore[ref.path] || {}), ...data } : data;
      }),
      update: vi.fn((ref: { path: string }, data: Record<string, unknown>) => {
        mockStore[ref.path] = { ...(mockStore[ref.path] || {}), ...data };
      }),
      delete: vi.fn((ref: { path: string }) => {
        delete mockStore[ref.path];
      }),
    };
    return await callback(tx);
  }),
};

vi.mock('@/config/firebase-admin', () => ({
  getAdminAuth: vi.fn(() => mockAdminAuth),
  getAdminDb: vi.fn(() => mockAdminDb),
  isFirebaseAdminConfigured: vi.fn(() => true),
}));

// ---------------------------------------------------------------------------
// Next.js + Auth context mocks for UI component tests
// ---------------------------------------------------------------------------
const mockRouterPush = vi.fn();
const mockRouterReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
  }),
  useSearchParams: () =>
    new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''),
  usePathname: () =>
    typeof window !== 'undefined' ? window.location.pathname : '/auth/login',
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({ alt = '', src = '', ...rest }: { alt?: string; src?: string; [key: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={typeof src === 'string' ? src : ''} {...rest} />
  ),
}));

vi.mock('@/components/layout/SiteHeader', () => ({
  SiteHeader: () => <header data-testid="site-header" />,
}));

vi.mock('next/dynamic', () => ({
  default: () => () => null,
}));

vi.mock('@/components/layout/SiteFooter', () => ({
  SiteFooter: () => <footer data-testid="site-footer" />,
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

const mockAuthFns = {
  firebaseUser: null as unknown,
  redirectError: null as string | null,
  redirectErrorCode: null as string | null,
  redirectErrorEmail: null as string | null,
  clearRedirectError: vi.fn(),
  pendingGoogleRegistration: null as { email: string; displayName: string; isLegacy?: boolean } | null,
  completeGoogleRegistration: vi.fn(),
  cancelGoogleRegistration: vi.fn(),
  loginWithEmail: vi.fn(),
  registerWithEmail: vi.fn(),
  loginWithGoogle: vi.fn(),
};

vi.mock('@/modules/auth/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/modules/auth/auth-context')>(
    '@/modules/auth/auth-context'
  );
  return {
    ...actual,
    useAuth: () => mockAuthFns,
    useOptionalAuth: () => mockAuthFns,
  };
});

vi.mock('@/modules/email/email-service', () => ({
  sendEditorialEmail: vi.fn().mockResolvedValue({ sent: true, id: 'mock-mail-1' }),
}));

import * as authContextModule from '@/modules/auth/auth-context';
import { POST as postRegisterProfile } from '@/app/api/auth/register-profile/route';
import { POST as postCheckGoogle } from '@/app/api/auth/check-google-account/route';
import { POST as postLoginIdentifier } from '@/app/api/auth/login-identifier/route';
import { POST as postResolveLegacy } from '@/app/api/auth/resolve-identifier/route';
import { POST as postCheckPhoneLegacy } from '@/app/api/auth/check-phone/route';
import { POST as postForgotSendOtp } from '@/app/api/auth/forgot-password/send-otp/route';
import { POST as postForgotVerifyOtp } from '@/app/api/auth/forgot-password/verify-otp/route';
import { POST as postForgotSendResetLink } from '@/app/api/auth/forgot-password/send-reset-link/route';
import { hashEmailKey, hashOtp, hashPhoneKey } from '@/lib/auth-server';
import { normalizePhoneNumber } from '@/lib/phone';
import { resetRateLimitStore } from '@/lib/rate-limit';
import { clearStoredRedirectTarget } from '@/lib/redirect';
import LoginPage from '@/app/auth/login/page';
import RegisterPage from '@/app/auth/register/page';
import { LabAuthModal } from '@/components/engineering-lab/Shared/LabAuthModal';

describe('Zero-Leakage Unified Identity & Strict Registration Enforcement', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('FIREBASE_WEB_API_KEY', 'test-firebase-web-api-key');
    resetRateLimitStore();
    clearStoredRedirectTarget();
    mockStore = {};
    mockTxGetCalls.length = 0;
    mockAuthStateCallback = null;
    mockOnSnapshotCallback = null;
    mockAuthFns.firebaseUser = null;
    mockAuthFns.redirectError = null;
    mockAuthFns.redirectErrorCode = null;
    mockAuthFns.redirectErrorEmail = null;
    mockAuthFns.pendingGoogleRegistration = null;
    mockGetUserByEmail.mockRejectedValue({ code: 'auth/user-not-found' });
    mockCreateUser.mockResolvedValue({ uid: 'new_uid_1' });
    mockGetUser.mockResolvedValue({ uid: 'new_uid_1', disabled: false });
    mockCreateCustomToken.mockResolvedValue('mock-custom-token');
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    clearStoredRedirectTarget();
    globalThis.fetch = originalFetch;
    window.history.replaceState({}, '', '/');
  });

  it('requires verified Bearer token & valid phone on POST /api/auth/register-profile and atomically writes indexes + profile', async () => {
    const unauthRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '9876543210' }),
      })
    );
    expect(unauthRes.status).toBe(401);

    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'new_uid_1',
      email: 'Student@EIHouse.in',
      name: 'Ada Engineer',
    });

    const missingPhoneRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-new-token',
        },
        body: JSON.stringify({ phone: '123' }),
      })
    );
    expect(missingPhoneRes.status).toBe(400);

    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'new_uid_1',
      email: 'Student@EIHouse.in',
      name: 'Ada Engineer',
    });

    const okRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-new-token',
        },
        body: JSON.stringify({ phone: '9876543210' }),
      })
    );

    expect(okRes.status).toBe(201);
    const json = await okRes.json();
    expect(json).toMatchObject({ ok: true, uid: 'new_uid_1', alreadyRegistered: false });

    const phoneKey = hashPhoneKey('9876543210');
    const emailKey = hashEmailKey('student@eihouse.in');
    expect(phoneKey).not.toContain('9876543210');
    expect(emailKey).not.toContain('student@eihouse.in');
    expect(mockStore[`phoneIndex/${phoneKey}`]).toMatchObject({
      uid: 'new_uid_1',
      phone: '+919876543210',
      phoneNormalized: '9876543210',
    });
    expect(mockStore[`emailIndex/${emailKey}`]).toMatchObject({
      uid: 'new_uid_1',
      email: 'student@eihouse.in',
    });
    expect(mockStore['users/new_uid_1']).toMatchObject({
      uid: 'new_uid_1',
      email: 'student@eihouse.in',
      phoneNormalized: '9876543210',
      role: 'USER',
      status: 'ACTIVE',
    });
    expect(mockStore['publicProfiles/new_uid_1']).toMatchObject({
      uid: 'new_uid_1',
      role: 'USER',
      status: 'ACTIVE',
    });

    // Legacy phoneNormalized and email queries were executed atomically inside tx.get
    const queryTypes = mockTxGetCalls
      .map((item) => (item as { __queryType?: string })?.__queryType)
      .filter(Boolean);
    expect(queryTypes).toContain('users:phoneNormalized');
    expect(queryTypes).toContain('users:email');

    // Legacy user document (no phoneIndex doc yet) detected inside transaction -> 409 + orphan deleteUser
    mockStore['users/legacy_phone_owner'] = {
      uid: 'legacy_phone_owner',
      email: 'legacy@eihouse.in',
      phoneNormalized: '9876512345',
    };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'concurrent_orphan_uid',
      email: 'concurrent@eihouse.in',
    });
    const legacyConflictRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer concurrent-token',
        },
        body: JSON.stringify({ phone: '9876512345' }),
      })
    );
    expect(legacyConflictRes.status).toBe(409);
    expect((await legacyConflictRes.json()).code).toBe('PHONE_ALREADY_EXISTS');
    expect(mockDeleteUser).toHaveBeenCalledWith('concurrent_orphan_uid');
  });

  it('rejects duplicate mobile (409 PHONE_ALREADY_EXISTS) and duplicate email (409 EMAIL_ALREADY_EXISTS) and deletes unprovisioned Auth user', async () => {
    const phoneKey = hashPhoneKey('9876543210');
    mockStore[`phoneIndex/${phoneKey}`] = {
      uid: 'existing_uid',
      email: 'existing@eihouse.in',
      phoneNormalized: '9876543210',
    };

    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'orphan_uid_phone',
      email: 'other@eihouse.in',
    });

    const phoneConflictRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer orphan-token-1',
        },
        body: JSON.stringify({ phone: '+91 98765-43210' }),
      })
    );
    expect(phoneConflictRes.status).toBe(409);
    const phoneJson = await phoneConflictRes.json();
    expect(phoneJson.code).toBe('PHONE_ALREADY_EXISTS');
    expect(mockDeleteUser).toHaveBeenCalledWith('orphan_uid_phone');

    // Duplicate email conflict
    delete mockStore[`phoneIndex/${phoneKey}`];
    const emailKey = hashEmailKey('taken@eihouse.in');
    mockStore[`emailIndex/${emailKey}`] = {
      uid: 'existing_email_uid',
      email: 'taken@eihouse.in',
    };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'orphan_uid_email',
      email: 'taken@eihouse.in',
    });

    const emailConflictRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer orphan-token-2',
        },
        body: JSON.stringify({ phone: '9876500001' }),
      })
    );
    expect(emailConflictRes.status).toBe(409);
    const emailJson = await emailConflictRes.json();
    expect(emailJson.code).toBe('EMAIL_ALREADY_EXISTS');
    expect(mockDeleteUser).toHaveBeenCalledWith('orphan_uid_email');
  });

  it('rejects unregistered Google login (404 ACCOUNT_NOT_REGISTERED + deleteUser) while allowing register-intent phone completion', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'unregistered_google_uid',
      email: 'stranger@gmail.com',
      email_verified: true,
    });

    const loginRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer google-id-token',
        },
        body: JSON.stringify({ intent: 'login' }),
      })
    );

    expect(loginRes.status).toBe(404);
    const loginJson = await loginRes.json();
    expect(loginJson.registered).toBe(false);
    expect(loginJson.code).toBe('ACCOUNT_NOT_REGISTERED');
    expect(mockDeleteUser).toHaveBeenCalledWith('unregistered_google_uid');

    mockDeleteUser.mockClear();
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'new_google_signup_uid',
      email: 'signup@gmail.com',
      email_verified: true,
    });

    const regRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer google-signup-token',
        },
        body: JSON.stringify({ intent: 'register' }),
      })
    );

    expect(regRes.status).toBe(200);
    const regJson = await regRes.json();
    expect(regJson).toMatchObject({
      ok: true,
      registered: false,
      needsProfileCompletion: true,
    });
    expect(mockDeleteUser).not.toHaveBeenCalled();

    // Active and suspended checks
    mockStore['users/google_active_uid'] = {
      uid: 'google_active_uid',
      email: 'active@gmail.com',
      phone: '+919876543210',
      phoneNormalized: '9876543210',
      status: 'ACTIVE',
      role: 'USER',
    };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'google_active_uid',
      email: 'active@gmail.com',
      email_verified: true,
    });
    const activeRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-google-token' },
      })
    );
    expect(activeRes.status).toBe(200);
    expect((await activeRes.json()).registered).toBe(true);

    mockStore['users/google_suspended_uid'] = {
      uid: 'google_suspended_uid',
      email: 'suspended@gmail.com',
      status: 'SUSPENDED',
      role: 'USER',
    };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'google_suspended_uid',
      email: 'suspended@gmail.com',
      email_verified: true,
    });
    const suspRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: { Authorization: 'Bearer susp-google-token' },
      })
    );
    expect(suspRes.status).toBe(403);
    expect((await suspRes.json()).code).toBe('ACCOUNT_SUSPENDED');

    // Rejects unverified Google email claim (email_verified: false)
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'unverified_google_uid',
      email: 'unverified@gmail.com',
      email_verified: false,
    });
    const unverifiedRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer unverified-google-token',
        },
        body: JSON.stringify({ intent: 'login' }),
      })
    );
    expect(unverifiedRes.status).toBe(403);
    expect((await unverifiedRes.json()).code).toBe('EMAIL_NOT_VERIFIED');
    expect(mockDeleteUser).toHaveBeenCalledWith('unverified_google_uid');

    // Rejects register & login Google sign-in with 409 EMAIL_REGISTERED_WITH_PASSWORD when email belongs to a password-registered UID
    const takenKey = hashEmailKey('taken@gmail.com');
    mockStore[`emailIndex/${takenKey}`] = { uid: 'real_owner_uid', email: 'taken@gmail.com' };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'duplicate_google_uid',
      email: 'taken@gmail.com',
      email_verified: true,
    });
    const dupGoogleRegRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer dup-google-token',
        },
        body: JSON.stringify({ intent: 'register' }),
      })
    );
    expect(dupGoogleRegRes.status).toBe(409);
    expect((await dupGoogleRegRes.json()).code).toBe('EMAIL_REGISTERED_WITH_PASSWORD');
    expect(mockDeleteUser).toHaveBeenCalledWith('duplicate_google_uid');

    mockDeleteUser.mockClear();
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'duplicate_google_login_uid',
      email: 'taken@gmail.com',
      email_verified: true,
    });
    const dupGoogleLoginRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer dup-google-login-token',
        },
        body: JSON.stringify({ intent: 'login' }),
      })
    );
    expect(dupGoogleLoginRes.status).toBe(409);
    expect((await dupGoogleLoginRes.json()).code).toBe('EMAIL_REGISTERED_WITH_PASSWORD');
    expect(mockDeleteUser).toHaveBeenCalledWith('duplicate_google_login_uid');

    // Also rejects unverified Google token directly on register-profile (intent: 'google')
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'unverified_google_reg',
      email: 'unverified2@gmail.com',
      email_verified: false,
    });
    const unverifiedRegRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer unverified-reg-token',
        },
        body: JSON.stringify({ phone: '9876543210', intent: 'google' }),
      })
    );
    expect(unverifiedRegRes.status).toBe(403);
    expect((await unverifiedRegRes.json()).code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('verifies mobile or email login server-side returning customToken with zero PII leakage and retires legacy enumeration routes', async () => {
    expect((await postResolveLegacy()).status).toBe(410);
    expect((await postCheckPhoneLegacy()).status).toBe(410);

    // Unregistered phone, unregistered email, and suspended account all return uniform 401
    const unknownPhoneRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9999988888', password: 'wrong-password' }),
      })
    );
    expect(unknownPhoneRes.status).toBe(401);
    const unknownPhoneJson = await unknownPhoneRes.json();
    expect(unknownPhoneJson.email).toBeUndefined();
    expect(unknownPhoneJson.code).toBe('INVALID_CREDENTIALS');

    const unknownEmailRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'nobody@eihouse.in', password: 'wrong-password' }),
      })
    );
    expect(unknownEmailRes.status).toBe(401);
    expect((await unknownEmailRes.json()).message).toBe(unknownPhoneJson.message);

    // Registered mobile number resolves server-side, verifies password, returns only customToken
    const phoneKey = hashPhoneKey('9876543210');
    mockStore[`phoneIndex/${phoneKey}`] = {
      uid: 'uid_phone_1',
      email: 'secret-owner@eihouse.in',
      phoneNormalized: '9876543210',
    };
    mockStore['users/uid_phone_1'] = {
      uid: 'uid_phone_1',
      email: 'secret-owner@eihouse.in',
      phoneNormalized: '9876543210',
      status: 'ACTIVE',
      role: 'USER',
    };
    mockGetUser.mockResolvedValueOnce({ uid: 'uid_phone_1', disabled: false, emailVerified: true });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ localId: 'uid_phone_1' }),
    });

    const okRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '+91 9876543210', password: 'correct-password' }),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson).toEqual({ ok: true, customToken: 'mock-custom-token' });
    expect(okJson.email).toBeUndefined();
    expect(mockCreateCustomToken).toHaveBeenCalledWith('uid_phone_1', { email_verified: true });

    // Suspended user returns uniform 401 without revealing suspension status
    mockStore['users/uid_phone_1'] = {
      uid: 'uid_phone_1',
      email: 'secret-owner@eihouse.in',
      phoneNormalized: '9876543210',
      status: 'SUSPENDED',
      role: 'USER',
    };
    const suspLoginRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9876543210', password: 'correct-password' }),
      })
    );
    expect(suspLoginRes.status).toBe(401);
    expect((await suspLoginRes.json()).message).toBe(unknownPhoneJson.message);
  });

  it('redirects unregistered Google users on LoginPage preserving redirect+email and enforces mandatory phone on RegisterPage & LabAuthModal', async () => {
    window.history.replaceState({}, '', '/auth/login?redirect=%2Fstore');
    mockAuthFns.loginWithGoogle.mockRejectedValueOnce({
      code: 'auth/account-not-registered',
      email: 'newgoogle@gmail.com',
      message:
        'No account found for this Google email. Please create an account with your mobile number and email first.',
    });

    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));

    const createLink = await screen.findByRole('link', { name: /Create your account first/i });
    expect(createLink).toHaveAttribute(
      'href',
      '/auth/register?redirect=%2Fstore&email=newgoogle%40gmail.com'
    );
    cleanup();

    // RegisterPage explicitly passes intent: 'register' and shows phone completion UI when pendingGoogleRegistration is active
    window.history.replaceState({}, '', '/auth/register?redirect=%2Fstore');
    mockAuthFns.loginWithGoogle.mockResolvedValueOnce('needs_phone');
    const { rerender } = render(<RegisterPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
    await waitFor(() => {
      expect(mockAuthFns.loginWithGoogle).toHaveBeenLastCalledWith({
        mode: 'popup',
        intent: 'register',
      });
    });

    mockAuthFns.pendingGoogleRegistration = {
      email: 'newgoogle@gmail.com',
      displayName: 'New Google User',
    };
    rerender(<RegisterPage />);
    expect(
      screen.getByText(/Complete your registration for newgoogle@gmail.com/i)
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Mobile Number'), {
      target: { value: '9876543210' },
    });
    fireEvent.submit(
      screen.getByRole('button', { name: 'Complete Account Creation' }).closest('form')!
    );
    await waitFor(() => {
      expect(mockAuthFns.completeGoogleRegistration).toHaveBeenCalledWith('+919876543210');
    });
    cleanup();

    // LabAuthModal Sign In rejects unregistered Google and switches to Create Free Account prefilling email
    mockAuthFns.pendingGoogleRegistration = null;
    window.history.replaceState({}, '', '/engineering-lab');
    mockAuthFns.loginWithGoogle.mockRejectedValueOnce({
      code: 'auth/account-not-registered',
      email: 'labguest@gmail.com',
      message: 'Please create an account first.',
    });
    render(<LabAuthModal open onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
    expect(mockAuthFns.loginWithGoogle).toHaveBeenLastCalledWith({
      mode: 'popup',
      intent: 'login',
    });

    const switchBtn = await screen.findByRole('button', { name: /Create Free Account first/i });
    fireEvent.click(switchBtn);
    expect(screen.getByRole('tab', { name: 'Create Free Account' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByLabelText('Email Address')).toHaveValue('labguest@gmail.com');
    cleanup();

    // Redirect return with unregistered Google account shows Register CTA cleanly without looping redirect button
    window.history.replaceState({}, '', '/auth/login?redirect=%2Flearn');
    mockAuthFns.redirectError =
      'No account found for this Google email. Please create an account with your mobile number and email first.';
    mockAuthFns.redirectErrorCode = 'auth/account-not-registered';
    mockAuthFns.redirectErrorEmail = 'redirectguest@gmail.com';
    render(<LoginPage />);

    const redirectCreateLink = await screen.findByRole('link', {
      name: /Create your account first/i,
    });
    expect(redirectCreateLink).toHaveAttribute(
      'href',
      '/auth/register?redirect=%2Flearn&email=redirectguest%40gmail.com'
    );
    expect(
      screen.queryByRole('button', { name: /Try Google Sign-In via full-page redirect instead/i })
    ).not.toBeInTheDocument();
    cleanup();

    // LabAuthModal handles auth/email-registered-with-password by switching to login and prefilling identifier
    mockAuthFns.redirectError = null;
    mockAuthFns.redirectErrorCode = null;
    mockAuthFns.redirectErrorEmail = null;
    window.history.replaceState({}, '', '/engineering-lab');
    mockAuthFns.loginWithGoogle.mockRejectedValueOnce({
      code: 'auth/email-registered-with-password',
      email: 'pwuser@eihouse.in',
      message:
        'An account with this email is already registered. Please sign in using your registered mobile number or email and password.',
    });
    render(<LabAuthModal open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
    await waitFor(() => {
      expect(screen.getByLabelText('Mobile Number or Email')).toHaveValue('pwuser@eihouse.in');
    });
    expect(
      screen.getByText(/Enter your registered password above to continue/i)
    ).toBeInTheDocument();
  });

  it('signs out unprovisioned ghost Auth sessions on snapshot load and honors email_verified custom token claims', async () => {
    window.history.replaceState({}, '', '/auth/login');
    const mockGhostDelete = vi.fn().mockResolvedValue(undefined);
    const mockGhostUser = {
      uid: 'ghost_uid_1',
      email: 'ghost@gmail.com',
      emailVerified: false,
      delete: mockGhostDelete,
      getIdToken: vi.fn().mockResolvedValue('ghost-jwt'),
      getIdTokenResult: vi.fn().mockResolvedValue({
        token: 'ghost-jwt',
        claims: { email_verified: true },
      }),
    };

    const { AuthProvider, AuthContext } = authContextModule;
    const Consumer = () => {
      const ctx = React.useContext(AuthContext)!;
      return (
        <div data-testid="real-auth-state">
          {ctx.firebaseUser ? `signed-in:${ctx.firebaseUser.uid}` : 'signed-out'}
        </div>
      );
    };

    // Mount real AuthProvider (note: useAuth inside Consumer above uses mock only if mocked; instead mount AuthProvider directly and inspect client side effects)
    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(mockAuthStateCallback).toBeTruthy();
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ role: 'USER', isBootstrapAdmin: false }),
    });

    mockAuthStateCallback!(mockGhostUser);

    await waitFor(() => {
      expect(mockOnSnapshotCallback).toBeTruthy();
      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/auth/role',
        expect.objectContaining({
          headers: { Authorization: 'Bearer ghost-jwt' },
        })
      );
    });

    // Server snapshot confirms users/{uid} does NOT exist -> ghost session MUST be signed out & deleted
    mockOnSnapshotCallback!({
      exists: () => false,
      metadata: { fromCache: false },
    });

    await waitFor(() => {
      expect(mockClientSignOut).toHaveBeenCalled();
      expect(mockGhostDelete).toHaveBeenCalled();
    });
  });

  it('enforces phoneIndex, emailIndex, and immutable identity locks in firestore.rules', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
    expect(rules).toContain('match /phoneIndex/{phoneKey}');
    expect(rules).toContain('match /emailIndex/{emailKey}');
    expect(rules).toContain('allow create: if false;');
    expect(rules).toContain('isActiveUser()');
    expect(rules).toContain('incoming().email == existing().email');
    expect(rules).toContain(
      "incoming().get('phoneNormalized', '') == existing().get('phoneNormalized', '')"
    );
    expect(rules).toContain(
      "affectedKeys().hasOnly(['displayName', 'username', 'avatar', 'bio', 'website', 'updatedAt'])"
    );
    expect(rules).toContain("get(/databases/$(database)/documents/users/$(request.auth.uid)).data.get('phoneNormalized', '') != ''");
    expect(rules).toContain('incoming().uploaderId == existing().uploaderId');
    expect(rules).toContain('incoming().uploaderId == request.auth.uid');
    expect(rules).toContain("incoming().viewCount == existing().get('viewCount', 0) + 1");
    expect(rules).toContain("affectedKeys().hasOnly(['content', 'updatedAt'])");
  });

  it('intercepts legacy empty-phone accounts across Google, Email, onSnapshot, binds atomically without deleting Auth on 409, and returns to exact originating URL', async () => {
    const legacyEmail = 'legacy.nophone@eihouse.in';
    const legacyEmailKey = hashEmailKey(legacyEmail);
    mockStore[`emailIndex/${legacyEmailKey}`] = { uid: 'legacy_uid_1', email: legacyEmail };
    mockStore['users/legacy_uid_1'] = {
      uid: 'legacy_uid_1',
      email: legacyEmail,
      displayName: 'Legacy Engineer',
      role: 'USER',
      status: 'ACTIVE',
      phone: '',
      phoneNormalized: '',
    };

    // 1. Google Sign-In fails closed with 403 PHONE_REQUIRED + needsPhoneBinding: true
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'legacy_uid_1',
      email: legacyEmail,
      email_verified: true,
    });
    const googleLegacyRes = await postCheckGoogle(
      new Request('http://localhost:3000/api/auth/check-google-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer legacy-google-jwt',
        },
        body: JSON.stringify({ intent: 'login' }),
      })
    );
    expect(googleLegacyRes.status).toBe(403);
    expect(await googleLegacyRes.json()).toEqual({
      ok: false,
      registered: true,
      needsPhoneBinding: true,
      code: 'PHONE_REQUIRED',
      uid: 'legacy_uid_1',
      message: 'Please link a valid 10-digit mobile number to continue.',
      error: 'Please link a valid 10-digit mobile number to continue.',
    });

    // 2. Email/Password login flags needsPhoneBinding: true
    mockGetUser.mockResolvedValueOnce({
      uid: 'legacy_uid_1',
      disabled: false,
      emailVerified: true,
    });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ localId: 'legacy_uid_1' }),
    });
    const emailLegacyRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: legacyEmail, password: 'correct-password' }),
      })
    );
    expect(emailLegacyRes.status).toBe(200);
    expect(await emailLegacyRes.json()).toEqual({
      ok: true,
      customToken: 'mock-custom-token',
      needsPhoneBinding: true,
    });

    // 3. Duplicate phone conflict returns 409 WITHOUT deleting legacy Auth user
    const takenPhoneKey = hashPhoneKey('9811122233');
    mockStore[`phoneIndex/${takenPhoneKey}`] = {
      uid: 'other_user_uid',
      email: 'other@eihouse.in',
      phoneNormalized: '9811122233',
    };
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'legacy_uid_1',
      email: legacyEmail,
      email_verified: true,
    });
    mockDeleteUser.mockClear();
    const conflictBindRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer legacy-jwt',
        },
        body: JSON.stringify({ phone: '9811122233', intent: 'email' }),
      })
    );
    expect(conflictBindRes.status).toBe(409);
    expect((await conflictBindRes.json()).code).toBe('PHONE_ALREADY_EXISTS');
    expect(mockDeleteUser).not.toHaveBeenCalled();

    // 4. Binding an unused mobile number succeeds atomically and updates users/{uid} + phoneIndex
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'legacy_uid_1',
      email: legacyEmail,
      email_verified: true,
    });
    const successBindRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer legacy-jwt',
        },
        body: JSON.stringify({ phone: '9822233344', intent: 'email' }),
      })
    );
    expect(successBindRes.status).toBe(200);
    expect((await successBindRes.json()).alreadyRegistered).toBe(false);
    expect(mockStore['users/legacy_uid_1']?.phoneNormalized).toBe('9822233344');
    expect(mockStore[`phoneIndex/${hashPhoneKey('9822233344')}`]?.uid).toBe('legacy_uid_1');

    // 5. Real AuthProvider onSnapshot keeps firebaseUser null when existing profile lacks phone
    const mockLegacyFbUser = {
      uid: 'legacy_snap_uid',
      email: 'snap@eihouse.in',
      displayName: 'Snap Legacy',
      emailVerified: true,
      delete: vi.fn().mockResolvedValue(undefined),
      getIdToken: vi.fn().mockResolvedValue('snap-jwt'),
      getIdTokenResult: vi.fn().mockResolvedValue({
        token: 'snap-jwt',
        claims: { email_verified: true },
      }),
    };
    const { AuthProvider, AuthContext } = authContextModule;
    const SnapConsumer = () => {
      const ctx = React.useContext(AuthContext)!;
      return (
        <div data-testid="snap-legacy-state">
          {ctx.firebaseUser ? `signed-in:${ctx.firebaseUser.uid}` : 'blocked'}
        </div>
      );
    };
    render(
      <AuthProvider>
        <SnapConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(mockAuthStateCallback).toBeTruthy());
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ role: 'USER', isBootstrapAdmin: false }),
    });
    mockAuthStateCallback!(mockLegacyFbUser);
    await waitFor(() => expect(mockOnSnapshotCallback).toBeTruthy());
    mockOnSnapshotCallback!({
      exists: () => true,
      metadata: { fromCache: false },
      data: () => ({
        uid: 'legacy_snap_uid',
        email: 'snap@eihouse.in',
        status: 'ACTIVE',
        phoneNormalized: '',
      }),
    });
    await waitFor(() => {
      expect(mockClientSignOut).toHaveBeenCalled();
      expect(screen.getByTestId('snap-legacy-state')).toHaveTextContent('blocked');
    });
    cleanup();

    // 6. LoginPage in-place mobile binding completes and returns user to exact ?redirect= URL
    window.history.replaceState({}, '', '/auth/login?redirect=%2Fstore%3Faction%3Dorder');
    mockAuthFns.pendingGoogleRegistration = {
      email: legacyEmail,
      displayName: 'Legacy Engineer',
      isLegacy: true,
    };
    mockAuthFns.completeGoogleRegistration.mockResolvedValueOnce(undefined);
    render(<LoginPage />);
    const phoneInput = screen.getByLabelText('Mobile Number');
    fireEvent.change(phoneInput, {
      target: { value: '9822233344' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Verify Mobile & Sign In/i }));
    await waitFor(() => {
      expect(mockAuthFns.completeGoogleRegistration).toHaveBeenCalledWith('+919822233344');
      expect(mockRouterPush).toHaveBeenCalledWith('/store?action=order');
    });
  });

  it('returns uniform non-enumerating responses across forgot-password routes and enforces transactional OTP lockout', async () => {
    const unknownSendOtp = await postForgotSendOtp(
      new Request('http://localhost:3000/api/auth/forgot-password/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9999977777' }),
      })
    );
    expect(unknownSendOtp.status).toBe(200);
    const unknownOtpJson = await unknownSendOtp.json();
    expect(unknownOtpJson.maskedEmail).toBeUndefined();

    const unknownResetLink = await postForgotSendResetLink(
      new Request('http://localhost:3000/api/auth/forgot-password/send-reset-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'missing.user@eihouse.in' }),
      })
    );
    expect(unknownResetLink.status).toBe(200);
    expect((await unknownResetLink.json()).maskedEmail).toBeUndefined();

    // Known email with pending OTP in passwordResetOtps triggers attempt increment -> lockout -> refresh token revocation on valid OTP
    const userEmail = 'otp.user@eihouse.in';
    const docId = hashEmailKey(userEmail);
    mockStore[`emailIndex/${docId}`] = { uid: 'otp_uid_1', email: userEmail };
    mockStore['users/otp_uid_1'] = { uid: 'otp_uid_1', email: userEmail, displayName: 'OTP User' };
    mockStore[`passwordResetOtps/${docId}`] = {
      email: userEmail,
      otpHash: hashOtp('123456', userEmail),
      expiresAt: Date.now() + 300_000,
      attempts: 0,
      createdAt: Date.now(),
    };

    const badOtpRes = await postForgotVerifyOtp(
      new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: userEmail,
          otp: '000000',
          newPassword: 'NewStrongPassword#123',
        }),
      })
    );
    expect(badOtpRes.status).toBe(400);
    expect(mockStore[`passwordResetOtps/${docId}`]?.attempts).toBe(1);

    // Valid OTP updates password, revokes refresh tokens, and deletes OTP doc atomically
    mockGetUserByEmail.mockResolvedValueOnce({ uid: 'otp_uid_1', email: userEmail });
    const goodOtpRes = await postForgotVerifyOtp(
      new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: userEmail,
          otp: '123456',
          newPassword: 'NewStrongPassword#123',
        }),
      })
    );
    expect(goodOtpRes.status).toBe(200);
    expect(mockUpdateUser).toHaveBeenCalledWith('otp_uid_1', {
      password: 'NewStrongPassword#123',
    });
    expect(mockRevokeRefreshTokens).toHaveBeenCalledWith('otp_uid_1');
    expect(mockStore[`passwordResetOtps/${docId}`]).toBeUndefined();
  });

  it('enforces 403 PHONE_REQUIRED on check-google-account and blocks AuthProvider Google login until a unique mobile is bound', async () => {
    const legacyUid = 'legacy_google_uid_e2e';
    const legacyEmail = 'legacy.google.e2e@gmail.com';
    mockStore[`emailIndex/${hashEmailKey(legacyEmail)}`] = {
      uid: legacyUid,
      email: legacyEmail,
    };
    mockStore[`users/${legacyUid}`] = {
      uid: legacyUid,
      email: legacyEmail,
      displayName: 'Legacy Google Engineer',
      username: 'legacy_eng',
      avatar: '',
      bio: '',
      website: '',
      role: 'USER',
      status: 'ACTIVE',
      phone: '',
      phoneNormalized: '',
    };

    const mockPopupUser = {
      uid: legacyUid,
      email: legacyEmail,
      displayName: 'Legacy Google Engineer',
      emailVerified: true,
      getIdToken: vi.fn().mockResolvedValue('legacy-e2e-jwt'),
      getIdTokenResult: vi.fn().mockResolvedValue({
        token: 'legacy-e2e-jwt',
        claims: { email_verified: true },
      }),
    };
    mockSignInWithPopup.mockResolvedValueOnce({ user: mockPopupUser });

    // Seed stale cached profile (if storage supports setItem) and ensure AuthProvider mounts on /auth/login
    window.history.replaceState({}, '', '/auth/login');
    const canTestLocalStorage = typeof window.localStorage?.setItem === 'function';
    if (canTestLocalStorage) {
      window.localStorage.setItem(
        `eihouse_profile_${legacyUid}`,
        JSON.stringify({ uid: legacyUid, email: legacyEmail, phoneNormalized: '' })
      );
    }

    const { AuthProvider, AuthContext } = authContextModule;
    let latestCtx: React.ContextType<typeof AuthContext> | null = null;
    const GoogleE2EConsumer = () => {
      const ctx = React.useContext(AuthContext)!;
      latestCtx = ctx;
      return (
        <div>
          <span data-testid="e2e-session">
            {ctx.firebaseUser ? `signed-in:${ctx.firebaseUser.uid}` : 'blocked'}
          </span>
          <span data-testid="e2e-pending">
            {ctx.pendingGoogleRegistration
              ? `${ctx.pendingGoogleRegistration.email}:${Boolean(ctx.pendingGoogleRegistration.isLegacy)}`
              : 'none'}
          </span>
        </div>
      );
    };

    render(
      <AuthProvider>
        <GoogleE2EConsumer />
      </AuthProvider>
    );

    await waitFor(() => expect(latestCtx).toBeTruthy());

    // Route fetch('/api/auth/check-google-account') & fetch('/api/auth/register-profile') to real Next.js handlers
    mockVerifyIdToken.mockResolvedValue({
      uid: legacyUid,
      email: legacyEmail,
      email_verified: true,
    });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/auth/check-google-account') {
          return postCheckGoogle(new Request(`http://localhost:3000${url}`, init));
        }
        if (url === '/api/auth/register-profile') {
          return postRegisterProfile(new Request(`http://localhost:3000${url}`, init));
        }
        if (url === '/api/auth/role') {
          return new Response(JSON.stringify({ role: 'USER', isBootstrapAdmin: false }), {
            status: 200,
          });
        }
        return new Response(JSON.stringify({ sent: true }), { status: 200 });
      }
    );

    const loginOutcome = await latestCtx!.loginWithGoogle({ mode: 'popup', intent: 'login' });
    expect(loginOutcome).toBe('needs_phone');
    await waitFor(() => {
      expect(screen.getByTestId('e2e-session')).toHaveTextContent('blocked');
      expect(screen.getByTestId('e2e-pending')).toHaveTextContent(`${legacyEmail}:true`);
    });
    if (canTestLocalStorage) {
      expect(window.localStorage.getItem(`eihouse_profile_${legacyUid}`)).toBeNull();
    }

    // Bind valid unused 10-digit mobile via POST /api/auth/register-profile
    await latestCtx!.completeGoogleRegistration!('9833344455');
    expect(mockStore[`users/${legacyUid}`]?.phoneNormalized).toBe('9833344455');

    // Emit server snapshot containing the newly bound phone -> session activates
    await waitFor(() => expect(mockOnSnapshotCallback).toBeTruthy());
    mockOnSnapshotCallback!({
      exists: () => true,
      metadata: { fromCache: false },
      data: () => mockStore[`users/${legacyUid}`],
    });
    await waitFor(() => {
      expect(screen.getByTestId('e2e-session')).toHaveTextContent(`signed-in:${legacyUid}`);
      expect(screen.getByTestId('e2e-pending')).toHaveTextContent('none');
    });
    cleanup();
  });

  it('closes/cancels pending mobile-binding modal cleanly via X or Read-Only Mode without leaving any active signed-in session', async () => {
    const legacyUid = 'legacy_dismiss_uid';
    const legacyEmail = 'legacy.dismiss@gmail.com';
    mockStore[`emailIndex/${hashEmailKey(legacyEmail)}`] = { uid: legacyUid, email: legacyEmail };
    mockStore[`users/${legacyUid}`] = {
      uid: legacyUid,
      email: legacyEmail,
      role: 'USER',
      status: 'ACTIVE',
      phone: '',
      phoneNormalized: '',
    };

    // 1. LabAuthModal X close button invokes cancelGoogleRegistration before closing and never invokes onAuthSuccess
    const onCloseMock = vi.fn();
    const onAuthSuccessMock = vi.fn();
    mockAuthFns.pendingGoogleRegistration = {
      email: legacyEmail,
      displayName: 'Dismiss Tester',
      isLegacy: true,
    };
    mockAuthFns.cancelGoogleRegistration.mockResolvedValueOnce(undefined);
    render(<LabAuthModal open onClose={onCloseMock} onAuthSuccess={onAuthSuccessMock} />);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(mockAuthFns.cancelGoogleRegistration).toHaveBeenCalledTimes(1);
      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });
    expect(onAuthSuccessMock).not.toHaveBeenCalled();
    cleanup();
    mockAuthFns.pendingGoogleRegistration = null;

    // 2. Real AuthProvider cancelGoogleRegistration deletes nothing on legacy user, signs out cleanly, and keeps firebaseUser null
    window.history.replaceState({}, '', '/auth/login');
    const mockDismissPopupUser = {
      uid: legacyUid,
      email: legacyEmail,
      displayName: 'Dismiss Tester',
      emailVerified: true,
      delete: vi.fn().mockResolvedValue(undefined),
      getIdToken: vi.fn().mockResolvedValue('legacy-dismiss-jwt'),
      getIdTokenResult: vi.fn().mockResolvedValue({
        token: 'legacy-dismiss-jwt',
        claims: { email_verified: true },
      }),
    };
    mockSignInWithPopup.mockResolvedValueOnce({ user: mockDismissPopupUser });
    mockVerifyIdToken.mockResolvedValue({
      uid: legacyUid,
      email: legacyEmail,
      email_verified: true,
    });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/auth/check-google-account') {
          return postCheckGoogle(new Request(`http://localhost:3000${url}`, init));
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
    );

    const { AuthProvider, AuthContext } = authContextModule;
    let realCtx: React.ContextType<typeof AuthContext> | null = null;
    const DismissConsumer = () => {
      const ctx = React.useContext(AuthContext)!;
      realCtx = ctx;
      return (
        <div data-testid="dismiss-session">
          {ctx.firebaseUser ? `signed-in:${ctx.firebaseUser.uid}` : 'signed-out'}
        </div>
      );
    };

    render(
      <AuthProvider>
        <DismissConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(realCtx).toBeTruthy());
    const outcome = await realCtx!.loginWithGoogle({ mode: 'popup', intent: 'login' });
    expect(outcome).toBe('needs_phone');

    mockClientSignOut.mockClear();
    await realCtx!.cancelGoogleRegistration!();
    await waitFor(() => {
      expect(mockClientSignOut).toHaveBeenCalled();
      expect(realCtx!.pendingGoogleRegistration).toBeNull();
      expect(screen.getByTestId('dismiss-session')).toHaveTextContent('signed-out');
    });
    expect(mockDismissPopupUser.delete).not.toHaveBeenCalled();
    cleanup();
  });

  it('never exposes session from tampered localStorage or offline cache before server confirmation, and keeps OTP errors uniform', async () => {
    const cacheTestUid = 'tamper_cache_uid';
    const cacheTestEmail = 'tamper@eihouse.in';
    const canTestLocalStorage = typeof window.localStorage?.setItem === 'function';
    if (canTestLocalStorage) {
      window.localStorage.setItem(
        `eihouse_profile_${cacheTestUid}`,
        JSON.stringify({
          uid: cacheTestUid,
          email: cacheTestEmail,
          phoneNormalized: '9876543210',
          role: 'ADMIN',
          status: 'ACTIVE',
        })
      );
    }

    const mockCacheFbUser = {
      uid: cacheTestUid,
      email: cacheTestEmail,
      displayName: 'Cache Tester',
      emailVerified: true,
      getIdToken: vi.fn().mockResolvedValue('cache-jwt'),
      getIdTokenResult: vi.fn().mockResolvedValue({
        token: 'cache-jwt',
        claims: { email_verified: true },
      }),
    };

    const { AuthProvider, AuthContext } = authContextModule;
    const CacheConsumer = () => {
      const ctx = React.useContext(AuthContext)!;
      return (
        <div data-testid="tamper-cache-state">
          {ctx.firebaseUser ? `signed-in:${ctx.firebaseUser.uid}` : 'blocked'}
        </div>
      );
    };

    render(
      <AuthProvider>
        <CacheConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(mockAuthStateCallback).toBeTruthy());
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ role: 'USER', isBootstrapAdmin: false }),
    });
    mockAuthStateCallback!(mockCacheFbUser);
    await waitFor(() => expect(mockOnSnapshotCallback).toBeTruthy());

    // Tampered localStorage alone before Firestore snapshot MUST stay blocked
    expect(screen.getByTestId('tamper-cache-state')).toHaveTextContent('blocked');

    // Offline cached snapshot (fromCache: true) with empty phone stays blocked; valid non-suspended cached snapshot hydrates immediately
    mockOnSnapshotCallback!({
      exists: () => true,
      metadata: { fromCache: true },
      data: () => ({
        uid: cacheTestUid,
        email: cacheTestEmail,
        status: 'ACTIVE',
        phoneNormalized: '',
      }),
    });
    expect(screen.getByTestId('tamper-cache-state')).toHaveTextContent('blocked');

    mockOnSnapshotCallback!({
      exists: () => true,
      metadata: { fromCache: true },
      data: () => ({
        uid: cacheTestUid,
        email: cacheTestEmail,
        status: 'ACTIVE',
        phoneNormalized: '9876543210',
      }),
    });
    await waitFor(() => {
      expect(screen.getByTestId('tamper-cache-state')).toHaveTextContent(`signed-in:${cacheTestUid}`);
    });

    // Server confirms phoneNormalized is actually empty -> clears cache & signs out cleanly
    mockClientSignOut.mockClear();
    mockOnSnapshotCallback!({
      exists: () => true,
      metadata: { fromCache: false },
      data: () => ({
        uid: cacheTestUid,
        email: cacheTestEmail,
        status: 'ACTIVE',
        phoneNormalized: '',
      }),
    });
    await waitFor(() => {
      expect(mockClientSignOut).toHaveBeenCalled();
      expect(screen.getByTestId('tamper-cache-state')).toHaveTextContent('blocked');
    });
    cleanup();

    // Uniform OTP verification error between non-existent user and user without active OTP
    const missingUserOtpRes = await postForgotVerifyOtp(
      new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: 'missing.verify@eihouse.in',
          otp: '123456',
          newPassword: 'StrongPassword#123',
        }),
      })
    );
    const knownNoOtpEmail = 'known.nootp@eihouse.in';
    mockStore[`emailIndex/${hashEmailKey(knownNoOtpEmail)}`] = { uid: 'known_nootp_uid', email: knownNoOtpEmail };
    mockStore['users/known_nootp_uid'] = { uid: 'known_nootp_uid', email: knownNoOtpEmail, displayName: 'Known User' };
    const knownNoOtpRes = await postForgotVerifyOtp(
      new Request('http://localhost:3000/api/auth/forgot-password/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: knownNoOtpEmail,
          otp: '123456',
          newPassword: 'StrongPassword#123',
        }),
      })
    );
    expect(missingUserOtpRes.status).toBe(400);
    expect(knownNoOtpRes.status).toBe(400);
    expect(await missingUserOtpRes.json()).toEqual(await knownNoOtpRes.json());

    // register-profile rejects dummy all-same-digit numbers and unverified google provider tokens even with intent: 'email'
    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'unverified_google_uid',
      email: 'unverified@gmail.com',
      email_verified: false,
      firebase: { sign_in_provider: 'google.com' },
    });
    const unverifiedProviderRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer g-unverified' },
        body: JSON.stringify({ phone: '9844455566', intent: 'email' }),
      })
    );
    expect(unverifiedProviderRes.status).toBe(403);
    expect((await unverifiedProviderRes.json()).code).toBe('EMAIL_NOT_VERIFIED');

    mockVerifyIdToken.mockResolvedValueOnce({
      uid: 'dummy_phone_uid',
      email: 'dummy@eihouse.in',
      email_verified: true,
    });
    const dummyPhoneRes = await postRegisterProfile(
      new Request('http://localhost:3000/api/auth/register-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-jwt' },
        body: JSON.stringify({ phone: '8888888888', intent: 'email' }),
      })
    );
    expect(dummyPhoneRes.status).toBe(400);
    expect((await dummyPhoneRes.json()).code).toBe('PHONE_REQUIRED');
  });

  it('cleans up pendingGoogleRegistration on unmount, RegisterPage 409 conflict navigation, and pagehide', async () => {
    // 1. RegisterPage 409 conflict button awaits cancelGoogleRegistration before router.push
    window.history.replaceState({}, '', '/auth/register?redirect=%2Fstore');
    mockAuthFns.pendingGoogleRegistration = {
      email: 'legacy.conflict@eihouse.in',
      displayName: 'Conflict User',
      isLegacy: true,
    };
    const conflictErr = Object.assign(
      new Error('This mobile number is already registered with another account.'),
      { code: 'auth/phone-already-in-use' }
    );
    mockAuthFns.completeGoogleRegistration.mockRejectedValueOnce(conflictErr);
    mockAuthFns.cancelGoogleRegistration.mockResolvedValue(undefined);

    render(<RegisterPage />);
    fireEvent.change(screen.getByLabelText('Mobile Number'), {
      target: { value: '9855566677' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Complete Account Creation/i }));
    await waitFor(() => {
      expect(screen.getByText('Account Already Exists')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In to Existing Account/i }));
    await waitFor(() => {
      expect(mockAuthFns.cancelGoogleRegistration).toHaveBeenCalled();
      expect(mockRouterPush).toHaveBeenCalledWith(
        '/auth/login?identifier=9855566677&redirect=%2Fstore'
      );
    });
    cleanup();

    // 2. LoginPage unmount during active pendingGoogleRegistration cancels pending auth
    mockAuthFns.cancelGoogleRegistration.mockClear();
    mockAuthFns.pendingGoogleRegistration = {
      email: 'abandoned@eihouse.in',
      displayName: 'Abandoned User',
      isLegacy: true,
    };
    const { unmount } = render(<LoginPage />);
    unmount();
    expect(mockAuthFns.cancelGoogleRegistration).toHaveBeenCalledTimes(1);
    mockAuthFns.pendingGoogleRegistration = null;

    // 3. Real AuthProvider pagehide triggers signOut when pendingGoogleRegistration is active
    window.history.replaceState({}, '', '/auth/login');
    const pageHideUid = 'pagehide_legacy_uid';
    const pageHideEmail = 'pagehide.legacy@gmail.com';
    mockStore[`emailIndex/${hashEmailKey(pageHideEmail)}`] = {
      uid: pageHideUid,
      email: pageHideEmail,
    };
    mockStore[`users/${pageHideUid}`] = {
      uid: pageHideUid,
      email: pageHideEmail,
      role: 'USER',
      status: 'ACTIVE',
      phone: '',
      phoneNormalized: '',
    };
    mockSignInWithPopup.mockResolvedValueOnce({
      user: {
        uid: pageHideUid,
        email: pageHideEmail,
        displayName: 'PageHide User',
        emailVerified: true,
        getIdToken: vi.fn().mockResolvedValue('pagehide-jwt'),
        getIdTokenResult: vi.fn().mockResolvedValue({
          token: 'pagehide-jwt',
          claims: { email_verified: true },
        }),
      },
    });
    mockVerifyIdToken.mockResolvedValue({
      uid: pageHideUid,
      email: pageHideEmail,
      email_verified: true,
    });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockImplementation(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url === '/api/auth/check-google-account') {
          return postCheckGoogle(new Request(`http://localhost:3000${url}`, init));
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
    );

    const { AuthProvider, AuthContext } = authContextModule;
    let ctxRef: React.ContextType<typeof AuthContext> | null = null;
    const PageHideConsumer = () => {
      ctxRef = React.useContext(AuthContext)!;
      return <div data-testid="ph-state">{ctxRef.firebaseUser ? 'in' : 'out'}</div>;
    };
    render(
      <AuthProvider>
        <PageHideConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(ctxRef).toBeTruthy());
    await ctxRef!.loginWithGoogle({ mode: 'popup', intent: 'login' });

    mockClientSignOut.mockClear();
    window.dispatchEvent(new Event('pagehide'));
    await waitFor(() => {
      expect(mockClientSignOut).toHaveBeenCalled();
      expect(ctxRef!.pendingGoogleRegistration).toBeNull();
    });

    // Reject dummy all-same-digit numbers and verify global E.164 error message
    for (const dummy of ['0000000000', '1111111111', '9999999999', '+919999999999']) {
      const res = normalizePhoneNumber(dummy);
      expect(res.valid).toBe(false);
      expect(res.error).toBe(
        'Please enter a valid mobile number (10-digit Indian number or international format with + country code, e.g. +14155552671).'
      );
    }
    expect(normalizePhoneNumber('+14155552671')).toEqual({
      valid: true,
      normalized: '14155552671',
      e164: '+14155552671',
    });

    // Legacy login-identifier fallback: phoneIndex keyed by hashPhoneKey(e164) and users.phoneNormalized == e164
    const origEnv = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = 'test-key';
    const e164LegacyEmail = 'e164.idx@eihouse.in';
    mockStore[`phoneIndex/${hashPhoneKey('+919866677788')}`] = {
      uid: 'e164_idx_uid',
      email: e164LegacyEmail,
    };
    mockStore['users/e164_idx_uid'] = {
      uid: 'e164_idx_uid',
      email: e164LegacyEmail,
      phone: '+919866677788',
      phoneNormalized: '9866677788',
      status: 'ACTIVE',
    };
    mockGetUser.mockResolvedValue({ uid: 'e164_idx_uid', disabled: false, emailVerified: true });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ localId: 'e164_idx_uid', email: e164LegacyEmail }),
    });
    const e164IdxLoginRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9866677788', password: 'Password@123' }),
      })
    );
    expect(e164IdxLoginRes.status).toBe(200);

    const e164UsersEmail = 'e164.users@eihouse.in';
    mockStore['users/e164_users_uid'] = {
      uid: 'e164_users_uid',
      email: e164UsersEmail,
      phoneNormalized: '+919866677799',
      status: 'ACTIVE',
    };
    mockGetUser.mockResolvedValue({ uid: 'e164_users_uid', disabled: false, emailVerified: true });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ localId: 'e164_users_uid', email: e164UsersEmail }),
    });
    const e164UsersLoginRes = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9866677799', password: 'Password@123' }),
      })
    );
    expect(e164UsersLoginRes.status).toBe(200);
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = origEnv;
  });

  it('retries Identity Toolkit password verification with production Referer when local/preview Referer gets 403 PERMISSION_DENIED and returns 503 if all fail', async () => {
    vi.stubEnv('APP_URL', 'http://127.0.0.1:3000');
    const email = 'referrer.test@eihouse.in';
    mockStore[`emailIndex/${hashEmailKey(email)}`] = { uid: 'ref_uid_1', email };
    mockStore['users/ref_uid_1'] = {
      uid: 'ref_uid_1',
      email,
      phoneNormalized: '9876543210',
      status: 'ACTIVE',
    };
    mockGetUser.mockResolvedValue({ uid: 'ref_uid_1', email, disabled: false, emailVerified: true });

    // 1. Initial Referer gets 403 PERMISSION_DENIED, fallback to https://eihouseindia.in/ succeeds
    (globalThis.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ error: { status: 'PERMISSION_DENIED', message: 'Permission denied on the service.' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ localId: 'ref_uid_1' }),
      });

    const recoveredRes = await postLoginIdentifier(
      new Request('http://127.0.0.1:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://127.0.0.1:3000',
          Referer: 'http://127.0.0.1:3000/auth/login',
        },
        body: JSON.stringify({ identifier: email, password: 'ValidPassword123!' }),
      })
    );
    expect(recoveredRes.status).toBe(200);
    expect(await recoveredRes.json()).toEqual({ ok: true, customToken: 'mock-custom-token' });
    const fetchCalls = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls;
    expect(fetchCalls).toHaveLength(2);
    expect((fetchCalls[0][1] as RequestInit).headers).toMatchObject({
      Referer: 'http://127.0.0.1:3000/',
    });
    expect((fetchCalls[1][1] as RequestInit).headers).toMatchObject({
      Referer: 'https://eihouseindia.in/',
    });

    // 2. If both Referers return 403 PERMISSION_DENIED, surface 503 SERVICE_UNAVAILABLE instead of false 401 INVALID_CREDENTIALS
    (globalThis.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ error: { status: 'PERMISSION_DENIED', message: 'API_KEY_HTTP_REFERRER_BLOCKED' } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ error: { status: 'PERMISSION_DENIED', message: 'API_KEY_HTTP_REFERRER_BLOCKED' } }),
      });

    const blockedRes = await postLoginIdentifier(
      new Request('http://127.0.0.1:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'ValidPassword123!' }),
      })
    );
    expect(blockedRes.status).toBe(503);
    expect((await blockedRes.json()).code).toBe('SERVICE_UNAVAILABLE');
  });

  it('falls back to Firebase Auth lookup + users/{uid} when emailIndex is stale or missing without breaking uniform 401', async () => {
    const email = 'mixed.case.user@eihouse.in';
    // Stale emailIndex points to nonexistent UID, while users/{realUid} stores mixed-case email
    mockStore[`emailIndex/${hashEmailKey(email)}`] = { uid: 'stale_uid_gone', email };
    mockStore['users/real_auth_uid'] = {
      uid: 'real_auth_uid',
      email: 'Mixed.Case.User@eihouse.in',
      phoneNormalized: '9876543211',
      status: 'ACTIVE',
    };
    mockGetUserByEmail.mockResolvedValueOnce({
      uid: 'real_auth_uid',
      email,
      disabled: false,
      emailVerified: true,
    });
    mockGetUser.mockResolvedValueOnce({
      uid: 'real_auth_uid',
      email,
      disabled: false,
      emailVerified: true,
    });
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ localId: 'real_auth_uid' }),
    });

    const res = await postLoginIdentifier(
      new Request('http://localhost:3000/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: `  ${email}  `, password: 'ResetPassword123!' }),
      })
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, customToken: 'mock-custom-token' });
    expect(mockStore[`emailIndex/${hashEmailKey(email)}`]).toMatchObject({
      uid: 'real_auth_uid',
      email,
    });
  });
});
