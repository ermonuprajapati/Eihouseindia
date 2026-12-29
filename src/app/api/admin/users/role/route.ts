import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from '@/config/firestore-field-value';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { requireAdmin } from '@/lib/access-control';
import { logAdminAudit } from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const updateRoleSchema = z.object({
  targetUid: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid target user ID'),
  role: z.enum(['USER', 'EDITOR', 'ADMIN']),
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export async function POST(request: Request) {
  const authResult = await requireAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  if (!adminAuth || !adminDb) {
    return NextResponse.json(
      { error: 'Firebase Admin SDK is not configured on the server.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const { actor } = authResult;
    const rate = await checkDistributedRateLimit(
      `admin-user-role:${actor.uid}`,
      30,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many role modification requests. Please wait and try again.' },
        { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = updateRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid role assignment payload' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { targetUid, role, status } = parsed.data;
    await adminAuth.setCustomUserClaims(targetUid, { role, suspended: status === 'SUSPENDED' });
    await adminAuth.revokeRefreshTokens(targetUid).catch(() => undefined);

    const batch = adminDb.batch();
    batch.update(adminDb.collection('users').doc(targetUid), {
      role,
      status,
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.update(adminDb.collection('publicProfiles').doc(targetUid), {
      role,
      status,
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (role === 'ADMIN') {
      batch.set(adminDb.collection('admins').doc(targetUid), {
        uid: targetUid,
        grantedBy: actor.uid,
        grantedAt: FieldValue.serverTimestamp(),
      });
      batch.delete(adminDb.collection('editors').doc(targetUid));
    } else if (role === 'EDITOR') {
      batch.set(adminDb.collection('editors').doc(targetUid), {
        uid: targetUid,
        grantedBy: actor.uid,
        grantedAt: FieldValue.serverTimestamp(),
      });
      batch.delete(adminDb.collection('admins').doc(targetUid));
    } else {
      batch.delete(adminDb.collection('admins').doc(targetUid));
      batch.delete(adminDb.collection('editors').doc(targetUid));
    }

    const logId = `log_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    batch.set(adminDb.collection('moderationLogs').doc(logId), {
      id: logId,
      actorId: actor.uid,
      actorEmail: actor.email,
      actorRole: 'ADMIN',
      action: 'ASSIGN_ROLE',
      targetType: 'USER',
      targetId: targetUid,
      reason: `Assigned role=${role}, status=${status}`,
      createdAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();
    await logAdminAudit({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'ASSIGN_USER_ROLE',
      target: targetUid,
      metadata: { role, status },
    });
    return NextResponse.json({ ok: true, targetUid, role, status }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[ADMIN] Role update error:', error instanceof Error ? error.name : 'UNKNOWN_ERROR');
    return NextResponse.json(
      { error: 'Role update failed' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
