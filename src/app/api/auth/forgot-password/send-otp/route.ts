import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { hashEmailKey, hashOtp, resolveEmailFromIdentifier } from '@/lib/auth-server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendEditorialEmail } from '@/modules/email/email-service';

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_BODY_BYTES = 4096;
const MAX_IDENTIFIER_LEN = 254;
const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_OTP_SENT_MESSAGE =
  'If an account matches this mobile number or email, a 6-digit OTP has been sent to the registered email address.';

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
    if (!identifier || identifier.length > MAX_IDENTIFIER_LEN) {
      return NextResponse.json(
        { error: 'Please enter a valid registered mobile number or email address.' },
        { status: 400 }
      );
    }

    if (identifier.includes('@') && !EMAIL_FORMAT_RE.test(identifier)) {
      return NextResponse.json(
        { error: 'Please enter a valid registered email address.' },
        { status: 400 }
      );
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();
    if (!adminDb || !adminAuth) {
      return NextResponse.json(
        {
          error: 'Server-side OTP service is temporarily unavailable. Direct email password reset link is available below.',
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
          message: GENERIC_OTP_SENT_MESSAGE,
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
        message: GENERIC_OTP_SENT_MESSAGE,
      });
    }

    const docId = hashEmailKey(email);

    // Per-account cooldown guard across rotating IPs without enumerating accounts
    const accountRate = await checkDistributedRateLimit(
      `send-otp-acct:${docId}`,
      4,
      15 * 60 * 1000
    );
    if (!accountRate.allowed) {
      return NextResponse.json({
        success: true,
        message: GENERIC_OTP_SENT_MESSAGE,
      });
    }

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
        message: GENERIC_OTP_SENT_MESSAGE,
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
      console.error('[auth/forgot-password/send-otp] Dispatch failed:', mailRes.reason || 'unknown');
      return NextResponse.json(
        { error: 'Unable to send OTP email right now. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: GENERIC_OTP_SENT_MESSAGE,
    });
  } catch (error) {
    console.error('Send password reset OTP error:', error instanceof Error ? error.name : 'Error');
    return NextResponse.json(
      { error: 'Unable to send password reset OTP right now.' },
      { status: 500 }
    );
  }
}
