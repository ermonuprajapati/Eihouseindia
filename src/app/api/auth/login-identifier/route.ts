import { NextResponse } from 'next/server';
import { FieldValue } from '@/config/firestore-field-value';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { getIdentityToolkitApiKey, hashEmailKey, hashPhoneKey } from '@/lib/auth-server';
import { isPhoneIdentifier, normalizePhoneNumber } from '@/lib/phone';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const loginIdentifierSchema = z.object({
  identifier: z.string().trim().min(1).max(160),
  password: z.string().min(1).max(200),
});

function hasBoundPhone(data: Record<string, unknown> | undefined): boolean {
  const norm = typeof data?.phoneNormalized === 'string' ? data.phoneNormalized.trim() : '';
  if (norm.length > 0 && normalizePhoneNumber(norm).valid) return true;
  const phone = typeof data?.phone === 'string' ? data.phone.trim() : '';
  return phone.length > 0 && normalizePhoneNumber(phone).valid;
}

function invalidCredentialsResponse() {
  const msg = 'Invalid mobile number, email, or password.';
  return NextResponse.json(
    {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      message: msg,
      error: msg,
    },
    { status: 401, headers: NO_STORE_HEADERS }
  );
}

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `login-id:${getClientIp(request)}`,
    20,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    const msg = 'Too many sign-in attempts. Please wait a few minutes and try again.';
    return NextResponse.json(
      { ok: false, code: 'auth/too-many-requests', message: msg, error: msg },
      { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();
  if (!adminAuth || !adminDb) {
    const msg = 'Authentication service is temporarily unavailable on this server.';
    return NextResponse.json(
      { ok: false, code: 'SERVICE_UNAVAILABLE', message: msg, error: msg },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidCredentialsResponse();
  }

  const parsed = loginIdentifierSchema.safeParse(body);
  if (!parsed.success) {
    return invalidCredentialsResponse();
  }

  const { identifier, password } = parsed.data;

  try {
    let resolvedUid = '';
    let resolvedEmail = '';
    let userStatus = 'ACTIVE';
    let hasPhoneBound = false;

    if (isPhoneIdentifier(identifier)) {
      const phone = normalizePhoneNumber(identifier);
      if (!phone.valid) {
        return invalidCredentialsResponse();
      }

      const phoneKey = hashPhoneKey(phone.normalized);
      let phoneIdxSnap = await adminDb.collection('phoneIndex').doc(phoneKey).get();

      if (!phoneIdxSnap.exists && phone.e164 !== phone.normalized) {
        phoneIdxSnap = await adminDb.collection('phoneIndex').doc(hashPhoneKey(phone.e164)).get();
      }

      if (phoneIdxSnap.exists) {
        const idxData = phoneIdxSnap.data();
        const idxUid = typeof idxData?.uid === 'string' ? idxData.uid : '';
        resolvedEmail = typeof idxData?.email === 'string' ? idxData.email.trim().toLowerCase() : '';
        if (idxUid) {
          const userSnap = await adminDb.collection('users').doc(idxUid).get();
          if (userSnap.exists) {
            resolvedUid = idxUid;
            const userData = userSnap.data() as Record<string, unknown> | undefined;
            userStatus = String(userData?.status || 'ACTIVE');
            hasPhoneBound = hasBoundPhone(userData);
            if (!resolvedEmail && typeof userData?.email === 'string') {
              resolvedEmail = String(userData.email).trim().toLowerCase();
            }
          }
        }
      }

      if (!resolvedUid) {
        // Legacy fallback lookup for users registered before phoneIndex existed or with stale index
        let userQuerySnap = await adminDb
          .collection('users')
          .where('phoneNormalized', '==', phone.normalized)
          .limit(1)
          .get();
        if (userQuerySnap.empty && phone.e164 !== phone.normalized) {
          userQuerySnap = await adminDb
            .collection('users')
            .where('phoneNormalized', '==', phone.e164)
            .limit(1)
            .get();
        }
        if (userQuerySnap.empty) {
          userQuerySnap = await adminDb
            .collection('users')
            .where('phone', '==', phone.e164)
            .limit(1)
            .get();
        }
        if (userQuerySnap.empty) {
          userQuerySnap = await adminDb
            .collection('users')
            .where('phone', '==', phone.normalized)
            .limit(1)
            .get();
        }
        if (userQuerySnap.empty) {
          return invalidCredentialsResponse();
        }
        const docSnap = userQuerySnap.docs[0];
        const data = docSnap.data() as Record<string, unknown>;
        resolvedUid = docSnap.id;
        resolvedEmail = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
        userStatus = String(data?.status || 'ACTIVE');
        hasPhoneBound = hasBoundPhone(data);

        if (resolvedUid && resolvedEmail) {
          await adminDb
            .collection('phoneIndex')
            .doc(phoneKey)
            .set(
              {
                uid: resolvedUid,
                email: resolvedEmail,
                phone: phone.e164,
                phoneNormalized: phone.normalized,
                updatedAt: FieldValue.serverTimestamp(),
              },
              { merge: true }
            )
            .catch(() => undefined);
        }
      }
    } else {
      if (!identifier.includes('@')) {
        return invalidCredentialsResponse();
      }
      const cleanEmail = identifier.trim().toLowerCase();
      const emailKey = hashEmailKey(cleanEmail);
      const emailIdxSnap = await adminDb.collection('emailIndex').doc(emailKey).get();

      if (emailIdxSnap.exists) {
        resolvedUid = String(emailIdxSnap.data()?.uid || '');
        resolvedEmail = cleanEmail;
        if (resolvedUid) {
          const userSnap = await adminDb.collection('users').doc(resolvedUid).get();
          if (!userSnap.exists) {
            return invalidCredentialsResponse();
          }
          const userData = userSnap.data() as Record<string, unknown> | undefined;
          userStatus = String(userData?.status || 'ACTIVE');
          hasPhoneBound = hasBoundPhone(userData);
        }
      } else {
        const userQuerySnap = await adminDb
          .collection('users')
          .where('email', '==', cleanEmail)
          .limit(1)
          .get();

        if (!userQuerySnap.empty) {
          const docSnap = userQuerySnap.docs[0];
          const userData = docSnap.data() as Record<string, unknown>;
          resolvedUid = docSnap.id;
          resolvedEmail = cleanEmail;
          userStatus = String(userData?.status || 'ACTIVE');
          hasPhoneBound = hasBoundPhone(userData);

          await adminDb
            .collection('emailIndex')
            .doc(emailKey)
            .set(
              {
                uid: resolvedUid,
                email: cleanEmail,
                updatedAt: FieldValue.serverTimestamp(),
              },
              { merge: true }
            )
            .catch(() => undefined);
        } else if (cleanEmail === getBootstrapAdminEmail()) {
          try {
            const bootstrapRecord = await adminAuth.getUserByEmail(cleanEmail);
            resolvedUid = bootstrapRecord.uid;
            resolvedEmail = cleanEmail;
            const bootstrapUserSnap = await adminDb.collection('users').doc(resolvedUid).get().catch(() => null);
            if (bootstrapUserSnap?.exists) {
              const userData = bootstrapUserSnap.data() as Record<string, unknown> | undefined;
              userStatus = String(userData?.status || 'ACTIVE');
              hasPhoneBound = hasBoundPhone(userData);
            }
          } catch {
            return invalidCredentialsResponse();
          }
        } else {
          return invalidCredentialsResponse();
        }
      }
    }

    // Uniform 401 if not found OR suspended before disclosing status
    if (!resolvedUid || !resolvedEmail || userStatus === 'SUSPENDED') {
      return invalidCredentialsResponse();
    }

    const userRecord = await adminAuth.getUser(resolvedUid).catch(() => null);
    if (!userRecord || userRecord.disabled) {
      return invalidCredentialsResponse();
    }

    // Verify password strictly server-side without ever returning resolved email to the client
    const apiKey = getIdentityToolkitApiKey();
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resolvedEmail,
          password,
          returnSecureToken: false,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!verifyRes.ok) {
      const errData = (await verifyRes.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      const errMsg = String(errData?.error?.message || '');

      if (errMsg.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) {
        const msg = 'Too many unsuccessful login attempts. Please try again later.';
        return NextResponse.json(
          { ok: false, code: 'auth/too-many-requests', message: msg, error: msg },
          { status: 429, headers: NO_STORE_HEADERS }
        );
      }

      return invalidCredentialsResponse();
    }

    const customToken = await adminAuth.createCustomToken(resolvedUid, {
      email_verified: Boolean(userRecord.emailVerified),
    });
    return NextResponse.json(
      hasPhoneBound
        ? { ok: true, customToken }
        : { ok: true, customToken, needsPhoneBinding: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[AUTH] Zero-leakage login error:', err);
    return NextResponse.json(
      {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Unable to complete sign-in right now. Please try again.',
        error: 'Unable to complete sign-in right now. Please try again.',
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
