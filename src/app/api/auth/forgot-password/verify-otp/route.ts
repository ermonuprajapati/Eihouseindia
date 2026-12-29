import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { hashEmailKey, hashOtp, maskEmail, resolveEmailFromIdentifier } from '@/lib/auth-server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';

const MAX_ATTEMPTS = 5;
const MAX_BODY_BYTES = 4096;
const MAX_IDENTIFIER_LEN = 254;
const MAX_PASSWORD_LEN = 200;
const UNIFIED_INVALID_OTP_ERROR =
  'Invalid or expired verification code. Please check the code or request a new OTP.';

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `verify-otp:${getClientIp(request)}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many verification attempts. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Request payload is too large.' }, { status: 413 });
    }

    let body: Record<string, unknown> | null = null;
    try {
      const parsed = rawBody ? JSON.parse(rawBody) : null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      body = null;
    }

    const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
    const otp = typeof body?.otp === 'string' ? body.otp.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!identifier || identifier.length > MAX_IDENTIFIER_LEN) {
      return NextResponse.json(
        { error: 'Please enter a valid registered email address or mobile number.' },
        { status: 400 }
      );
    }
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json({ error: 'Please enter the 6-digit OTP.' }, { status: 400 });
    }
    if (newPassword.length < 8 || newPassword.length > MAX_PASSWORD_LEN) {
      return NextResponse.json(
        { error: 'New password must be between 8 and 200 characters long.' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    if (!adminDb || !adminAuth) {
      return NextResponse.json(
        { error: 'Password reset service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const resolved = await resolveEmailFromIdentifier(adminDb, identifier);
    if ('error' in resolved) {
      if (resolved.status === 404) {
        return NextResponse.json(
          { error: UNIFIED_INVALID_OTP_ERROR },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const { email } = resolved;
    const docId = hashEmailKey(email);
    const otpRef = adminDb.collection('passwordResetOtps').doc(docId);

    const txOutcome = await adminDb.runTransaction(
      async (
        tx
      ): Promise<
        | { ok: true }
        | { ok: false; status: number; error: string }
      > => {
        const snap = await tx.get(otpRef);
        if (!snap.exists) {
          return {
            ok: false,
            status: 400,
            error: UNIFIED_INVALID_OTP_ERROR,
          };
        }

        const data = snap.data() as {
          otpHash: string;
          expiresAt: number;
          attempts: number;
        };

        if (Date.now() > data.expiresAt) {
          tx.delete(otpRef);
          return {
            ok: false,
            status: 400,
            error: UNIFIED_INVALID_OTP_ERROR,
          };
        }

        if ((data.attempts || 0) >= MAX_ATTEMPTS) {
          tx.delete(otpRef);
          return {
            ok: false,
            status: 400,
            error: UNIFIED_INVALID_OTP_ERROR,
          };
        }

        const expectedBuf = Buffer.from(data.otpHash, 'hex');
        const actualBuf = Buffer.from(hashOtp(otp, email), 'hex');
        const isMatch =
          expectedBuf.length === actualBuf.length &&
          crypto.timingSafeEqual(expectedBuf, actualBuf);

        if (!isMatch) {
          const nextAttempts = (data.attempts || 0) + 1;
          if (nextAttempts >= MAX_ATTEMPTS) {
            tx.delete(otpRef);
          } else {
            tx.update(otpRef, { attempts: nextAttempts });
          }
          return {
            ok: false,
            status: 400,
            error: UNIFIED_INVALID_OTP_ERROR,
          };
        }

        // Single-use guarantee: consume OTP inside the same transaction
        tx.delete(otpRef);
        return { ok: true };
      }
    );

    if (!txOutcome.ok) {
      return NextResponse.json({ error: txOutcome.error }, { status: txOutcome.status });
    }

    // Update user password in Firebase Auth and revoke existing refresh tokens
    const userRecord = await adminAuth.getUserByEmail(email);
    await adminAuth.updateUser(userRecord.uid, { password: newPassword });
    await adminAuth.revokeRefreshTokens(userRecord.uid).catch(() => undefined);

    return NextResponse.json({
      success: true,
      maskedEmail: maskEmail(email),
      message: 'Password updated successfully! You can now sign in with your new password.',
    });
  } catch (error) {
    console.error('Verify password reset OTP error:', error instanceof Error ? error.name : 'Error');
    return NextResponse.json(
      { error: 'Failed to reset password. Please try again.' },
      { status: 500 }
    );
  }
}
