import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { FieldValue } from '@/config/firestore-field-value';
import { authorizeRequest } from '@/lib/access-control';
import { getAdminDb } from '@/config/firebase-admin';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  DEFAULT_WEBINAR_CONFIG,
  normalizeWebinarConfig,
  webinarAdminPayloadSchema,
} from '@/modules/webinar/webinar-config';

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store, max-age=0',
};

function safeRevalidatePaths() {
  for (const path of ['/learn', '/community', '/webinar', '/api/webinar']) {
    try {
      revalidatePath(path);
    } catch {
      // Ignored outside Next.js server request lifecycle (e.g. unit tests)
    }
  }
}

export async function POST(request: Request) {
  const authResult = await authorizeRequest(request, {
    allowedRoles: ['ADMIN'],
    allowInternalSecret: false,
  });

  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-webinar:${authResult.actor.uid}`,
    30,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many webinar configuration updates. Please wait shortly.' },
      { status: 429, headers: { ...NOINDEX_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const parsed = webinarAdminPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid webinar configuration.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Firebase Admin Firestore is not configured on the server.' },
      { status: 503, headers: NOINDEX_HEADERS }
    );
  }

  const data = parsed.data;
  const isClear = data.action === 'clear';

  const nextConfig = isClear
    ? {
        ...DEFAULT_WEBINAR_CONFIG,
        isActive: false,
        formUrl: '',
        updatedAt: new Date().toISOString(),
      }
    : normalizeWebinarConfig({
        isActive: data.isActive ?? false,
        formUrl: data.formUrl ?? '',
        title: data.title,
        dateBadge: data.dateBadge,
        description: data.description,
        updatedAt: new Date().toISOString(),
      });

  try {
    const batch = adminDb.batch();
    batch.set(adminDb.collection('settings').doc('webinar'), {
      isActive: nextConfig.isActive,
      formUrl: nextConfig.formUrl,
      title: nextConfig.title,
      dateBadge: nextConfig.dateBadge,
      description: nextConfig.description,
      updatedBy: authResult.actor.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const logId = `log_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    batch.set(adminDb.collection('moderationLogs').doc(logId), {
      id: logId,
      actorId: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      actorRole: 'ADMIN',
      action: isClear ? 'CLEAR_WEBINAR_FORM' : 'UPDATE_WEBINAR_FORM',
      targetType: 'SETTINGS',
      targetId: 'webinar',
      reason: isClear
        ? 'Cleared webinar Google Form configuration'
        : `Updated webinar Google Form (active=${nextConfig.isActive})`,
      createdAt: FieldValue.serverTimestamp(),
    });

    await batch.commit();
    safeRevalidatePaths();

    return NextResponse.json(
      { ok: true, config: nextConfig },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  } catch (err) {
    return safeApiError(err, 'Failed to save webinar settings.', 'admin/webinar', 500, {
      headers: NOINDEX_HEADERS,
    });
  }
}
