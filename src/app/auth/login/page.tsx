'use client';

import React, { Suspense, useCallback, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, Phone, UserCheck, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  captureReturnUrl,
  clearStoredRedirectTarget,
  peekStoredRedirectTarget,
  useAuth,
} from '@/modules/auth/auth-context';
import { mapAuthError } from '@/lib/auth-errors';
import { normalizePhoneNumber } from '@/lib/phone';
import { buildAuthHref, getSafeReferrerReturnUrl, sanitizeReturnUrl } from '@/lib/redirect';
import { GoogleIcon } from '@/components/icons/GoogleIcon';

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    firebaseUser,
    redirectError,
    redirectErrorCode,
    redirectErrorEmail,
    clearRedirectError,
    pendingGoogleRegistration,
    completeGoogleRegistration,
    cancelGoogleRegistration,
    loginWithEmail,
    loginWithGoogle,
  } = useAuth();
  const rawRedirectParam = searchParams?.get('redirect') ?? null;
  const queryRedirect = sanitizeReturnUrl(rawRedirectParam, '');
  const hasUnsafeExplicitQuery = Boolean(
    rawRedirectParam && rawRedirectParam.trim().length > 0 && !queryRedirect
  );
  const linkReturnPath = hasUnsafeExplicitQuery
    ? ''
    : queryRedirect || peekStoredRedirectTarget('');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [bindingPhone, setBindingPhone] = useState('');
  const [phoneBindError, setPhoneBindError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const [googleUnregistered, setGoogleUnregistered] = useState(false);
  const [googleUnregisteredEmail, setGoogleUnregisteredEmail] = useState('');
  const [googlePasswordConflict, setGooglePasswordConflict] = useState(false);
  const hasRedirectedRef = useRef(false);
  const resolvedTargetRef = useRef<string | null>(
    hasUnsafeExplicitQuery ? '/' : linkReturnPath || null
  );
  const pendingBindingActiveRef = useRef(false);
  const cancelGoogleRef = useRef(cancelGoogleRegistration);

  pendingBindingActiveRef.current = Boolean(pendingGoogleRegistration);
  cancelGoogleRef.current = cancelGoogleRegistration;

  useEffect(() => {
    return () => {
      if (pendingBindingActiveRef.current && !hasRedirectedRef.current) {
        void cancelGoogleRef.current?.();
      }
    };
  }, []);

  const resolveFinalDestination = useCallback(() => {
    if (hasUnsafeExplicitQuery) return '/';
    return (
      queryRedirect ||
      resolvedTargetRef.current ||
      peekStoredRedirectTarget('') ||
      getSafeReferrerReturnUrl() ||
      '/'
    );
  }, [hasUnsafeExplicitQuery, queryRedirect]);

  const commitPostAuthRedirect = useCallback(
    (method: 'push' | 'replace' = 'replace') => {
      if (hasRedirectedRef.current) return;
      hasRedirectedRef.current = true;
      const finalRedirect = resolveFinalDestination();
      resolvedTargetRef.current = finalRedirect;
      clearStoredRedirectTarget();
      if (method === 'push') {
        router.push(finalRedirect);
      } else {
        router.replace(finalRedirect);
      }
    },
    [resolveFinalDestination, router]
  );

  useEffect(() => {
    if (queryRedirect) {
      captureReturnUrl(queryRedirect);
      resolvedTargetRef.current = queryRedirect;
    } else if (!hasUnsafeExplicitQuery) {
      const stored = peekStoredRedirectTarget('');
      if (stored) {
        resolvedTargetRef.current = stored;
      }
    }
    const prefill = searchParams?.get('identifier');
    if (prefill) setIdentifier(prefill);
  }, [hasUnsafeExplicitQuery, queryRedirect, searchParams]);

  useEffect(() => {
    if (redirectError) {
      const isPasswordConflict = redirectErrorCode === 'auth/email-registered-with-password';
      const isNotRegistered =
        !isPasswordConflict &&
        (redirectErrorCode === 'auth/account-not-registered' ||
          redirectError.toLowerCase().includes('create an account'));
      setGooglePasswordConflict(isPasswordConflict);
      setGoogleUnregistered(isNotRegistered);
      setGoogleUnregisteredEmail(isNotRegistered && redirectErrorEmail ? redirectErrorEmail : '');
      if (isPasswordConflict && redirectErrorEmail) {
        setIdentifier(redirectErrorEmail);
      }
      setGoogleAuthError(redirectError);
      toast.error(redirectError);
      clearRedirectError?.();
    }
  }, [redirectError, redirectErrorCode, redirectErrorEmail, clearRedirectError]);

  useEffect(() => {
    if (firebaseUser && !pendingGoogleRegistration) {
      commitPostAuthRedirect('replace');
    }
  }, [firebaseUser, pendingGoogleRegistration, commitPostAuthRedirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Please enter your mobile number or email.');
      return;
    }
    setSubmitting(true);
    setPhoneBindError(null);
    try {
      const outcome = await loginWithEmail(identifier, password);
      if (outcome === 'needs_phone') {
        toast.info('Please link a 10-digit mobile number to complete sign-in.');
        return;
      }
      toast.success('Signed in to EIHOUSE INDIA.');
      commitPostAuthRedirect('push');
    } catch (error) {
      toast.error(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async (mode: 'popup' | 'redirect' = 'popup') => {
    setSubmitting(true);
    setGoogleAuthError(null);
    setGooglePasswordConflict(false);
    setGoogleUnregistered(false);
    setGoogleUnregisteredEmail('');
    clearRedirectError?.();
    try {
      const outcome = await loginWithGoogle({ mode });
      if (outcome === 'redirecting') {
        return;
      }
      if (outcome === 'needs_phone') {
        toast.info('Please link a 10-digit mobile number to complete sign-in.');
        return;
      }
      toast.success('Signed in with Google.');
      commitPostAuthRedirect('push');
    } catch (error) {
      const codedErr = error as { code?: string; email?: string };
      const code = codedErr?.code || '';
      const msg = mapAuthError(error);
      const isPasswordConflict = code === 'auth/email-registered-with-password';
      const isNotRegistered =
        !isPasswordConflict &&
        (code === 'auth/account-not-registered' ||
          msg.toLowerCase().includes('create an account'));
      setGooglePasswordConflict(isPasswordConflict);
      setGoogleUnregistered(isNotRegistered);
      setGoogleUnregisteredEmail(isNotRegistered && codedErr?.email ? codedErr.email : '');
      if (isPasswordConflict && codedErr?.email) {
        setIdentifier(codedErr.email);
      }
      setGoogleAuthError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompletePhoneBinding = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPhone = normalizePhoneNumber(bindingPhone);
    if (!parsedPhone.valid) {
      const errMsg = parsedPhone.error || 'Please enter a valid 10-digit mobile number.';
      setPhoneBindError(errMsg);
      toast.error(errMsg);
      return;
    }
    if (!completeGoogleRegistration) {
      toast.error('Mobile verification helper is unavailable.');
      return;
    }

    setSubmitting(true);
    setPhoneBindError(null);
    try {
      await completeGoogleRegistration(parsedPhone.e164);
      toast.success('Mobile number linked! Signed in to EIHOUSE INDIA.');
      commitPostAuthRedirect('push');
    } catch (error) {
      const msg = mapAuthError(error);
      setPhoneBindError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const registerFromGoogleHref = (() => {
    const base = buildAuthHref('/auth/register', linkReturnPath);
    if (!googleUnregisteredEmail) return base;
    const joiner = base.includes('?') ? '&' : '?';
    return `${base}${joiner}email=${encodeURIComponent(googleUnregisteredEmail)}`;
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-3 text-center">
            <Link href="/" className="inline-block">
              <Image
                src="/images/logo.png"
                alt="EIHOUSE INDIA Logo"
                width={56}
                height={56}
                className="mx-auto h-14 w-14 object-contain rounded"
                priority
              />
            </Link>
            <h1 className="font-display text-2xl font-semibold text-[#0B1528]">
              Sign In to EIHOUSE INDIA
            </h1>
            <p className="text-sm text-slate-600">
              Sign in with your mobile number or email to access your projects, courses, and dashboard.
            </p>
          </div>

          {pendingGoogleRegistration ? (
            <form onSubmit={handleCompletePhoneBinding} className="space-y-4">
              <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-[#0B1528]">
                  Link a mobile number for {pendingGoogleRegistration.email}
                </p>
                <p>
                  All EIHOUSE INDIA accounts require a unique 10-digit mobile number for security and unified sign-in.
                </p>
              </div>
              {phoneBindError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{phoneBindError}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="login-bind-phone" className="text-slate-700 font-medium">
                  Mobile Number
                </Label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 flex items-center gap-1 text-xs font-semibold text-slate-500 select-none">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    +91
                  </span>
                  <Input
                    id="login-bind-phone"
                    type="tel"
                    inputMode="numeric"
                    value={bindingPhone}
                    onChange={(e) => setBindingPhone(e.target.value)}
                    placeholder="9876543210"
                    className="pl-14"
                    autoComplete="tel"
                    required
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" className="w-full h-10 font-semibold" disabled={submitting}>
                {submitting ? 'Linking mobile number...' : 'Verify Mobile & Sign In'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-9 text-xs"
                disabled={submitting}
                onClick={async () => {
                  setPhoneBindError(null);
                  setBindingPhone('');
                  setSubmitting(true);
                  try {
                    await cancelGoogleRegistration?.();
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                Cancel &amp; Use a Different Account
              </Button>
            </form>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-identifier" className="text-slate-700 font-medium">
                Mobile Number or Email
              </Label>
              <div className="relative">
                <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="9876543210 or you@example.com"
                  className="pl-9"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password" className="text-slate-700 font-medium">
                  Password
                </Label>
                <Link
                  href={buildAuthHref('/auth/forgot-password', linkReturnPath)}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-9 pr-10"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full h-10 font-semibold" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-500">Or continue with</span>
            </div>
          </div>

          {googleAuthError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <span>{googleAuthError}</span>
              </div>
              {googleUnregistered ? (
                <div className="space-y-1">
                  <p className="font-medium text-red-900">
                    No account found. Create an account with your Mobile Number &amp; Email first.
                  </p>
                  <Link
                    href={registerFromGoogleHref}
                    className="inline-block font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Create your account first &rarr;
                  </Link>
                </div>
              ) : googlePasswordConflict ? (
                <p className="text-[11px] font-medium text-red-900">
                  Enter your password above to sign in with this registered account.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleGoogle('redirect')}
                  disabled={submitting}
                  className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Try Google Sign-In via full-page redirect instead
                </button>
              )}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            className="w-full h-10 font-medium flex items-center justify-center gap-2.5"
            onClick={() => void handleGoogle('popup')}
            disabled={submitting}
          >
            <GoogleIcon className="h-4 w-4 shrink-0" />
            <span>Continue with Google</span>
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => void handleGoogle('redirect')}
              disabled={submitting}
              className="text-xs font-medium text-slate-500 hover:text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Popup blocked or did not complete? Sign in with Google redirect
            </button>
          </div>
            </>
          )}

          <p className="text-center text-sm text-slate-600">
            New here?{' '}
            <Link
              href={buildAuthHref('/auth/register', linkReturnPath)}
              className="font-medium text-[#1D4ED8] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAFBFD]" />}>
      <LoginPageContent />
    </Suspense>
  );
}
