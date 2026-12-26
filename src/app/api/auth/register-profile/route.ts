import { NextResponse } from 'next/server';
import { FieldValue } from '@/config/firestore-field-value';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { deriveSafeUsernameServer, hashEmailKey, hashPhoneKey } from '@/lib/auth-server';
import { normalizePhoneNumber } from '@/lib/phone';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const registerProfileSchema = z.object({
  phone: z.string().trim().min(7, 'A valid 10-digit mobile number is required.').max(25),
  displayName: z.string().trim().max(80).optional(),
  username: z.string().trim().max(30).optional(),
  intent: z.enum(['email', 'register', 'google']).optional(),
});

class RegistrationConflictError extends Error {
  readonly code: 'PHONE_ALREADY_EXISTS' | 'EMAIL_ALREADY_EXISTS';

  constructor(code: 'PHONE_ALREADY_EXISTS' | 'EMAIL_ALREADY_EXISTS', message: string) {
    super(message);
    this.code = code;
  }
}

function resolveDisplayName(rawName: string | undefined, email: string): string {
  let name = (rawName || '').trim() || email.split('@')[0] || 'Engineer';
  if (name.length < 2) {
    name = `${name || 'User'}_`;
  }
  return name.slice(0, 80);
}

function hasBoundPhone(data: Record<string, unknown> | undefined): boolean {
  const norm = typeof data?.phoneNormalized === 'string' ? data.phoneNormalized.trim() : '';
  return norm.length > 0 && normalizePhoneNumber(norm).valid;
}

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `register-profile:${getClientIp(request)}`,
    15,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many registration attempts. Please wait a few minutes and try again.',
        error: 'Too many registration attempts. Please wait a few minutes and try again.',
      },
      { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (!adminAuth || !adminDb) {
    return NextResponse.json(
      {
        ok: false,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Registration service is temporarily unavailable on this server.',
        error: 'Registration service is temporarily unavailable on this server.',
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!bearerToken) {
    return NextResponse.json(
      {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'Unauthorized: Missing authentication token.',
        error: 'Unauthorized: Missing authentication token.',
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(bearerToken, true);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'Unauthorized: Invalid or expired authentication token.',
        error: 'Unauthorized: Invalid or expired authentication token.',
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_BODY',
        message: 'Invalid JSON request body.',
        error: 'Invalid JSON request body.',
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = registerProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message || 'A valid mobile number is required.';
    return NextResponse.json(
      { ok: false, code: 'PHONE_REQUIRED', message: msg, error: msg },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const uid = decoded.uid;
  const cleanEmail = (decoded.email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_REQUIRED',
        message: 'A verified email address is required to complete registration.',
        error: 'A verified email address is required to complete registration.',
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const signInProvider =
    typeof (decoded as { firebase?: { sign_in_provider?: unknown } }).firebase?.sign_in_provider ===
    'string'
      ? (decoded as { firebase?: { sign_in_provider?: string } }).firebase?.sign_in_provider
      : undefined;
  if ((parsed.data.intent === 'google' || signInProvider === 'google.com') && decoded.email_verified !== true) {
    return NextResponse.json(
      {
        ok: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Your Google account email must be verified before creating an account.',
        error: 'Your Google account email must be verified before creating an account.',
      },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const parsedPhone = normalizePhoneNumber(parsed.data.phone);
  if (!parsedPhone.valid || /^(\d)\1{9}$/.test(parsedPhone.normalized)) {
    const msg = parsedPhone.error || 'Please enter a valid 10-digit mobile number.';
    return NextResponse.json(
      { ok: false, code: 'PHONE_REQUIRED', message: msg, error: msg },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (process.env.REQUIRE_PHONE_OTP === 'true') {
    const tokenPhone =
      typeof (decoded as { phone_number?: unknown }).phone_number === 'string'
        ? (decoded as { phone_number?: string }).phone_number!.trim()
        : '';
    let verifiedPhoneMatch = tokenPhone === parsedPhone.e164;
    if (!verifiedPhoneMatch && typeof adminAuth.getUser === 'function') {
      const authRecord = await adminAuth.getUser(uid).catch(() => null);
      verifiedPhoneMatch = authRecord?.phoneNumber === parsedPhone.e164;
    }
    if (!verifiedPhoneMatch) {
      return NextResponse.json(
        {
          ok: false,
          code: 'PHONE_OTP_REQUIRED',
          message: 'Mobile number ownership must be verified via OTP before binding.',
          error: 'Mobile number ownership must be verified via OTP before binding.',
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
  }

  const cleanPhone = parsedPhone.e164;
  const cleanNormalized = parsedPhone.normalized;
  const phoneKey = hashPhoneKey(cleanNormalized);
  const emailKey = hashEmailKey(cleanEmail);

  const existingUserSnap = await adminDb.collection('users').doc(uid).get();
  const hasExistingProfile = existingUserSnap.exists;

  if (hasExistingProfile) {
    const existingData = existingUserSnap.data() as Record<string, unknown> | undefined;
    if (existingData?.status === 'SUSPENDED') {
      return NextResponse.json(
        {
          ok: false,
          code: 'ACCOUNT_SUSPENDED',
          message: 'Your account has been suspended.',
          error: 'Your account has been suspended.',
        },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (hasBoundPhone(existingData)) {
      return NextResponse.json(
        { ok: true, uid, alreadyRegistered: true },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    try {
      let alreadyBound = false;

      await adminDb.runTransaction(async (tx) => {
        const phoneIndexRef = adminDb.collection('phoneIndex').doc(phoneKey);
        const emailIndexRef = adminDb.collection('emailIndex').doc(emailKey);
        const userRef = adminDb.collection('users').doc(uid);
        const legacyPhoneQuery = adminDb
          .collection('users')
          .where('phoneNormalized', '==', cleanNormalized)
          .limit(1);
        const legacyEmailQuery = adminDb
          .collection('users')
          .where('email', '==', cleanEmail)
          .limit(1);

        const [phoneIdxSnap, emailIdxSnap, userSnap, legacyPhoneSnap, legacyEmailSnap] =
          await Promise.all([
            tx.get(phoneIndexRef),
            tx.get(emailIndexRef),
            tx.get(userRef),
            tx.get(legacyPhoneQuery),
            tx.get(legacyEmailQuery),
          ]);

        const currentData = (userSnap.exists ? userSnap.data() : existingData) as
          | Record<string, unknown>
          | undefined;
        if (currentData?.status === 'SUSPENDED') {
          throw new Error('ACCOUNT_SUSPENDED');
        }
        if (hasBoundPhone(currentData)) {
          alreadyBound = true;
          return;
        }

        if (
          (phoneIdxSnap.exists && phoneIdxSnap.data()?.uid !== uid) ||
          (!legacyPhoneSnap.empty && legacyPhoneSnap.docs[0].id !== uid)
        ) {
          throw new RegistrationConflictError(
            'PHONE_ALREADY_EXISTS',
            'This mobile number is already registered with another account.'
          );
        }

        if (
          (emailIdxSnap.exists && emailIdxSnap.data()?.uid !== uid) ||
          (!legacyEmailSnap.empty && legacyEmailSnap.docs[0].id !== uid)
        ) {
          throw new RegistrationConflictError(
            'EMAIL_ALREADY_EXISTS',
            'This email address is already registered.'
          );
        }

        tx.set(
          phoneIndexRef,
          {
            uid,
            email: cleanEmail,
            phone: cleanPhone,
            phoneNormalized: cleanNormalized,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        tx.set(
          emailIndexRef,
          {
            uid,
            email: cleanEmail,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        tx.set(
          userRef,
          {
            ...(currentData || {}),
            uid,
            email: cleanEmail,
            phone: cleanPhone,
            phoneNormalized: cleanNormalized,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      });

      return NextResponse.json(
        { ok: true, uid, alreadyRegistered: alreadyBound, phoneBound: true },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    } catch (err) {
      if (err instanceof RegistrationConflictError) {
        return NextResponse.json(
          {
            ok: false,
            code: err.code,
            message: err.message,
            error: err.message,
          },
          { status: 409, headers: NO_STORE_HEADERS }
        );
      }
      if (err instanceof Error && err.message === 'ACCOUNT_SUSPENDED') {
        return NextResponse.json(
          {
            ok: false,
            code: 'ACCOUNT_SUSPENDED',
            message: 'Your account has been suspended.',
            error: 'Your account has been suspended.',
          },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }
      console.error('[AUTH] Legacy phone binding transaction error:', err);
      return NextResponse.json(
        {
          ok: false,
          code: 'INTERNAL_ERROR',
          message: 'Failed to bind mobile number. Please try again.',
          error: 'Failed to bind mobile number. Please try again.',
        },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }
  }

  const displayName = resolveDisplayName(
    parsed.data.displayName || (typeof decoded.name === 'string' ? decoded.name : undefined),
    cleanEmail
  );
  const username = deriveSafeUsernameServer(
    parsed.data.username || cleanEmail.split('@')[0] || displayName,
    uid
  );
  const avatar = typeof decoded.picture === 'string' ? decoded.picture : '';

  try {
    let alreadyRegistered = false;

    await adminDb.runTransaction(async (tx) => {
      const phoneIndexRef = adminDb.collection('phoneIndex').doc(phoneKey);
      const emailIndexRef = adminDb.collection('emailIndex').doc(emailKey);
      const userRef = adminDb.collection('users').doc(uid);
      const publicRef = adminDb.collection('publicProfiles').doc(uid);
      const legacyPhoneQuery = adminDb
        .collection('users')
        .where('phoneNormalized', '==', cleanNormalized)
        .limit(1);
      const legacyEmailQuery = adminDb
        .collection('users')
        .where('email', '==', cleanEmail)
        .limit(1);

      const [phoneIdxSnap, emailIdxSnap, userSnap, legacyPhoneSnap, legacyEmailSnap] =
        await Promise.all([
          tx.get(phoneIndexRef),
          tx.get(emailIndexRef),
          tx.get(userRef),
          tx.get(legacyPhoneQuery),
          tx.get(legacyEmailQuery),
        ]);

      if (userSnap.exists) {
        alreadyRegistered = true;
        return;
      }

      if (
        (phoneIdxSnap.exists && phoneIdxSnap.data()?.uid !== uid) ||
        (!legacyPhoneSnap.empty && legacyPhoneSnap.docs[0].id !== uid)
      ) {
        throw new RegistrationConflictError(
          'PHONE_ALREADY_EXISTS',
          'This mobile number is already registered with another account.'
        );
      }

      if (
        (emailIdxSnap.exists && emailIdxSnap.data()?.uid !== uid) ||
        (!legacyEmailSnap.empty && legacyEmailSnap.docs[0].id !== uid)
      ) {
        throw new RegistrationConflictError(
          'EMAIL_ALREADY_EXISTS',
          'This email address is already registered.'
        );
      }

      tx.set(phoneIndexRef, {
        uid,
        email: cleanEmail,
        phone: cleanPhone,
        phoneNormalized: cleanNormalized,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.set(emailIndexRef, {
        uid,
        email: cleanEmail,
        createdAt: FieldValue.serverTimestamp(),
      });

      tx.set(userRef, {
        uid,
        email: cleanEmail,
        phone: cleanPhone,
        phoneNormalized: cleanNormalized,
        username,
        displayName,
        avatar,
        bio: '',
        website: '',
        role: 'USER',
        status: 'ACTIVE',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      tx.set(publicRef, {
        uid,
        username,
        displayName,
        avatar,
        bio: '',
        website: '',
        role: 'USER',
        status: 'ACTIVE',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json(
      { ok: true, uid, alreadyRegistered },
      { status: alreadyRegistered ? 200 : 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    if (!hasExistingProfile) {
      await adminAuth.deleteUser(uid).catch(() => undefined);
    }

    if (err instanceof RegistrationConflictError) {
      return NextResponse.json(
        {
          ok: false,
          code: err.code,
          message: err.message,
          error: err.message,
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    console.error('[AUTH] Atomic registration transaction error:', err);
    return NextResponse.json(
      {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Failed to create account. Please try again.',
        error: 'Failed to create account. Please try again.',
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
