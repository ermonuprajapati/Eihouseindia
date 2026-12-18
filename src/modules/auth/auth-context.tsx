'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { User } from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore';
import { mapAuthError } from '@/lib/auth-errors';
import { normalizePhoneNumber } from '@/lib/phone';
import {
  captureReturnUrl,
  clearStoredRedirectTarget,
  getSafeReferrerReturnUrl,
  getStoredRedirectTarget,
  peekStoredRedirectTarget,
  recordNonAuthVisitedUrl,
  sanitizeReturnUrl,
} from '@/lib/redirect';
import type { UserProfile, UserRole } from '@/types';

const AUTH_REDIRECT_FLAG_KEY = 'firebase_auth_redirect';
const AUTH_GOOGLE_INTENT_KEY = 'eihouse_google_auth_intent';
const AUTH_GOOGLE_PHONE_KEY = 'eihouse_google_auth_phone';

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/internal-error',
  'auth/cancelled-popup-request',
  'auth/operation-not-supported-in-this-environment',
]);

let pendingRedirectResultPromise: Promise<import('firebase/auth').UserCredential | null> | null = null;

export {
  captureReturnUrl,
  clearStoredRedirectTarget,
  getStoredRedirectTarget,
  peekStoredRedirectTarget,
  recordNonAuthVisitedUrl,
};

function persistSafeRedirectTarget(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = new URLSearchParams(window.location.search).get('redirect');
    const safeTarget = sanitizeReturnUrl(raw, '');
    if (safeTarget) {
      captureReturnUrl(safeTarget);
      return;
    }
    if (raw && raw.trim().length > 0) {
      return;
    }
    const existing = peekStoredRedirectTarget('') || getSafeReferrerReturnUrl();
    if (existing) {
      captureReturnUrl(existing);
    }
  } catch {
    // Ignore storage restriction
  }
}

export type GoogleLoginOutcome = 'signed_in' | 'redirecting' | 'needs_phone';
export type EmailLoginOutcome = 'signed_in' | 'needs_phone';

export interface PendingGoogleRegistration {
  email: string;
  displayName: string;
  isLegacy?: boolean;
}

function hasValidBoundPhone(
  data: { phoneNormalized?: unknown; phone?: unknown } | null | undefined
): boolean {
  const norm = typeof data?.phoneNormalized === 'string' ? data.phoneNormalized.trim() : '';
  if (norm.length > 0 && normalizePhoneNumber(norm).valid) return true;
  const rawPhone = typeof data?.phone === 'string' ? data.phone.trim() : '';
  return rawPhone.length > 0 && normalizePhoneNumber(rawPhone).valid;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isEditor: boolean;
  effectiveRole: UserRole;
  redirectError?: string | null;
  redirectErrorCode?: string | null;
  redirectErrorEmail?: string | null;
  clearRedirectError?: () => void;
  pendingGoogleRegistration?: PendingGoogleRegistration | null;
  completeGoogleRegistration?: (phone: string) => Promise<void>;
  cancelGoogleRegistration?: () => Promise<void>;
  loginWithEmail: (identifier: string, password: string) => Promise<EmailLoginOutcome | void>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    phone?: string;
    displayName?: string;
    username?: string;
  }) => Promise<void>;
  loginWithGoogle: (options?: {
    mode?: 'popup' | 'redirect';
    intent?: 'login' | 'register';
    phone?: string;
  }) => Promise<GoogleLoginOutcome | void>;
  logout: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  sendWelcomeFeedbackEmail: (options?: { force?: boolean }) => Promise<void>;
}

type FirebaseDeps = {
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
  firebaseAuth: typeof import('firebase/auth');
  firebaseFirestore: typeof import('firebase/firestore');
};

let depsPromise: Promise<FirebaseDeps> | null = null;

function loadFirebaseDeps(): Promise<FirebaseDeps> {
  if (!depsPromise) {
    depsPromise = Promise.all([
      import('@/config/firebase'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]).then(([fbConfig, firebaseAuth, firebaseFirestore]) => ({
      auth: fbConfig.auth,
      db: fbConfig.db,
      firebaseAuth,
      firebaseFirestore,
    }));
  }
  return depsPromise;
}

function hasLikelyAuthSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (sessionStorage.getItem('firebase_auth_redirect')) return true;
    const path = window.location.pathname;
    if (path.startsWith('/auth') || path.startsWith('/dashboard') || path.startsWith('/admin')) {
      return true;
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('eihouse_profile_') ||
          k.startsWith('firebase:') ||
          k === 'eihouse_has_auth')
      ) {
        return true;
      }
    }
  } catch {
    return true;
  }
  return false;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function serializeTimestamp(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function setCachedProfile(uid: string, profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`eihouse_profile_${uid}`, JSON.stringify(profile));
    localStorage.setItem('eihouse_has_auth', '1');
  } catch {
    // Ignore quota errors
  }
}

function clearCachedProfile(uid?: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('eihouse_has_auth');
    if (uid) {
      localStorage.removeItem(`eihouse_profile_${uid}`);
    } else {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('eihouse_profile_')) localStorage.removeItem(k);
      });
    }
  } catch {
    // Ignore
  }
}

const welcomedUsers = new Set<string>();

