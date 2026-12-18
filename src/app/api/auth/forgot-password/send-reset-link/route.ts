import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { resolveEmailFromIdentifier } from '@/lib/auth-server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendEditorialEmail } from '@/modules/email/email-service';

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
    const body = await request.json().catch(() => null);
    const identifier =
      typeof body?.email === 'string'
        ? body.email.trim()
        : typeof body?.identifier === 'string'
        ? body.identifier.trim()
        : '';

    if (!identifier) {
      return NextResponse.json(
        { error: 'Please enter your registered email address or mobile number.' },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    // If Firebase Admin credentials are not configured on localhost
    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        {
          error:
            'Firebase Admin credentials not configured in .env.local. Required keys: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, RESEND_API_KEY.',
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
          message:
            'If an account matches that identifier, a password reset link has been sent to the registered email address.',
        });
      }
    } else {
      const resolved = await resolveEmailFromIdentifier(adminDb, identifier);
      if ('error' in resolved) {
        if (resolved.status === 404) {
          return NextResponse.json({
            success: true,
            message:
              'If an account matches that identifier, a password reset link has been sent to the registered email address.',
          });
        }
        return NextResponse.json({ error: resolved.error }, { status: resolved.status });
      }
      targetEmail = resolved.email;
      displayName = resolved.displayName;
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
      return NextResponse.json(
        { error: mailRes.reason || 'Failed to dispatch password reset email. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        'If an account matches that identifier, a password reset link has been sent to the registered email address.',
    });
  } catch (error) {
    console.error('Password reset link generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to generate password reset link right now.' },
      { status: 500 }
    );
  }
}
