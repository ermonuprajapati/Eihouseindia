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

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn((_auth: unknown, cb: (user: unknown) => void) => {
    mockAuthStateCallback = cb;
    return vi.fn();
  }),
  signOut: (...args: unknown[]) => mockClientSignOut(...args),
  signInWithCustomToken: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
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

const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
  getUserByEmail: mockGetUserByEmail,
  createUser: mockCreateUser,
  deleteUser: mockDeleteUser,
  getUser: mockGetUser,
  createCustomToken: mockCreateCustomToken,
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
  runTransaction: vi.fn(async (callback: (tx: unknown) => Promise<void>) => {
    const tx = {
      get: vi.fn(async (ref: { get: () => Promise<unknown> }) => {
        mockTxGetCalls.push(ref);
        return ref.get();
      }),
      set: vi.fn((ref: { path: string }, data: Record<string, unknown>) => {
        mockTxSet(ref.path, data);
        mockStore[ref.path] = data;
      }),
    };
    await callback(tx);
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
  pendingGoogleRegistration: null as { email: string; displayName: string } | null,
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

import * as authContextModule from '@/modules/auth/auth-context';
import { POST as postRegisterProfile } from '@/app/api/auth/register-profile/route';
import { POST as postCheckGoogle } from '@/app/api/auth/check-google-account/route';
import { POST as postLoginIdentifier } from '@/app/api/auth/login-identifier/route';
import { POST as postResolveLegacy } from '@/app/api/auth/resolve-identifier/route';
import { POST as postCheckPhoneLegacy } from '@/app/api/auth/check-phone/route';
import { hashEmailKey, hashPhoneKey } from '@/lib/auth-server';
import { resetRateLimitStore } from '@/lib/rate-limit';
import { clearStoredRedirectTarget } from '@/lib/redirect';
import LoginPage from '@/app/auth/login/page';
import RegisterPage from '@/app/auth/register/page';
import { LabAuthModal } from '@/components/engineering-lab/Shared/LabAuthModal';

describe('Zero-Leakage Unified Identity & Strict Registration Enforcement', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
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

    const { AuthProvider, useAuth: realUseAuth } = authContextModule;
    // Render real AuthProvider + small observer reading real context via AuthProvider
    const Consumer = () => {
      const ctx = realUseAuth();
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
  });
});
