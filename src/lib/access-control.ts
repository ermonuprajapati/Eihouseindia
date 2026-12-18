import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { normalizePhoneNumber } from '@/lib/phone';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';
import type { UserRole } from '@/types';

function isValidConfiguredInternalSecret(candidate: string | null): boolean {
  const expectedSecret = process.env.INTERNAL_TEST_SECRET?.trim() || '';
  if (!candidate || !expectedSecret || expectedSecret.length < 16) {
    return false;
  }
  const candidateBuf = Buffer.from(candidate);
  const expectedBuf = Buffer.from(expectedSecret);
  if (candidateBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
}

export interface AuthenticatedActor {
  uid: string;
  email: string;
  emailVerified?: boolean;
  role: UserRole;
  isBootstrapAdmin: boolean;
  token: string;
}

export type AccessControlResult =
  | { success: true; actor: AuthenticatedActor }
  | { success: false; response: NextResponse };

/**
 * Extracts Bearer token from request Authorization header.
 */
export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

/**
 * High-performance, zero-regression Access Control Authorizer.
 * Enforces token validity, database-backed roles, and bootstrap admin privileges.
 */
export async function authorizeRequest(
  request: Request,
  options: {
    allowedRoles?: UserRole[];
    allowInternalSecret?: boolean;
  } = {}
): Promise<AccessControlResult> {
  const { allowedRoles, allowInternalSecret = false } = options;

  // 1. Optional internal secret check (disabled by default; requires explicit env var >= 16 chars)
  if (allowInternalSecret) {
    const internalSecret = request.headers.get('x-internal-test-secret');
    if (isValidConfiguredInternalSecret(internalSecret)) {
      return {
        success: true,
        actor: {
          uid: 'internal_system',
          email: 'system@eihouseindia.in',
          emailVerified: true,
          role: 'ADMIN',
          isBootstrapAdmin: true,
          token: 'internal_secret',
        },
      };
    }
  }

  // 2. Extract Bearer token
  const token = extractBearerToken(request);
  if (!token) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Missing or malformed Bearer token.' },
        { status: 401 }
      ),
    };
  }

  // 3. Verify Token with Firebase Admin SDK
  let adminAuth = null;
  try {
    adminAuth = getAdminAuth();
  } catch (err) {
    console.warn('[AUTH] Firebase Admin Auth initialization notice:', err);
    adminAuth = null;
  }

  if (!adminAuth) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Service Unavailable: Authentication service is not configured.' },
        { status: 503 }
      ),
    };
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token, true);
  } catch (tokenErr) {
    console.warn('[AUTH] Access control token verification failed:', tokenErr);
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Invalid or expired authentication credentials.' },
        { status: 401 }
      ),
    };
  }

  const email = (decoded.email || '').trim().toLowerCase();
  const uid = decoded.uid;
  const emailVerified = decoded.email_verified === true;
  const isBootstrapAdmin = emailVerified && email === getBootstrapAdminEmail();

  if (!isBootstrapAdmin && decoded.suspended === true) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Forbidden: Account is suspended.' },
        { status: 403 }
      ),
    };
  }

  const requiresPrivilegedRole = Boolean(
    allowedRoles && allowedRoles.some((r) => r === 'ADMIN' || r === 'EDITOR')
  );
  if (requiresPrivilegedRole && !emailVerified) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Forbidden: Email verification is required for administrative access.' },
        { status: 403 }
      ),
    };
  }

  // 4. Always read users/{uid} to enforce existence, suspension, mandatory mobile binding, and DB-backed role
  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }

  if (!adminDb) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Service Unavailable: Authentication database is not configured.' },
        { status: 503 }
      ),
    };
  }

  let userDoc = null;
  try {
    userDoc = await adminDb.collection('users').doc(uid).get();
  } catch (dbErr) {
    console.warn('[AUTH] Database role resolution error:', dbErr);
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Service Unavailable: Unable to verify account status.' },
        { status: 503 }
      ),
    };
  }

  if (!userDoc || !userDoc.exists) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: 'Forbidden: User profile is not provisioned.',
          code: 'PROFILE_NOT_FOUND',
        },
        { status: 403 }
      ),
    };
  }

  const docData = userDoc.data() as Record<string, unknown> | undefined;
  if (!isBootstrapAdmin && docData?.status === 'SUSPENDED') {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Forbidden: Account is suspended.' },
        { status: 403 }
      ),
    };
  }

  const boundPhoneNorm =
    typeof docData?.phoneNormalized === 'string' ? docData.phoneNormalized.trim() : '';
  const boundPhoneRaw = typeof docData?.phone === 'string' ? docData.phone.trim() : '';
  const hasValidPhone =
    (boundPhoneNorm.length > 0 && normalizePhoneNumber(boundPhoneNorm).valid) ||
    (boundPhoneRaw.length > 0 && normalizePhoneNumber(boundPhoneRaw).valid);
  if (!hasValidPhone) {
    return {
      success: false,
      response: NextResponse.json(
        {
          error: 'Forbidden: A verified mobile number is required for account access.',
          code: 'PHONE_REQUIRED',
        },
        { status: 403 }
      ),
    };
  }

  let role: UserRole = 'USER';
  if (isBootstrapAdmin) {
    role = 'ADMIN';
  } else {
    const docRole = docData?.role;
    if (docRole === 'ADMIN' || docRole === 'EDITOR' || docRole === 'USER') {
      role = docRole;
    } else if (decoded.role === 'ADMIN' || decoded.role === 'EDITOR') {
      role = decoded.role as UserRole;
    }
  }

  // 5. Role Enforcement
  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = isBootstrapAdmin || allowedRoles.includes(role);
    if (!hasRole) {
      return {
        success: false,
        response: NextResponse.json(
          { error: `Forbidden: Requires [${allowedRoles.join(', ')}] role.` },
          { status: 403 }
        ),
      };
    }
  }

  return {
    success: true,
    actor: {
      uid,
      email,
      emailVerified,
      role,
      isBootstrapAdmin,
      token,
    },
  };
}

/**
 * Shorthand helper to require ADMIN role on a route.
 */
export async function requireAdmin(request: Request): Promise<AccessControlResult> {
  return authorizeRequest(request, { allowedRoles: ['ADMIN'] });
}

/**
 * Shorthand helper to require EDITOR or ADMIN role on a route.
 */
export async function requireEditorOrAdmin(request: Request): Promise<AccessControlResult> {
  return authorizeRequest(request, { allowedRoles: ['EDITOR', 'ADMIN'] });
}

/**
 * Shorthand helper to require any authenticated user.
 */
export async function requireAuth(request: Request): Promise<AccessControlResult> {
  return authorizeRequest(request);
}
