import { NextResponse } from 'next/server';
import { FieldValue } from '@/config/firestore-field-value';
import { getAdminAuth, getAdminDb, type Firestore } from '@/config/firebase-admin';
import { hashEmailKey, hashPhoneKey } from '@/lib/auth-server';
import { normalizePhoneNumber } from '@/lib/phone';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

function hasBoundPhone(userData: Record<string, unknown> | undefined): boolean {
  const norm = typeof userData?.phoneNormalized === 'string' ? userData.phoneNormalized.trim() : '';
  if (norm.length > 0 && normalizePhoneNumber(norm).valid) return true;
  const phone = typeof userData?.phone === 'string' ? userData.phone.trim() : '';
  return phone.length > 0 && normalizePhoneNumber(phone).valid;
}

function phoneRequiredResponse(uid: string) {
  const msg = 'Please link a valid 10-digit mobile number to continue.';
  return NextResponse.json(
    {
      ok: false,
      registered: true,
      needsPhoneBinding: true,
      code: 'PHONE_REQUIRED',
      uid,
      message: msg,
      error: msg,
    },
    { status: 403, headers: NO_STORE_HEADERS }
  );
}

async function backfillIdentityIndexes(
  adminDb: Firestore,
  uid: string,
  email: string,
  userData: Record<string, unknown> | undefined
) {
  if (email) {
    await adminDb
      .collection('emailIndex')
      .doc(hashEmailKey(email))
      .set(
        {
          uid,
          email,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
      .catch(() => undefined);
  }

  const normalizedPhone =
    typeof userData?.phoneNormalized === 'string' ? userData.phoneNormalized.trim() : '';
  if (normalizedPhone && email) {
    await adminDb
      .collection('phoneIndex')
      .doc(hashPhoneKey(normalizedPhone))
      .set(
        {
          uid,
          email,
          phone: typeof userData?.phone === 'string' ? userData.phone : '',
          phoneNormalized: normalizedPhone,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
      .catch(() => undefined);
  }
}

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `check-google:${getClientIp(request)}`,
    25,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many verification attempts. Please try again shortly.',
        error: 'Too many verification attempts. Please try again shortly.',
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
        message: 'Authentication verification service is temporarily unavailable.',
        error: 'Authentication verification service is temporarily unavailable.',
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

  const body = (await request.json().catch(() => ({}))) as { intent?: string } | null;
  const intent: 'login' | 'register' = body?.intent === 'register' ? 'register' : 'login';

  const uid = decoded.uid;
  const cleanEmail = (decoded.email || '').trim().toLowerCase();

  if (!cleanEmail || decoded.email_verified !== true) {
    // Only treat as unprovisioned cleanup when no profile exists; fail closed for unverified tokens
    const existingSnap = await adminDb.collection('users').doc(uid).get().catch(() => null);
    if (!existingSnap?.exists && intent === 'login') {
      await adminAuth.deleteUser(uid).catch(() => undefined);
    }
    return NextResponse.json(
      {
        ok: false,
        registered: Boolean(existingSnap?.exists),
        code: 'EMAIL_NOT_VERIFIED',
        message: 'A verified Google email address is required to sign in or register.',
        error: 'A verified Google email address is required to sign in or register.',
      },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const userSnap = await adminDb.collection('users').doc(uid).get();

    if (userSnap.exists) {
      const userData = userSnap.data() as Record<string, unknown> | undefined;
      if (userData?.status === 'SUSPENDED') {
        return NextResponse.json(
          {
            ok: false,
            registered: true,
            suspended: true,
            code: 'ACCOUNT_SUSPENDED',
            message: 'Your account has been suspended.',
            error: 'Your account has been suspended.',
          },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }

      await backfillIdentityIndexes(adminDb, uid, cleanEmail, userData);
      if (!hasBoundPhone(userData)) {
        return phoneRequiredResponse(uid);
      }
      return NextResponse.json(
        { ok: true, registered: true, uid },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    // Legacy / emailIndex check in case an account was created under a pre-index document
    if (cleanEmail) {
      const emailIdxSnap = await adminDb.collection('emailIndex').doc(hashEmailKey(cleanEmail)).get();
      if (emailIdxSnap.exists) {
        const indexedUid = String(emailIdxSnap.data()?.uid || '');
        if (indexedUid === uid) {
          const matchedUser = await adminDb.collection('users').doc(uid).get();
          if (matchedUser.exists) {
            const matchedData = matchedUser.data() as Record<string, unknown> | undefined;
            if (matchedData?.status === 'SUSPENDED') {
              return NextResponse.json(
                {
                  ok: false,
                  registered: true,
                  code: 'ACCOUNT_SUSPENDED',
                  message: 'Your account has been suspended.',
                  error: 'Your account has been suspended.',
                },
                { status: 403, headers: NO_STORE_HEADERS }
              );
            }
            await backfillIdentityIndexes(adminDb, uid, cleanEmail, matchedData);
            if (!hasBoundPhone(matchedData)) {
              return phoneRequiredResponse(uid);
            }
            return NextResponse.json(
              { ok: true, registered: true, uid },
              { status: 200, headers: NO_STORE_HEADERS }
            );
          }
        } else if (indexedUid) {
          await adminAuth.deleteUser(uid).catch(() => undefined);
          const msg =
            'An account with this email is already registered. Please sign in using your registered mobile number or email and password.';
          return NextResponse.json(
            {
              ok: false,
              registered: false,
              deletedOrphanAuth: true,
              code: 'EMAIL_REGISTERED_WITH_PASSWORD',
              message: msg,
              error: msg,
            },
            { status: 409, headers: NO_STORE_HEADERS }
          );
        }
      }

      const legacyEmailSnap = await adminDb
        .collection('users')
        .where('email', '==', cleanEmail)
        .limit(1)
        .get();
      if (!legacyEmailSnap.empty) {
        const legacyDoc = legacyEmailSnap.docs[0];
        const legacyData = legacyDoc.data() as Record<string, unknown>;
        if (legacyDoc.id === uid) {
          if (legacyData?.status === 'SUSPENDED') {
            return NextResponse.json(
              {
                ok: false,
                registered: true,
                code: 'ACCOUNT_SUSPENDED',
                message: 'Your account has been suspended.',
                error: 'Your account has been suspended.',
              },
              { status: 403, headers: NO_STORE_HEADERS }
            );
          }
          await backfillIdentityIndexes(adminDb, uid, cleanEmail, legacyData);
          if (!hasBoundPhone(legacyData)) {
            return phoneRequiredResponse(uid);
          }
          return NextResponse.json(
            { ok: true, registered: true, uid },
            { status: 200, headers: NO_STORE_HEADERS }
          );
        } else {
          await adminAuth.deleteUser(uid).catch(() => undefined);
          const msg =
            'An account with this email is already registered. Please sign in using your registered mobile number or email and password.';
          return NextResponse.json(
            {
              ok: false,
              registered: false,
              deletedOrphanAuth: true,
              code: 'EMAIL_REGISTERED_WITH_PASSWORD',
              message: msg,
              error: msg,
            },
            { status: 409, headers: NO_STORE_HEADERS }
          );
        }
      }
    }

    // Check admin marker doc for pre-existing bootstrap admin (requires phone binding if users/{uid} lacks phone)
    const adminSnap = await adminDb.collection('admins').doc(uid).get();
    if (adminSnap.exists) {
      return phoneRequiredResponse(uid);
    }

    if (intent === 'register') {
      return NextResponse.json(
        { ok: true, registered: false, needsProfileCompletion: true },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    // Unregistered Google account attempting sign-in: clean up unprovisioned Auth user cleanly
    await adminAuth.deleteUser(uid).catch(() => undefined);

    return NextResponse.json(
      {
        ok: false,
        registered: false,
        deletedOrphanAuth: true,
        code: 'ACCOUNT_NOT_REGISTERED',
        message:
          'No account found for this Google email. Please create an account with your mobile number and email first.',
        error:
          'No account found for this Google email. Please create an account with your mobile number and email first.',
      },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[AUTH] Google account check failed:', err);
    return NextResponse.json(
      {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Unable to verify Google account registration status.',
        error: 'Unable to verify Google account registration status.',
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
