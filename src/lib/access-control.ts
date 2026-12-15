import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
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
    decoded = await adminAuth.verifyIdToken(token);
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
  const isBootstrapAdmin =
    decoded.email_verified === true && email === getBootstrapAdminEmail();

  if (!isBootstrapAdmin && decoded.suspended === true) {
    return {
      success: false,
      response: NextResponse.json(
        { error: 'Forbidden: Account is suspended.' },
        { status: 403 }
      ),
    };
  }

  // 4. Resolve user role (Custom Claims -> Firestore -> Default 'USER')
  let role: UserRole = 'USER';
  if (isBootstrapAdmin) {
    role = 'ADMIN';
  } else if (decoded.role === 'ADMIN' || decoded.role === 'EDITOR') {
    role = decoded.role as UserRole;
  } else {
    try {
      const adminDb = getAdminDb();
      if (adminDb) {
        const userDoc = await adminDb.collection('users').doc(uid).get();
        if (userDoc && userDoc.exists) {
          const docData = userDoc.data();
          if (docData?.status === 'SUSPENDED') {
            return {
              success: false,
              response: NextResponse.json(
                { error: 'Forbidden: Account is suspended.' },
                { status: 403 }
              ),
            };
          }
          const docRole = docData?.role;
          if (docRole === 'ADMIN' || docRole === 'EDITOR' || docRole === 'USER') {
            role = docRole;
          }
        }
      }
    } catch (dbErr) {
      console.warn('[AUTH] Database role resolution warning:', dbErr);
    }
  }

  // 5. Role & Email Verification Enforcement
  if (allowedRoles && allowedRoles.length > 0) {
    const requiresPrivilegedRole = allowedRoles.some(
      (r) => r === 'ADMIN' || r === 'EDITOR'
    );
    if (requiresPrivilegedRole && decoded.email_verified !== true) {
      return {
        success: false,
        response: NextResponse.json(
          { error: 'Forbidden: Email verification is required for administrative access.' },
          { status: 403 }
        ),
      };
    }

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