async function triggerWelcomeFeedbackDispatch(
  user: User,
  trigger: 'login' | 'register' | 'google' | 'manual',
  options?: { force?: boolean }
): Promise<void> {
  if (typeof window === 'undefined' || !user || !user.email) return;

  const email = user.email.trim().toLowerCase();
  const uid = user.uid;
  const displayName = user.displayName || email.split('@')[0] || 'Engineer';

  const isLocalhost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  // Prevent multiple spam dispatches in quick succession within the same session
  const storageKey = `eihouse_welcome_feedback_${uid}`;
  const now = Date.now();
  const COOLDOWN_MS = isLocalhost ? 5000 : 12 * 60 * 60 * 1000;

  if (!options?.force) {
    try {
      const lastSentStr = localStorage.getItem(storageKey);
      if (lastSentStr) {
        const lastSent = parseInt(lastSentStr, 10);
        if (!isNaN(lastSent) && now - lastSent < COOLDOWN_MS) {
          return;
        }
      }
    } catch {
      // ignore localStorage quota or restrictions
    }

    if (welcomedUsers.has(`${uid}_${trigger}`)) {
      return;
    }
    welcomedUsers.add(`${uid}_${trigger}`);
  }

  try {
    const idToken = await user.getIdToken().catch(() => '');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (idToken) {
      headers['Authorization'] = `Bearer ${idToken}`;
    }

    const res = await fetch('/api/auth/welcome-feedback', {
      method: 'POST',
      headers,
      keepalive: true,
      body: JSON.stringify({
        email,
        displayName,
        uid,
        trigger,
        force: Boolean(options?.force),
        isLocalhost,
      }),
    });

    if (res.ok) {
      try {
        localStorage.setItem(storageKey, String(now));
      } catch {
        // ignore
      }
    } else {
      // Graceful fallback to notifications email route
      fetch('/api/notifications/email', {
        method: 'POST',
        headers,
        keepalive: true,
        body: JSON.stringify({
          to: email,
          event: 'WELCOME_FEEDBACK',
          recipientName: displayName,
          isLocalhostTest: isLocalhost,
        }),
      }).catch(() => undefined);
    }
  } catch (err) {
    console.warn('[AUTH] Welcome + Feedback email dispatch error:', err);
  }
}

function createAuthCodedError(
  code: string,
  message: string,
  extra?: { email?: string }
): Error & { code: string; email?: string } {
  const err = new Error(message) as Error & { code: string; email?: string };
  err.code = code;
  if (extra?.email) {
    err.email = extra.email;
  }
  return err;
}

async function submitServerProfileRegistration(
  user: User,
  params: { phone: string; displayName?: string; username?: string; intent: 'email' | 'google' }
): Promise<void> {
  const idToken = await user.getIdToken();
  const res = await fetch('/api/auth/register-profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      phone: params.phone,
      displayName: params.displayName || user.displayName || undefined,
      username: params.username || undefined,
      intent: params.intent,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.message || data?.error || 'Unable to complete registration.';
    if (data?.code === 'PHONE_ALREADY_EXISTS') {
      throw createAuthCodedError('auth/phone-already-in-use', msg);
    }
    if (data?.code === 'EMAIL_REGISTERED_WITH_PASSWORD') {
      throw createAuthCodedError('auth/email-registered-with-password', msg, {
        email: user.email || undefined,
      });
    }
    if (data?.code === 'EMAIL_ALREADY_EXISTS') {
      throw createAuthCodedError('auth/email-already-in-use', msg);
    }
    if (data?.code === 'PHONE_REQUIRED') {
      throw createAuthCodedError('auth/phone-required', msg);
    }
    if (data?.code === 'ACCOUNT_SUSPENDED') {
      throw createAuthCodedError('auth/account-suspended', msg);
    }
    throw new Error(msg);
  }
}

