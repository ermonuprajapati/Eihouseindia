import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { hashEmailKey, hashOtp, resolveEmailFromIdentifier } from '@/lib/auth-server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendEditorialEmail } from '@/modules/email/email-service';

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `send-otp:${getClientIp(request)}`,
    8,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many OTP requests. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const body = await request.json().catch(() => null);
    const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    if (!adminDb || !adminAuth) {
      return NextResponse.json(
        {
          error: 'Server-side OTP service is not configured on this server. Direct email password reset link is available below.',
          fallbackToClientLink: true,
        },
        { status: 503 }
      );
    }

    const resolved = await resolveEmailFromIdentifier(adminDb, identifier);
    if ('error' in resolved) {
      if (resolved.status === 404) {
        return NextResponse.json({
          success: true,
          message:
            'If an account matches this mobile number or email, a 6-digit OTP has been sent to the registered email address.',
        });
      }
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const { email, displayName } = resolved;

    // Verify user actually exists in Firebase Auth
    try {
      await adminAuth.getUserByEmail(email);
    } catch {
      return NextResponse.json({
        success: true,
        message:
          'If an account matches this mobile number or email, a 6-digit OTP has been sent to the registered email address.',
      });
    }

    const docId = hashEmailKey(email);
    const otpRef = adminDb.collection('passwordResetOtps').doc(docId);
    const otpCode = crypto.randomInt(100000, 999999).toString();
    const now = Date.now();

    const reserved = await adminDb.runTransaction(async (tx) => {
      const existingSnap = await tx.get(otpRef);
      if (existingSnap.exists) {
        const existingData = existingSnap.data();
        const lastSentAt = typeof existingData?.createdAt === 'number' ? existingData.createdAt : 0;
        if (now - lastSentAt < RESEND_COOLDOWN_MS) {
          return false;
        }
      }
      tx.set(otpRef, {
        email,
        otpHash: hashOtp(otpCode, email),
        expiresAt: now + OTP_EXPIRY_MS,
        attempts: 0,
        createdAt: now,
      });
      return true;
    });

    if (!reserved) {
      return NextResponse.json({
        success: true,
        message:
          'If an account matches this mobile number or email, a 6-digit OTP has been sent to the registered email address.',
      });
    }

    const mailRes = await sendEditorialEmail({
      to: email,
      event: 'PASSWORD_RESET_OTP',
      recipientName: displayName,
      otpCode,
      fromAccount: 'info',
    });

    if (!mailRes.sent) {
      return NextResponse.json(
        { error: mailRes.reason || 'Failed to send OTP email. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        'If an account matches this mobile number or email, a 6-digit OTP has been sent to the registered email address.',
    });
  } catch (error) {
    console.error('Send password reset OTP error:', error);
    return NextResponse.json(
      { error: 'Unable to send password reset OTP right now.' },
      { status: 500 }
    );
  }
}
