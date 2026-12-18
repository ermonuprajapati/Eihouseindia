'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Cpu,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleIcon } from '@/components/icons/GoogleIcon';
import { captureReturnUrl, useOptionalAuth } from '@/modules/auth/auth-context';
import { mapAuthError } from '@/lib/auth-errors';
import { normalizePhoneNumber } from '@/lib/phone';
import { buildAuthHref } from '@/lib/redirect';

interface LabAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess?: () => void;
  actionLabel?: string;
}

export function LabAuthModal({
  open,
  onClose,
  onAuthSuccess,
  actionLabel = 'edit, wire, and save circuits',
}: LabAuthModalProps) {
  const auth = useOptionalAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleUnregistered, setGoogleUnregistered] = useState(false);
  const [googlePasswordConflict, setGooglePasswordConflict] = useState(false);
  const [googleSuggestedEmail, setGoogleSuggestedEmail] = useState('');
  const [registerConflict, setRegisterConflict] = useState<{
    message: string;
    identifier: string;
  } | null>(null);
  const dismissingRef = useRef(false);

  useEffect(() => {
    if (!auth?.redirectError) return;
    const isPasswordConflict = auth.redirectErrorCode === 'auth/email-registered-with-password';
    const isNotRegistered =
      !isPasswordConflict &&
      (auth.redirectErrorCode === 'auth/account-not-registered' ||
        auth.redirectError.toLowerCase().includes('create an account'));
    setGooglePasswordConflict(isPasswordConflict);
    setGoogleUnregistered(isNotRegistered);
    if (isNotRegistered && auth.redirectErrorEmail) {
      setGoogleSuggestedEmail(auth.redirectErrorEmail);
    }
    if (isPasswordConflict) {
      setMode('login');
      if (auth.redirectErrorEmail) {
        setIdentifier(auth.redirectErrorEmail);
      }
    }
    setGoogleError(auth.redirectError);
    toast.error(auth.redirectError);
    auth.clearRedirectError?.();
  }, [auth?.redirectError, auth?.redirectErrorCode, auth?.redirectErrorEmail, auth]);

  const forgotPasswordHref = (() => {
    if (typeof window === 'undefined') return '/auth/forgot-password';
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    return buildAuthHref('/auth/forgot-password', currentUrl);
  })();

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      toast.error('Authentication service is initializing. Please try again.');
      return;
    }
    if (!identifier.trim()) {
      toast.error('Please enter your mobile number or email.');
      return;
    }
    setSubmitting(true);
    try {
      const outcome = await auth.loginWithEmail(identifier, password);
      if (outcome === 'needs_phone') {
        toast.info('Please link a 10-digit mobile number to continue inside Engineering Lab.');
        return;
      }
      toast.success('Signed in! Continuing inside Engineering Lab.');
      (onAuthSuccess || onClose)();
    } catch (error) {
      toast.error(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      toast.error('Authentication service is initializing. Please try again.');
      return;
    }
    const parsedPhone = normalizePhoneNumber(phone);
    if (!parsedPhone.valid) {
      toast.error(parsedPhone.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    setRegisterConflict(null);
    try {
      await auth.registerWithEmail({
        phone: parsedPhone.e164,
        email: cleanEmail,
        password,
      });
      toast.success('Account created! You can now build and save in Engineering Lab.');
      (onAuthSuccess || onClose)();
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const msg = mapAuthError(error);
      if (
        code === 'auth/phone-already-in-use' ||
        code === 'auth/email-already-in-use' ||
        msg.toLowerCase().includes('already exists')
      ) {
        const isPhoneConflict =
          code === 'auth/phone-already-in-use' ||
          msg.toLowerCase().includes('mobile') ||
          msg.toLowerCase().includes('phone');
        setRegisterConflict({
          message: msg,
          identifier: isPhoneConflict ? parsedPhone.normalized : cleanEmail,
        });
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async (googleMode: 'popup' | 'redirect' = 'popup') => {
    if (!auth) {
      toast.error('Authentication service is initializing. Please try again.');
      return;
    }

    let validatedPhone: string | undefined;
    if (mode === 'register' && phone.trim()) {
      const parsedPhone = normalizePhoneNumber(phone);
      if (!parsedPhone.valid) {
        toast.error(parsedPhone.error || 'Please enter a valid 10-digit mobile number.');
        return;
      }
      validatedPhone = parsedPhone.e164;
    }

    setSubmitting(true);
    setGoogleError(null);
    setGooglePasswordConflict(false);
    setGoogleUnregistered(false);
    setGoogleSuggestedEmail('');
    setRegisterConflict(null);
    captureReturnUrl();
    try {
      const outcome = await auth.loginWithGoogle(
        validatedPhone
          ? { mode: googleMode, intent: mode, phone: validatedPhone }
          : { mode: googleMode, intent: mode }
      );
      if (outcome === 'redirecting') {
        return;
      }
      if (outcome === 'needs_phone') {
        toast.info('Please enter your 10-digit mobile number to finish creating your account.');
        return;
      }
      toast.success('Signed in with Google! Continuing inside Engineering Lab.');
      (onAuthSuccess || onClose)();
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
      if (isNotRegistered && codedErr?.email) {
        setGoogleSuggestedEmail(codedErr.email);
      }
      if (isPasswordConflict) {
        setMode('login');
        if (codedErr?.email) {
          setIdentifier(codedErr.email);
        }
        setGoogleError(msg);
      } else if (
        mode === 'register' &&
        (code === 'auth/phone-already-in-use' ||
          code === 'auth/email-already-in-use' ||
          msg.toLowerCase().includes('already registered') ||
          msg.toLowerCase().includes('already exists'))
      ) {
        const isPhoneConflict =
          code === 'auth/phone-already-in-use' ||
          msg.toLowerCase().includes('mobile') ||
          msg.toLowerCase().includes('phone');
        setRegisterConflict({
          message: msg,
          identifier: isPhoneConflict && validatedPhone ? normalizePhoneNumber(validatedPhone).normalized : codedErr?.email || '',
        });
        setGoogleError(null);
      } else {
        setGoogleError(msg);
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteGooglePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.completeGoogleRegistration) return;
    const parsedPhone = normalizePhoneNumber(googlePhone);
    if (!parsedPhone.valid) {
      toast.error(parsedPhone.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    setGoogleError(null);
    const wasLegacy = Boolean(auth.pendingGoogleRegistration?.isLegacy);
    try {
      await auth.completeGoogleRegistration(parsedPhone.e164);
      toast.success(
        wasLegacy
          ? 'Mobile number linked! Continuing inside Engineering Lab.'
          : 'Account created! Continuing inside Engineering Lab.'
      );
      (onAuthSuccess || onClose)();
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const msg = mapAuthError(error);
      if (
        code === 'auth/phone-already-in-use' ||
        code === 'auth/email-already-in-use' ||
        msg.toLowerCase().includes('already registered') ||
        msg.toLowerCase().includes('already exists')
      ) {
        const isPhoneConflict =
          code === 'auth/phone-already-in-use' ||
          msg.toLowerCase().includes('mobile') ||
          msg.toLowerCase().includes('phone');
        setRegisterConflict({
          message: msg,
          identifier: isPhoneConflict
            ? parsedPhone.normalized
            : auth.pendingGoogleRegistration?.email || '',
        });
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!open && auth?.pendingGoogleRegistration) {
      void auth.cancelGoogleRegistration?.();
    }
  }, [open, auth]);

  const handleDismiss = async () => {
    if (dismissingRef.current) return;
    dismissingRef.current = true;
    setGoogleError(null);
    setGooglePasswordConflict(false);
    setGoogleUnregistered(false);
    setGoogleSuggestedEmail('');
    setGooglePhone('');
    setPassword('');
    setRegisterConflict(null);
    setSubmitting(true);
    try {
      if (typeof window !== 'undefined') {
        try {
          window.localStorage?.removeItem?.('eihouse_has_auth');
          if (auth?.pendingGoogleRegistration || !auth?.firebaseUser) {
            Object.keys(window.localStorage || {}).forEach((k) => {
              if (k.startsWith('eihouse_profile_')) window.localStorage.removeItem(k);
            });
          }
        } catch {
          // Ignore storage errors
        }
      }
      if (auth?.pendingGoogleRegistration) {
        await auth.cancelGoogleRegistration?.();
      }
      onClose();
    } finally {
      setSubmitting(false);
      dismissingRef.current = false;
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? void handleDismiss() : undefined)}>
      <DialogContent className="max-w-md border-slate-700/80 bg-[#0B1528] text-slate-100 shadow-2xl p-6 sm:p-7">
        <DialogHeader className="space-y-2 text-left">
          <div className="inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#172D4D] text-[#60A5FA] border border-blue-500/30">
            <Sparkles className="h-3 w-3 text-[#F59E0B]" />
            <span>EI HOUSE Engineering Lab</span>
          </div>
          <DialogTitle className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="h-5 w-5 text-emerald-400 shrink-0" />
            <span>Sign in to {actionLabel}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-300 leading-relaxed">
            Explore mode is free for viewing and simulating circuits. Sign in with your EI House account to modify schematics, wire boards, flash firmware, or save projects without losing your current workspace.
          </DialogDescription>
        </DialogHeader>

        {/* Mode Switcher */}
        {!auth?.pendingGoogleRegistration && (
          <div
            role="tablist"
            aria-label="Engineering Lab authentication mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setGoogleError(null);
                setGoogleUnregistered(false);
                setRegisterConflict(null);
              }}
              className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setGoogleError(null);
                setGoogleUnregistered(false);
                setRegisterConflict(null);
              }}
              className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Free Account
            </button>
          </div>
        )}

        {auth?.pendingGoogleRegistration ? (
          <form onSubmit={handleCompleteGooglePhone} className="space-y-3">
            <div className="rounded-lg border border-blue-500/30 bg-blue-950/40 p-2.5 text-xs text-slate-200 space-y-1">
              <p className="font-semibold text-white">
                Complete registration for {auth.pendingGoogleRegistration.email}
              </p>
              <p className="text-[11px] text-slate-300">
                Enter your 10-digit mobile number to link it with your EI HOUSE account.
              </p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="lab-google-complete-phone" className="text-xs text-slate-300">
                Mobile Number
              </Label>
              <div className="relative flex items-center">
                <span className="absolute left-3 flex items-center gap-1 text-xs font-semibold text-slate-400 select-none">
                  <Phone className="h-3.5 w-3.5" />
                  +91
                </span>
                <Input
                  id="lab-google-complete-phone"
                  type="tel"
                  inputMode="numeric"
                  value={googlePhone}
                  onChange={(e) => setGooglePhone(e.target.value)}
                  placeholder="9876543210"
                  className="pl-14 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  autoComplete="tel"
                  required
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
            >
              {submitting ? 'Completing setup...' : 'Complete Account & Continue'}
            </Button>
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setGooglePhone('');
                setGoogleError(null);
                setRegisterConflict(null);
                setSubmitting(true);
                try {
                  await auth.cancelGoogleRegistration?.();
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full text-center text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Cancel &amp; go back
            </button>
          </form>
        ) : mode === 'login' ? (
          <form onSubmit={handleEmailLogin} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="lab-auth-identifier" className="text-xs text-slate-300">
                Mobile Number or Email
              </Label>
              <div className="relative">
                <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="lab-auth-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="9876543210 or you@example.com"
                  className="pl-9 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="lab-auth-password" className="text-xs text-slate-300">
                  Password
                </Label>
                <Link
                  href={forgotPasswordHref}
                  onClick={() => captureReturnUrl()}
                  className="text-[11px] font-medium text-[#60A5FA] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="lab-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-9 pr-10 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In & Continue in Lab'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleEmailRegister} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="lab-reg-phone" className="text-xs text-slate-300">
                Mobile Number
              </Label>
              <div className="relative flex items-center">
                <span className="absolute left-3 flex items-center gap-1 text-xs font-semibold text-slate-400 select-none">
                  <Phone className="h-3.5 w-3.5" />
                  +91
                </span>
                <Input
                  id="lab-reg-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="pl-14 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  autoComplete="tel"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="lab-reg-email" className="text-xs text-slate-300">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="lab-reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-9 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="lab-reg-password" className="text-xs text-slate-300">
                Create Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  id="lab-reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="pl-9 pr-10 bg-slate-950/80 border-slate-700 text-white placeholder:text-slate-500"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {registerConflict && (
              <div
                role="alert"
                className="rounded-lg border border-amber-500/40 bg-amber-950/40 p-2.5 text-xs text-amber-100 space-y-1.5"
              >
                <p>{registerConflict.message}</p>
                <button
                  type="button"
                  onClick={() => {
                    setIdentifier(registerConflict.identifier);
                    setRegisterConflict(null);
                    setMode('login');
                  }}
                  className="font-semibold text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Sign in with this account instead &rarr;
                </button>
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Create Account & Continue'}
            </Button>
          </form>
        )}

        {!auth?.pendingGoogleRegistration && (
          <>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-[#0B1528] px-2 text-slate-400">Or continue with</span>
              </div>
            </div>

            {googleError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-200 space-y-1.5"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                  <span>{googleError}</span>
                </div>
                {googleUnregistered ? (
                  <div className="space-y-1">
                    <p className="text-[11px] text-red-100">
                      No account found. Create an account with your Mobile Number &amp; Email first.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (googleSuggestedEmail) {
                          setEmail(googleSuggestedEmail);
                        }
                        setMode('register');
                        setGoogleError(null);
                        setGoogleUnregistered(false);
                        setGoogleSuggestedEmail('');
                      }}
                      className="font-semibold text-emerald-400 hover:underline cursor-pointer"
                    >
                      Create Free Account first &rarr;
                    </button>
                  </div>
                ) : googlePasswordConflict ? (
                  <p className="text-[11px] text-amber-200">
                    Enter your registered password above to continue.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleGoogle('redirect')}
                    disabled={submitting}
                    className="font-semibold text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Try Google Sign-In via full-page redirect instead
                  </button>
                )}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => void handleGoogle('popup')}
              className="w-full h-10 border-slate-700 bg-slate-900/70 hover:bg-slate-800 text-slate-100 font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <GoogleIcon className="h-4 w-4 shrink-0" />
              <span>Continue with Google</span>
            </Button>
          </>
        )}

        <button
          type="button"
          onClick={() => void handleDismiss()}
          className="w-full text-center text-[11px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          Continue exploring in Read-Only Mode
        </button>
      </DialogContent>
    </Dialog>
  );
}