async function checkGoogleAccountOnServer(
  user: User,
  intent: 'login' | 'register'
): Promise<{
  registered: boolean;
  needsProfileCompletion: boolean;
  needsPhoneBinding: boolean;
}> {
  const idToken = await user.getIdToken();
  const res = await fetch('/api/auth/check-google-account', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ intent }),
  });
  const data = await res.json().catch(() => ({}));
  if (
    res.status === 403 &&
    (data?.code === 'PHONE_REQUIRED' || data?.needsPhoneBinding === true)
  ) {
    return {
      registered: Boolean(data?.registered ?? true),
      needsProfileCompletion: false,
      needsPhoneBinding: true,
    };
  }
  if (!res.ok) {
    const msg =
      data?.message ||
      data?.error ||
      'No account found for this Google email. Please create an account with your mobile number and email first.';
    if (data?.code === 'ACCOUNT_SUSPENDED') {
      throw createAuthCodedError('auth/account-suspended', msg);
    }
    if (data?.code === 'EMAIL_REGISTERED_WITH_PASSWORD') {
      throw createAuthCodedError('auth/email-registered-with-password', msg, {
        email: user.email || undefined,
      });
    }
    if (data?.code === 'EMAIL_ALREADY_EXISTS') {
      throw createAuthCodedError('auth/email-already-in-use', msg, {
        email: user.email || undefined,
      });
    }
    if (data?.code === 'EMAIL_NOT_VERIFIED') {
      throw createAuthCodedError('auth/email-not-verified', msg);
    }
    throw createAuthCodedError('auth/account-not-registered', msg, {
      email: user.email || undefined,
    });
  }
  return {
    registered: Boolean(data?.registered),
    needsProfileCompletion: Boolean(data?.needsProfileCompletion),
    needsPhoneBinding: Boolean(data?.needsPhoneBinding),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [serverAdminVerified, setServerAdminVerified] = useState(false);
  const [tokenEmailVerified, setTokenEmailVerified] = useState(false);
  const [redirectError, setRedirectError] = useState<string | null>(null);
  const [redirectErrorCode, setRedirectErrorCode] = useState<string | null>(null);
  const [redirectErrorEmail, setRedirectErrorEmail] = useState<string | null>(null);
  const [pendingGoogleRegistration, setPendingGoogleRegistration] =
    useState<PendingGoogleRegistration | null>(null);
  const [loading, setLoading] = useState(true);
  const authFlowInFlightRef = useRef(false);
  const pendingGoogleUserRef = useRef<User | null>(null);
  const pendingGoogleRegistrationRef = useRef<PendingGoogleRegistration | null>(null);
  const pendingOriginPathRef = useRef<string | null>(null);
  const verifiedSessionUidRef = useRef<string | null>(null);
  const cancelGoogleRegistrationRef = useRef<(() => Promise<void>) | null>(null);
  const applyAuthUserRef = useRef<((user: User | null, options?: { serverVerified?: boolean }) => void) | null>(null);

  const beginPendingPhoneBinding = useCallback((user: User, isLegacy: boolean) => {
    verifiedSessionUidRef.current = null;
    clearCachedProfile(user.uid);
    authFlowInFlightRef.current = true;
    pendingGoogleUserRef.current = user;
    pendingOriginPathRef.current =
      typeof window !== 'undefined' ? window.location.pathname : null;
    const pending: PendingGoogleRegistration = {
      email: user.email || '',
      displayName: user.displayName || '',
      ...(isLegacy ? { isLegacy: true } : {}),
    };
    pendingGoogleRegistrationRef.current = pending;
    setPendingGoogleRegistration(pending);
    setFirebaseUser(null);
    setProfile(null);
    setServerAdminVerified(false);
    setTokenEmailVerified(false);
    setLoading(false);
  }, []);

  const clearRedirectError = useCallback(() => {
    setRedirectError(null);
    setRedirectErrorCode(null);
    setRedirectErrorEmail(null);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let isRedirectPending = false;
    let storedIntent: 'login' | 'register' = 'login';
    let storedPhone = '';
    try {
      isRedirectPending = Boolean(sessionStorage.getItem(AUTH_REDIRECT_FLAG_KEY));
      storedIntent =
        sessionStorage.getItem(AUTH_GOOGLE_INTENT_KEY) === 'register' ? 'register' : 'login';
      storedPhone = sessionStorage.getItem(AUTH_GOOGLE_PHONE_KEY) || '';
    } catch {
      isRedirectPending = false;
    }
    if (!isRedirectPending) return;

    let active = true;
    authFlowInFlightRef.current = true;
    if (!pendingRedirectResultPromise) {
      pendingRedirectResultPromise = loadFirebaseDeps()
        .then(({ auth, firebaseAuth }) =>
          firebaseAuth.getRedirectResult(auth, firebaseAuth.browserPopupRedirectResolver)
        )
        .finally(() => {
          pendingRedirectResultPromise = null;
          try {
            sessionStorage.removeItem(AUTH_REDIRECT_FLAG_KEY);
          } catch {
            // Ignore
          }
        });
    }

    pendingRedirectResultPromise
      .then(async (credential) => {
        try {
          sessionStorage.removeItem(AUTH_GOOGLE_INTENT_KEY);
          sessionStorage.removeItem(AUTH_GOOGLE_PHONE_KEY);
        } catch {
          // Ignore
        }

        if (credential?.user) {
          try {
            const check = await checkGoogleAccountOnServer(credential.user, storedIntent);
            if (check.needsPhoneBinding) {
              clearCachedProfile(credential.user.uid);
              if (storedPhone) {
                await submitServerProfileRegistration(credential.user, {
                  phone: storedPhone,
                  displayName: credential.user.displayName || undefined,
                  intent: 'email',
                });
                pendingGoogleUserRef.current = null;
                pendingGoogleRegistrationRef.current = null;
                setPendingGoogleRegistration(null);
                authFlowInFlightRef.current = false;
                applyAuthUserRef.current?.(credential.user, { serverVerified: true });
                triggerWelcomeFeedbackDispatch(credential.user, 'google');
                return;
              }
              if (active) {
                beginPendingPhoneBinding(credential.user, true);
              } else {
                clearCachedProfile(credential.user.uid);
                const { auth, firebaseAuth } = await loadFirebaseDeps();
                await firebaseAuth.signOut(auth).catch(() => undefined);
                authFlowInFlightRef.current = false;
              }
              return;
            }
            if (check.registered) {
              pendingGoogleUserRef.current = null;
              pendingGoogleRegistrationRef.current = null;
              setPendingGoogleRegistration(null);
              authFlowInFlightRef.current = false;
              applyAuthUserRef.current?.(credential.user, { serverVerified: true });
              triggerWelcomeFeedbackDispatch(credential.user, 'google');
              return;
            }
            if (storedIntent === 'register' && check.needsProfileCompletion) {
              if (storedPhone) {
                await submitServerProfileRegistration(credential.user, {
                  phone: storedPhone,
                  displayName: credential.user.displayName || undefined,
                  intent: 'google',
                });
                pendingGoogleUserRef.current = null;
                pendingGoogleRegistrationRef.current = null;
                setPendingGoogleRegistration(null);
                authFlowInFlightRef.current = false;
                applyAuthUserRef.current?.(credential.user, { serverVerified: true });
                triggerWelcomeFeedbackDispatch(credential.user, 'google');
                return;
              }

              if (active) {
                beginPendingPhoneBinding(credential.user, false);
              } else {
                clearCachedProfile(credential.user.uid);
                if (typeof credential.user.delete === 'function') {
                  await credential.user.delete().catch(() => undefined);
                }
                const { auth, firebaseAuth } = await loadFirebaseDeps();
                await firebaseAuth.signOut(auth).catch(() => undefined);
                authFlowInFlightRef.current = false;
              }
              return;
            }
            throw createAuthCodedError(
              'auth/account-not-registered',
              'No account found for this Google email. Please create an account with your mobile number and email first.',
              { email: credential.user.email || undefined }
            );
          } catch (verifyErr) {
            const { auth, firebaseAuth } = await loadFirebaseDeps();
            await firebaseAuth.signOut(auth).catch(() => undefined);
            pendingGoogleUserRef.current = null;
            pendingGoogleRegistrationRef.current = null;
            setPendingGoogleRegistration(null);
            authFlowInFlightRef.current = false;
            applyAuthUserRef.current?.(null);
            if (active) {
              const codedErr = verifyErr as { code?: string; email?: string };
              setRedirectError(mapAuthError(verifyErr));
              setRedirectErrorCode(codedErr?.code || null);
              setRedirectErrorEmail(codedErr?.email || null);
            }
          }
        } else {
          authFlowInFlightRef.current = false;
          const { auth } = await loadFirebaseDeps();
          applyAuthUserRef.current?.(auth.currentUser);
        }
      })
      .catch(async (error) => {
        try {
          sessionStorage.removeItem(AUTH_GOOGLE_INTENT_KEY);
          sessionStorage.removeItem(AUTH_GOOGLE_PHONE_KEY);
        } catch {
          // Ignore
        }
        authFlowInFlightRef.current = false;
        const { auth } = await loadFirebaseDeps().catch(() => ({ auth: null }));
        if (auth) {
          applyAuthUserRef.current?.(auth.currentUser);
        }
        console.warn('Redirect sign-in error:', error);
        if (active) {
          const codedErr = error as { code?: string; email?: string };
          setRedirectError(mapAuthError(error));
          setRedirectErrorCode(codedErr?.code || null);
          setRedirectErrorEmail(codedErr?.email || null);
        }
      });

    return () => {
      active = false;
    };
  }, [beginPendingPhoneBinding]);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;
    let unsubscribeAuth: (() => void) | undefined;
    let roleAbortController: AbortController | undefined;
    let cancelled = false;

    const startAuthListener = async () => {
      try {
        const { auth, db, firebaseAuth, firebaseFirestore } = await loadFirebaseDeps();
        if (cancelled) return;

        const applyAuthUser = (
          user: User | null,
          options?: { serverVerified?: boolean }
        ) => {
          if (unsubscribeProfile) {
            unsubscribeProfile();
            unsubscribeProfile = undefined;
          }
          if (roleAbortController) {
            roleAbortController.abort();
            roleAbortController = undefined;
          }

          if (!user) {
            verifiedSessionUidRef.current = null;
            setFirebaseUser(null);
            setProfile(null);
            setServerAdminVerified(false);
            setTokenEmailVerified(false);
            setLoading(false);
            return;
          }

          let profileSettled = false;
          let roleSettled = false;
          const maybeFinishLoading = () => {
            if (!cancelled && profileSettled && roleSettled) {
              setLoading(false);
            }
          };

          const isAlreadyServerVerified =
            Boolean(options?.serverVerified) || verifiedSessionUidRef.current === user.uid;

          if (
            pendingGoogleRegistrationRef.current ||
            authFlowInFlightRef.current ||
            !isAlreadyServerVerified
          ) {
            // Do not trust client-mutable localStorage or expose unconfirmed sessions while phone binding is pending
            setFirebaseUser(null);
            setProfile(null);
          } else {
            if (options?.serverVerified) {
              verifiedSessionUidRef.current = user.uid;
            }
            if (!cancelled) {
              setFirebaseUser(user);
              setLoading(false);
            }
          }

          const verifyTokenRole = async () => {
            try {
              const tokenResult =
                typeof user.getIdTokenResult === 'function'
                  ? await user.getIdTokenResult()
                  : null;
              const claimEmailVerified =
                Boolean(user.emailVerified) ||
                tokenResult?.claims?.email_verified === true;
              const idToken =
                tokenResult?.token ||
                (typeof user.getIdToken === 'function' ? await user.getIdToken() : '');

              if (!cancelled) {
                setTokenEmailVerified(claimEmailVerified);
              }

              if (!claimEmailVerified || !idToken) {
                if (!cancelled) {
                  setServerAdminVerified(false);
                }
                return;
              }

              const controller = new AbortController();
              roleAbortController = controller;
              const roleTimeoutId = window.setTimeout(() => controller.abort(), 6000);

              try {
                const res = await fetch('/api/auth/role', {
                  headers: { Authorization: `Bearer ${idToken}` },
                  signal: controller.signal,
                });
                const data = res.ok ? await res.json() : null;
                if (!cancelled) {
                  setServerAdminVerified(Boolean(data?.isBootstrapAdmin || data?.role === 'ADMIN'));
                }
              } finally {
                window.clearTimeout(roleTimeoutId);
              }
            } catch {
              if (!cancelled) {
                setServerAdminVerified(false);
              }
            } finally {
              roleSettled = true;
              maybeFinishLoading();
            }
          };

          void verifyTokenRole();

          // Step 2: Background sync with Firestore (server-confirmed before exposing session)
          try {
            const userRef = firebaseFirestore.doc(db, 'users', user.uid);
            unsubscribeProfile = firebaseFirestore.onSnapshot(
              userRef,
              (snapshot) => {
                if (snapshot.metadata?.fromCache) {
                  if (!snapshot.exists()) {
                    return;
                  }
                  const cachedData = snapshot.data();
                  const cachedSuspended = cachedData?.status === 'SUSPENDED';
                  if (cachedSuspended || !hasValidBoundPhone(cachedData)) {
                    verifiedSessionUidRef.current = null;
                    clearCachedProfile(user.uid);
                    if (!cancelled) {
                      setFirebaseUser(null);
                      setProfile(null);
                    }
                    return;
                  }
                  const cachedProfile: UserProfile = {
                    uid: cachedData.uid,
                    email: cachedData.email,
                    phone: cachedData.phone || '',
                    phoneNormalized: cachedData.phoneNormalized || '',
                    username: cachedData.username,
                    displayName: cachedData.displayName,
                    avatar: cachedData.avatar || '',
                    bio: cachedData.bio || '',
                    website: cachedData.website || '',
                    role: cachedData.role || 'USER',
                    status: cachedData.status || 'ACTIVE',
                    createdAt: serializeTimestamp(cachedData.createdAt),
                    updatedAt: serializeTimestamp(cachedData.updatedAt),
                  };
                  if (!cancelled) {
                    setFirebaseUser(user);
                    setProfile(cachedProfile);
                    setLoading(false);
                  }
                  profileSettled = true;
                  maybeFinishLoading();
                  return;
                }
                if (snapshot.exists()) {
                  const data = snapshot.data();
                  const isSuspended = data?.status === 'SUSPENDED';
                  if (isSuspended || !hasValidBoundPhone(data)) {
                    verifiedSessionUidRef.current = null;
                    clearCachedProfile(user.uid);
                    if (!cancelled) {
                      setFirebaseUser(null);
                      setProfile(null);
                    }
                    if (
                      isSuspended ||
                      (!authFlowInFlightRef.current && !pendingGoogleUserRef.current)
                    ) {
                      firebaseAuth.signOut(auth).catch(() => undefined).finally(() => {
                        if (!cancelled) {
                          setFirebaseUser(null);
                          setProfile(null);
                          setServerAdminVerified(false);
                          setTokenEmailVerified(false);
                          setLoading(false);
                        }
                      });
                    } else {
                      profileSettled = true;
                      maybeFinishLoading();
                    }
                    return;
                  }
                  verifiedSessionUidRef.current = user.uid;
                  const updatedProfile: UserProfile = {
                    uid: data.uid,
                    email: data.email,
                    phone: data.phone || '',
                    phoneNormalized: data.phoneNormalized || '',
                    username: data.username,
                    displayName: data.displayName,
                    avatar: data.avatar || '',
                    bio: data.bio || '',
                    website: data.website || '',
                    role: data.role || 'USER',
                    status: data.status || 'ACTIVE',
                    createdAt: serializeTimestamp(data.createdAt),
                    updatedAt: serializeTimestamp(data.updatedAt),
                  };
                  if (!cancelled) {
                    setFirebaseUser(user);
                    setProfile(updatedProfile);
                  }
                  setCachedProfile(user.uid, updatedProfile);
                  profileSettled = true;
                  maybeFinishLoading();
                } else if (
                  !snapshot.metadata?.fromCache &&
                  !authFlowInFlightRef.current &&
                  !pendingGoogleUserRef.current
                ) {
                  verifiedSessionUidRef.current = null;
                  // Ghost/unprovisioned Auth session (no users/{uid} document): sign out and clean up immediately
                  clearCachedProfile(user.uid);
                  const createdRecently =
                    !user.metadata?.creationTime ||
                    !user.metadata?.lastSignInTime ||
                    Math.abs(
                      Date.parse(user.metadata.lastSignInTime) -
                        Date.parse(user.metadata.creationTime)
                    ) < 120_000;

                  Promise.allSettled([
                    createdRecently && typeof user.delete === 'function'
                      ? user.delete().catch(() => undefined)
                      : Promise.resolve(),
                    firebaseAuth.signOut(auth).catch(() => undefined),
                  ]).finally(() => {
                    if (!cancelled) {
                      setFirebaseUser(null);
                      setProfile(null);
                      setServerAdminVerified(false);
                      setTokenEmailVerified(false);
                      setLoading(false);
                    }
                  });
                } else if (!snapshot.metadata?.fromCache) {
                  profileSettled = true;
                  maybeFinishLoading();
                }
              },
              (error) => {
                console.error('Profile listener error:', error);
                profileSettled = true;
                maybeFinishLoading();
              }
            );
          } catch (error) {
            console.error('Failed to sync user profile:', error);
            profileSettled = true;
            maybeFinishLoading();
          }
        };

        applyAuthUserRef.current = applyAuthUser;

        unsubscribeAuth = firebaseAuth.onAuthStateChanged(auth, (user) => {
          if (authFlowInFlightRef.current) {
            return;
          }
          applyAuthUser(user);
        });
      } catch {
        setLoading(false);
      }
    };

    if (hasLikelyAuthSession()) {
      startAuthListener();
      return () => {
        cancelled = true;
        if (roleAbortController) roleAbortController.abort();
        if (unsubscribeAuth) unsubscribeAuth();
        if (unsubscribeProfile) unsubscribeProfile();
      };
    }

    // First-time anonymous visitor on a public route: check IndexedDB quietly and attach on user interaction.
    let started = false;
    const triggerStart = () => {
      if (started || cancelled) return;
      started = true;
      events.forEach((ev) => window.removeEventListener(ev, triggerStart));
      void startAuthListener();
    };

    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((ev) =>
      window.addEventListener(ev, triggerStart, { once: true, passive: true })
    );

    if (
      typeof indexedDB !== 'undefined' &&
      typeof indexedDB.databases === 'function'
    ) {
      indexedDB
        .databases()
        .then((dbs) => {
          if (cancelled) return;
          if (dbs.some((entry) => /firebase/i.test(entry.name || ''))) {
            triggerStart();
          } else {
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
      events.forEach((ev) => window.removeEventListener(ev, triggerStart));
      if (roleAbortController) roleAbortController.abort();
      if (unsubscribeAuth) unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const isBootstrapAdmin =
    (Boolean(firebaseUser?.emailVerified) || tokenEmailVerified) && serverAdminVerified;

  const effectiveRole: UserRole = isBootstrapAdmin
    ? 'ADMIN'
    : profile?.role || 'USER';

  const isAdmin = effectiveRole === 'ADMIN';
  const isEditor = effectiveRole === 'ADMIN' || effectiveRole === 'EDITOR';

  const loginWithEmail = useCallback(
    async (identifier: string, password: string): Promise<EmailLoginOutcome> => {
      const rawIdentifier = identifier.trim();
      if (!rawIdentifier) {
        throw createAuthCodedError('auth/invalid-credential', 'Please enter your mobile number or email.');
      }

      const res = await fetch('/api/auth/login-identifier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: rawIdentifier, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.customToken) {
        throw createAuthCodedError(
          data?.code || 'auth/invalid-credential',
          data?.message || data?.error || 'Invalid mobile number, email, or password.'
        );
      }

      const { auth, firebaseAuth } = await loadFirebaseDeps();
      const needsPhoneBinding = Boolean(data?.needsPhoneBinding);
      if (needsPhoneBinding) {
        authFlowInFlightRef.current = true;
      }

      try {
        const credential = await firebaseAuth.signInWithCustomToken(auth, data.customToken);
        await credential.user.getIdToken(true).catch(() => undefined);

        if (needsPhoneBinding) {
          beginPendingPhoneBinding(credential.user, true);
          return 'needs_phone';
        }

        authFlowInFlightRef.current = false;
        applyAuthUserRef.current?.(credential.user, { serverVerified: true });
        triggerWelcomeFeedbackDispatch(credential.user, 'login');
        return 'signed_in';
      } catch (err) {
        if (!pendingGoogleUserRef.current) {
          authFlowInFlightRef.current = false;
        }
        throw err;
      }
    },
    [beginPendingPhoneBinding]
  );

  const registerWithEmail = useCallback(
    async ({
      email,
      password,
      phone,
      displayName,
      username,
    }: {
      email: string;
      password: string;
      phone?: string;
      displayName?: string;
      username?: string;
    }) => {
      const parsedPhone = normalizePhoneNumber(phone || '');
      if (!parsedPhone.valid) {
        throw createAuthCodedError(
          'auth/phone-required',
          parsedPhone.error || 'A valid 10-digit mobile number is required.'
        );
      }

      const { auth, firebaseAuth } = await loadFirebaseDeps();
      const cleanEmail = email.trim().toLowerCase();
      const resolvedDisplayName = displayName?.trim() || cleanEmail.split('@')[0] || 'Engineer';

      authFlowInFlightRef.current = true;
      try {
        const credential = await firebaseAuth.createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        try {
          await firebaseAuth
            .updateProfile(credential.user, { displayName: resolvedDisplayName })
            .catch(() => undefined);

          await submitServerProfileRegistration(credential.user, {
            phone: parsedPhone.e164,
            displayName: resolvedDisplayName,
            username: username?.trim().toLowerCase() || undefined,
            intent: 'email',
          });
        } catch (regErr) {
          await credential.user.delete().catch(() => undefined);
          await firebaseAuth.signOut(auth).catch(() => undefined);
          applyAuthUserRef.current?.(null);
          throw regErr;
        }

        authFlowInFlightRef.current = false;
        applyAuthUserRef.current?.(credential.user, { serverVerified: true });
        await firebaseAuth.sendEmailVerification(credential.user).catch(() => undefined);
        triggerWelcomeFeedbackDispatch(credential.user, 'register');
      } finally {
        authFlowInFlightRef.current = false;
      }
    },
    []
  );

  const completeGoogleRegistration = useCallback(async (phone: string) => {
    const pendingUser = pendingGoogleUserRef.current;
    if (!pendingUser) {
      throw new Error('Authentication session expired. Please sign in again.');
    }
    const parsedPhone = normalizePhoneNumber(phone || '');
    if (!parsedPhone.valid) {
      throw createAuthCodedError(
        'auth/phone-required',
        parsedPhone.error || 'A valid 10-digit mobile number is required.'
      );
    }

    const isLegacy = Boolean(pendingGoogleRegistrationRef.current?.isLegacy);
    const { auth, firebaseAuth } = await loadFirebaseDeps();
    authFlowInFlightRef.current = true;
    try {
      await submitServerProfileRegistration(pendingUser, {
        phone: parsedPhone.e164,
        displayName: pendingUser.displayName || undefined,
        intent: isLegacy ? 'email' : 'google',
      });
      await pendingUser.getIdToken(true).catch(() => undefined);
      pendingGoogleUserRef.current = null;
      pendingGoogleRegistrationRef.current = null;
      setPendingGoogleRegistration(null);
      authFlowInFlightRef.current = false;
      applyAuthUserRef.current?.(pendingUser, { serverVerified: true });
      triggerWelcomeFeedbackDispatch(pendingUser, isLegacy ? 'login' : 'google');
    } catch (err) {
      if (!isLegacy) {
        await pendingUser.delete().catch(() => undefined);
        await firebaseAuth.signOut(auth).catch(() => undefined);
        pendingGoogleUserRef.current = null;
        pendingGoogleRegistrationRef.current = null;
        setPendingGoogleRegistration(null);
        authFlowInFlightRef.current = false;
        applyAuthUserRef.current?.(null);
      }
      throw err;
    }
  }, []);

  const cancelGoogleRegistration = useCallback(async () => {
    const pendingUser = pendingGoogleUserRef.current;
    const wasLegacy = Boolean(pendingGoogleRegistrationRef.current?.isLegacy);
    authFlowInFlightRef.current = true;
    verifiedSessionUidRef.current = null;
    pendingGoogleRegistrationRef.current = null;
    pendingOriginPathRef.current = null;
    setPendingGoogleRegistration(null);
    setFirebaseUser(null);
    setProfile(null);
    setServerAdminVerified(false);
    setTokenEmailVerified(false);
    clearCachedProfile(pendingUser?.uid);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage?.removeItem?.('eihouse_has_auth');
      } catch {
        // Ignore storage cleanup restrictions
      }
    }
    try {
      const { auth, firebaseAuth } = await loadFirebaseDeps();
      if (!wasLegacy && pendingUser) {
        await pendingUser.delete().catch(() => undefined);
      }
      await firebaseAuth.signOut(auth).catch(() => undefined);
    } catch {
      // Ignore cleanup failures
    } finally {
      pendingGoogleUserRef.current = null;
      authFlowInFlightRef.current = false;
      applyAuthUserRef.current?.(null);
    }
  }, []);

  cancelGoogleRegistrationRef.current = cancelGoogleRegistration;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePageHide = () => {
      if (pendingGoogleRegistrationRef.current) {
        clearCachedProfile(pendingGoogleUserRef.current?.uid);
        void cancelGoogleRegistrationRef.current?.();
      }
    };
    const handlePopState = () => {
      if (
        pendingGoogleRegistrationRef.current &&
        pendingOriginPathRef.current &&
        window.location.pathname !== pendingOriginPathRef.current
      ) {
        void cancelGoogleRegistrationRef.current?.();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const loginWithGoogle = useCallback(
    async (options?: {
      mode?: 'popup' | 'redirect';
      intent?: 'login' | 'register';
      phone?: string;
    }): Promise<GoogleLoginOutcome> => {
      setRedirectError(null);
      const intent = options?.intent === 'register' ? 'register' : 'login';
      let validatedPhone = '';
      if (options?.phone && options.phone.trim()) {
        const parsedPhone = normalizePhoneNumber(options.phone);
        if (!parsedPhone.valid) {
          throw createAuthCodedError(
            'auth/phone-required',
            parsedPhone.error || 'Please enter a valid 10-digit mobile number.'
          );
        }
        validatedPhone = parsedPhone.e164;
      }

      const { auth, firebaseAuth } = await loadFirebaseDeps();
      const provider = new firebaseAuth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const startGoogleRedirect = async (): Promise<GoogleLoginOutcome> => {
        persistSafeRedirectTarget();
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(AUTH_REDIRECT_FLAG_KEY, '1');
            sessionStorage.setItem(AUTH_GOOGLE_INTENT_KEY, intent);
            if (validatedPhone) {
              sessionStorage.setItem(AUTH_GOOGLE_PHONE_KEY, validatedPhone);
            } else {
              sessionStorage.removeItem(AUTH_GOOGLE_PHONE_KEY);
            }
          } catch {
            // Ignore
          }
        }
        await firebaseAuth.signInWithRedirect(
          auth,
          provider,
          firebaseAuth.browserPopupRedirectResolver
        );
        return 'redirecting';
      };

      if (options?.mode === 'redirect') {
        return startGoogleRedirect();
      }

      authFlowInFlightRef.current = true;
      try {
        const credential = await firebaseAuth.signInWithPopup(
          auth,
          provider,
          firebaseAuth.browserPopupRedirectResolver
        );

        try {
          const check = await checkGoogleAccountOnServer(credential.user, intent);

          if (check.needsPhoneBinding) {
            clearCachedProfile(credential.user.uid);
            if (validatedPhone) {
              await submitServerProfileRegistration(credential.user, {
                phone: validatedPhone,
                displayName: credential.user.displayName || undefined,
                intent: 'email',
              });
              pendingGoogleUserRef.current = null;
              pendingGoogleRegistrationRef.current = null;
              setPendingGoogleRegistration(null);
              authFlowInFlightRef.current = false;
              applyAuthUserRef.current?.(credential.user, { serverVerified: true });
              triggerWelcomeFeedbackDispatch(credential.user, 'google');
              return 'signed_in';
            }

            // Hold pending user while keeping firebaseUser=null until mandatory mobile is submitted
            beginPendingPhoneBinding(credential.user, true);
            return 'needs_phone';
          }

          if (check.registered) {
            pendingGoogleUserRef.current = null;
            pendingGoogleRegistrationRef.current = null;
            setPendingGoogleRegistration(null);
            authFlowInFlightRef.current = false;
            applyAuthUserRef.current?.(credential.user, { serverVerified: true });
            triggerWelcomeFeedbackDispatch(credential.user, 'google');
            return 'signed_in';
          }

          if (intent === 'register' && check.needsProfileCompletion) {
            if (validatedPhone) {
              await submitServerProfileRegistration(credential.user, {
                phone: validatedPhone,
                displayName: credential.user.displayName || undefined,
                intent: 'google',
              });
              pendingGoogleUserRef.current = null;
              pendingGoogleRegistrationRef.current = null;
              setPendingGoogleRegistration(null);
              authFlowInFlightRef.current = false;
              applyAuthUserRef.current?.(credential.user, { serverVerified: true });
              triggerWelcomeFeedbackDispatch(credential.user, 'google');
              return 'signed_in';
            }

            // Hold pending user while keeping firebaseUser=null until mandatory mobile is submitted
            beginPendingPhoneBinding(credential.user, false);
            return 'needs_phone';
          }

          throw createAuthCodedError(
            'auth/account-not-registered',
            'No account found for this Google email. Please create an account with your mobile number and email first.',
            { email: credential.user.email || undefined }
          );
        } catch (verifyErr) {
          // Server endpoints safely delete unprovisioned Auth users; client signs out cleanly without risking existing users on 500/403
          await firebaseAuth.signOut(auth).catch(() => undefined);
          pendingGoogleUserRef.current = null;
          pendingGoogleRegistrationRef.current = null;
          setPendingGoogleRegistration(null);
          authFlowInFlightRef.current = false;
          applyAuthUserRef.current?.(null);
          throw verifyErr;
        }
      } catch (popupError: unknown) {
        const code = (popupError as { code?: string })?.code || '';
        if (POPUP_FALLBACK_CODES.has(code)) {
          authFlowInFlightRef.current = false;
          console.info(`Google sign-in popup fallback triggered (${code}); switching to signInWithRedirect`);
          return startGoogleRedirect();
        }
        if (!pendingGoogleUserRef.current) {
          authFlowInFlightRef.current = false;
        }
        throw popupError;
      }
    },
    [beginPendingPhoneBinding]
  );

  const logout = useCallback(async () => {
    const { auth, firebaseAuth } = await loadFirebaseDeps();
    verifiedSessionUidRef.current = null;
    pendingGoogleUserRef.current = null;
    pendingGoogleRegistrationRef.current = null;
    setPendingGoogleRegistration(null);
    authFlowInFlightRef.current = false;
    try {
      sessionStorage.removeItem(AUTH_REDIRECT_FLAG_KEY);
      sessionStorage.removeItem(AUTH_GOOGLE_INTENT_KEY);
      sessionStorage.removeItem(AUTH_GOOGLE_PHONE_KEY);
    } catch {
      // Ignore
    }
    clearCachedProfile(firebaseUser?.uid);
    clearStoredRedirectTarget();
    await firebaseAuth.signOut(auth);
    setProfile(null);
    setServerAdminVerified(false);
    setTokenEmailVerified(false);
  }, [firebaseUser?.uid]);

  const resendVerificationEmail = useCallback(async () => {
    const { auth, firebaseAuth } = await loadFirebaseDeps();
    if (!auth.currentUser) {
      throw new Error('You must be signed in to verify your email.');
    }
    await firebaseAuth.sendEmailVerification(auth.currentUser);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { auth, firebaseAuth } = await loadFirebaseDeps();
    await firebaseAuth.sendPasswordResetEmail(auth, email.trim());
  }, []);

  const sendWelcomeFeedbackEmail = useCallback(async (options?: { force?: boolean }) => {
    if (!firebaseUser) {
      throw new Error('You must be signed in to send welcome feedback email.');
    }
    await triggerWelcomeFeedbackDispatch(firebaseUser, 'manual', options);
  }, [firebaseUser]);

  const refreshProfile = useCallback(async () => {
    const { auth, db, firebaseAuth, firebaseFirestore } = await loadFirebaseDeps();
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true).catch(() => undefined);
    const userDocRef = firebaseFirestore.doc(db, 'users', auth.currentUser.uid);
    const snap =
      typeof (firebaseFirestore as { getDocFromServer?: typeof firebaseFirestore.getDoc })
        .getDocFromServer === 'function'
        ? await (firebaseFirestore as { getDocFromServer: typeof firebaseFirestore.getDoc })
            .getDocFromServer(userDocRef)
            .catch(() => firebaseFirestore.getDoc(userDocRef))
        : await firebaseFirestore.getDoc(userDocRef);
    const data = snap.exists() ? snap.data() : null;
    if (!data || data.status === 'SUSPENDED' || !hasValidBoundPhone(data)) {
      verifiedSessionUidRef.current = null;
      clearCachedProfile(auth.currentUser.uid);
      setFirebaseUser(null);
      setProfile(null);
      await firebaseAuth.signOut(auth).catch(() => undefined);
      applyAuthUserRef.current?.(null);
      return;
    }
    applyAuthUserRef.current?.(auth.currentUser, { serverVerified: true });
    const updatedProfile: UserProfile = {
      uid: data.uid,
      email: data.email,
      phone: data.phone || '',
      phoneNormalized: data.phoneNormalized || '',
      username: data.username,
      displayName: data.displayName,
      avatar: data.avatar || '',
      bio: data.bio || '',
      website: data.website || '',
      role: data.role || 'USER',
      status: data.status || 'ACTIVE',
      createdAt: serializeTimestamp(data.createdAt),
      updatedAt: serializeTimestamp(data.updatedAt),
    };
    setFirebaseUser(auth.currentUser);
    setProfile(updatedProfile);
    setCachedProfile(auth.currentUser.uid, updatedProfile);
  }, []);

  useEffect(() => {
    if (isBootstrapAdmin && firebaseUser) {
      loadFirebaseDeps()
        .then(({ db, firebaseFirestore }) =>
          firebaseFirestore.setDoc(
            firebaseFirestore.doc(db, 'admins', firebaseUser.uid),
            {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              grantedAt: firebaseFirestore.serverTimestamp(),
            },
            { merge: true }
          )
        )
        .catch(() => undefined);
    }
  }, [isBootstrapAdmin, firebaseUser]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        isAdmin,
        isEditor,
        effectiveRole,
        redirectError,
        redirectErrorCode,
        redirectErrorEmail,
        clearRedirectError,
        pendingGoogleRegistration,
        completeGoogleRegistration,
        cancelGoogleRegistration,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        resendVerificationEmail,
        sendPasswordReset,
        refreshProfile,
        sendWelcomeFeedbackEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}
