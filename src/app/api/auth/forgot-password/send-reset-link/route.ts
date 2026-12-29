import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { hashEmailKey, resolveEmailFromIdentifier } from '@/lib/auth-server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendEditorialEmail } from '@/modules/email/email-service';

const MAX_BODY_BYTES = 4096;
const MAX_IDENTIFIER_LEN = 254;
const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENERIC_SUCCESS_MESSAGE =
  'If an account matches that identifier, a password reset link has been sent to the registered email address.';

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `send-reset-link:${getClientIp(request)}`,
    8,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many password reset requests. Please wait a few minutes and try again.' },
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

    const identifier =
      typeof body?.email === 'string'
        ? body.email.trim()
        : typeof body?.identifier === 'string'
        ? body.identifier.trim()
        : '';

    if (!identifier || identifier.length > MAX_IDENTIFIER_LEN) {
      return NextResponse.json(
        { error: 'Please enter a valid registered email address or mobile number.' },
        { status: 400 }
      );
    }

    if (identifier.includes('@') && !EMAIL_FORMAT_RE.test(identifier)) {
      return NextResponse.json(
        { error: 'Please enter a valid registered email address.' },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    // If Firebase Admin credentials are not configured on localhost
    if (!adminAuth || !adminDb) {
      console.warn('[auth/forgot-password/send-reset-link] Admin SDK unavailable; signaling client fallback.');
      return NextResponse.json(
        {
          error: 'Password reset service is temporarily unavailable.',
          missingEnv: true,
          fallbackToClientLink: true,
        },
        { status: 503 }
      );
    }

    // Resolve email if user entered mobile or email
    let targetEmail = identifier;
    let displayName = 'Engineer';

    if (identifier.includes('@')) {
      targetEmail = identifier.toLowerCase();
      try {
        const userRecord = await adminAuth.getUserByEmail(targetEmail);
        displayName = userRecord.displayName || targetEmail.split('@')[0];
      } catch {
        return NextResponse.json({
          success: true,
          message: GENERIC_SUCCESS_MESSAGE,
        });
      }
    } else {
      const resolved = await resolveEmailFromIdentifier(adminDb, identifier);
      if ('error' in resolved) {
        if (resolved.status === 404) {
          return NextResponse.json({
            success: true,
            message: GENERIC_SUCCESS_MESSAGE,
          });
        }
        return NextResponse.json({ error: resolved.error }, { status: resolved.status });
      }
      targetEmail = resolved.email;
      displayName = resolved.displayName;
    }

    // Per-account cooldown across rotating IPs without leaking account existence
    const accountRate = await checkDistributedRateLimit(
      `send-reset-link-acct:${hashEmailKey(targetEmail)}`,
      3,
      15 * 60 * 1000
    );
    if (!accountRate.allowed) {
      return NextResponse.json({
        success: true,
        message: GENERIC_SUCCESS_MESSAGE,
      });
    }

    // Generate single-use password reset link securely via Admin SDK
    const resetLink = await adminAuth.generatePasswordResetLink(targetEmail);

    // Dispatch branded EI House email template via Resend
    const mailRes = await sendEditorialEmail({
      to: targetEmail,
      event: 'PASSWORD_RESET_LINK',
      recipientName: displayName,
      resetLink,
      fromAccount: 'info',
    });

    if (!mailRes.sent) {
      console.error('[auth/forgot-password/send-reset-link] Dispatch failed:', mailRes.reason || 'unknown');
      return NextResponse.json(
        { error: 'Unable to dispatch password reset email right now. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: GENERIC_SUCCESS_MESSAGE,
    });
  } catch (error) {
    console.error('Password reset link generation error:', error instanceof Error ? error.name : 'Error');
    return NextResponse.json(
      { error: 'Unable to generate password reset link right now. Please try again.' },
      { status: 500 }
    );
  }
}
