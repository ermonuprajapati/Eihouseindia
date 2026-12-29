import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';
import { sendEditorialEmail } from '@/modules/email/email-service';

const welcomeFeedbackSchema = z.object({
  email: z.string().email(),
  displayName: z.string().min(1).max(100).optional(),
  uid: z.string().min(1).max(128).optional(),
  trigger: z.enum(['login', 'register', 'google', 'manual']).default('login'),
  feedbackUrl: z.string().url().optional(),
  force: z.boolean().optional(),
  isLocalhost: z.boolean().optional(),
});

// In-memory rate limiting / cooldown cache: Key -> timestamp
const lastSentCache = new Map<string, number>();
const MAX_CACHE_ENTRIES = 1000;
const COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12 hours in production
const DEV_COOLDOWN_MS = 5 * 1000; // 5 seconds in localhost development

function recordLastSent(key: string, timestamp: number) {
  if (lastSentCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = lastSentCache.keys().next().value;
    if (oldestKey) {
      lastSentCache.delete(oldestKey);
    }
  }
  lastSentCache.set(key, timestamp);
}

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `welcome-feedback:${getClientIp(request)}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many welcome email requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    const body = await request.json().catch(() => null);
    const parsed = welcomeFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid payload' },
        { status: 400 }
      );
    }

    const { email, displayName, uid, trigger, feedbackUrl, force } = parsed.data;
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName?.trim() || cleanEmail.split('@')[0] || 'Engineer';

    // 1. Security & Identity Verification (Strict Bearer Token or INTERNAL_TEST_SECRET)
    let adminAuth = null;
    try {
      adminAuth = getAdminAuth();
    } catch (err) {
      console.warn('[AUTH] Firebase Admin Auth initialization notice:', err);
      adminAuth = null;
    }

    const internalSecret = request.headers.get('x-internal-test-secret') || '';
    const expectedSecret = process.env.INTERNAL_TEST_SECRET?.trim() || '';
    let isInternalSecretValid = false;
    if (internalSecret && expectedSecret.length >= 16) {
      const a = Buffer.from(internalSecret);
      const b = Buffer.from(expectedSecret);
      isInternalSecretValid = a.length === b.length && crypto.timingSafeEqual(a, b);
    }

    let tokenVerified = false;
    let isStaffCaller = isInternalSecretValid;

    if (bearerToken) {
      if (!adminAuth) {
        return NextResponse.json(
          { error: 'Invalid or expired authentication credentials.' },
          { status: 401 }
        );
      }

      let decoded;
      try {
        decoded = await adminAuth.verifyIdToken(bearerToken, true);
      } catch (tokenErr) {
        console.warn('[AUTH] ID token verification failed:', tokenErr);
        return NextResponse.json(
          { error: 'Invalid or expired authentication credentials.' },
          { status: 401 }
        );
      }

      const tokenEmail = (decoded.email || '').trim().toLowerCase();
      let isStaff =
        decoded.email_verified === true &&
        (tokenEmail === getBootstrapAdminEmail() ||
          decoded.role === 'ADMIN' ||
          decoded.role === 'EDITOR');

      if (!isStaff && decoded.email_verified === true) {
        try {
          const adminDb = getAdminDb();
          if (adminDb) {
            const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
            const docRole = userDoc.exists ? userDoc.data()?.role : undefined;
            isStaff = docRole === 'ADMIN' || docRole === 'EDITOR';
          }
        } catch {
          isStaff = false;
        }
      }

      if (isStaff) {
        isStaffCaller = true;
      } else {
        if (!tokenEmail || tokenEmail !== cleanEmail) {
          return NextResponse.json(
            { error: 'Authenticated token email does not match requested email.' },
            { status: 403 }
          );
        }
        if (uid && decoded.uid !== uid) {
          return NextResponse.json(
            { error: 'Authenticated token UID does not match requested UID.' },
            { status: 403 }
          );
        }
      }

      tokenVerified = true;
    }

    if (!tokenVerified && !isInternalSecretValid) {
      return NextResponse.json(
        { error: 'Unauthorized: Valid Firebase ID token or internal secret required.' },
        { status: 401 }
      );
    }

    // Determine localhost strictly from server host / URL, never trusting client request body
    const urlObj = new URL(request.url);
    const hostHeader = request.headers.get('host') || urlObj.host || '';
    const isServerLocalhost =
      hostHeader.includes('localhost') ||
      hostHeader.includes('127.0.0.1') ||
      (process.env.APP_URL?.includes('localhost') ?? false) ||
      (process.env.NEXT_PUBLIC_APP_URL?.includes('localhost') ?? false);

    // 2. Cooldown & Anti-Spam Rate Limiting (based strictly on server localhost / dev mode)
    const cacheKey = uid || cleanEmail;
    const now = Date.now();
    const lastSent = lastSentCache.get(cacheKey) || 0;
    const isDev = process.env.NODE_ENV === 'development' || isServerLocalhost;
    const activeCooldown = isDev ? DEV_COOLDOWN_MS : COOLDOWN_MS;

    if (!(force && isStaffCaller) && lastSent && now - lastSent < activeCooldown) {
      const waitRemainingSec = Math.ceil((activeCooldown - (now - lastSent)) / 1000);
      return NextResponse.json({
        sent: true,
        provider: 'cache',
        message: `Welcome email was recently dispatched to ${cleanEmail}. Cooldown active (${waitRemainingSec}s remaining).`,
      }, { status: 200 });
    }

    let safeFeedbackUrl: string | undefined;
    if (feedbackUrl) {
      try {
        const parsedUrl = new URL(feedbackUrl);
        if (
          parsedUrl.protocol === 'https:' &&
          (parsedUrl.hostname === 'eihouseindia.in' || parsedUrl.hostname === 'www.eihouseindia.in')
        ) {
          safeFeedbackUrl = parsedUrl.toString();
        }
      } catch {
        safeFeedbackUrl = undefined;
      }
    }

    // 3. Dispatch Welcome + Feedback Email from info@eihouseindia.in
    const result = await sendEditorialEmail({
      to: cleanEmail,
      event: 'WELCOME_FEEDBACK',
      recipientName: cleanName,
      fromAccount: 'info',
      feedbackUrl: safeFeedbackUrl,
      isLocalhostTest: Boolean(isServerLocalhost || isDev),
    });

    if (result.sent) {
      recordLastSent(cacheKey, now);

      // 4. Optional Firestore audit logging if server DB is available
      try {
        if (typeof window === 'undefined') {
          const adminDb = getAdminDb();
          if (adminDb && uid) {
            adminDb.collection('users').doc(uid).set({
              lastWelcomeFeedbackSentAt: now,
              lastAuthTrigger: trigger,
            }, { merge: true }).catch(() => undefined);
          }
        }
      } catch {
        // Ignore in environments without admin DB
      }
    }

    const defaultFrom =
      process.env.MAIL_FROM ||
      process.env.RESEND_FROM_EMAIL ||
      'Engineering Innovation House <info@eihouseindia.in>';

    if (!result.sent) {
      console.warn('[API welcome-feedback] Dispatch unsuccessful:', result.reason || 'unknown');
      return NextResponse.json(
        {
          success: false,
          sent: false,
          provider: result.provider,
          recipient: cleanEmail,
          from: defaultFrom,
          error: 'Unable to dispatch welcome email right now.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        sent: true,
        provider: result.provider,
        id: result.id,
        recipient: cleanEmail,
        from: defaultFrom,
      },
      { status: 200 }
    );
  } catch (error) {
    return safeApiError(error, 'Internal error processing welcome email dispatch.', 'auth/welcome-feedback', 500, {
      extra: { success: false, sent: false },
    });
  }
}
