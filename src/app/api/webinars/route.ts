import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminDb } from '@/config/firebase-admin';
import { authorizeRequest } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { logAdminAudit } from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  DEFAULT_SYMPOSIUM_EVENTS,
  WEBINARS_COLLECTION,
  WEBINAR_REGISTRATIONS_COLLECTION,
  normalizeWebinarEvent,
  slugifyWebinarId,
  webinarUpsertSchema,
} from '@/modules/webinar/symposium-catalog';
import { getPublicSymposiumEvents } from '@/modules/webinar/symposium-server';
import type { WebinarRegistrationRecord } from '@/types';

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store, max-age=0',
};

const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
};

function safeRevalidateSymposium() {
  for (const path of ['/webinar', '/api/webinars']) {
    try {
      revalidatePath(path);
    } catch {
      // Ignore outside request lifecycle
    }
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const view = searchParams.get('view');

  // Admin-only registration listing view
  if (view === 'registrations') {
    const authResult = await authorizeRequest(request, {
      allowedRoles: ['ADMIN'],
      allowInternalSecret: false,
    });
    if (!authResult.success) {
      authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      authResult.response.headers.set('Cache-Control', 'no-store, max-age=0');
      return authResult.response;
    }

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { ok: false, error: 'Firebase Admin database is not configured.', registrations: [] },
        { status: 503, headers: NOINDEX_HEADERS }
      );
    }

    const webinarIdFilter = searchParams.get('webinarId')?.trim() || '';
    try {
      const snap = await adminDb
        .collection(WEBINAR_REGISTRATIONS_COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(500)
        .get();

      const registrations: WebinarRegistrationRecord[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<WebinarRegistrationRecord, 'id'>) }))
        .filter((reg) => !webinarIdFilter || reg.webinarId === webinarIdFilter);

      return NextResponse.json(
        { ok: true, registrations },
        { status: 200, headers: NOINDEX_HEADERS }
      );
    } catch (err) {
      return safeApiError(err, 'Failed to load webinar registrations.', 'webinars/get-registrations', 500, {
        headers: NOINDEX_HEADERS,
        extra: { ok: false, registrations: [] },
      });
    }
  }

  const { events, flagship } = await getPublicSymposiumEvents();
  return NextResponse.json(
    { ok: true, events, flagship },
    { status: 200, headers: PUBLIC_CACHE_HEADERS }
  );
}

export async function POST(request: Request) {
  const authResult = await authorizeRequest(request, {
    allowedRoles: ['ADMIN'],
    allowInternalSecret: false,
  });
  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    authResult.response.headers.set('Cache-Control', 'no-store, max-age=0');
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-webinars:${authResult.actor.uid}`,
    40,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many webinar management requests. Please wait shortly.' },
      {
        status: 429,
        headers: { ...NOINDEX_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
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

  const parsed = webinarUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid webinar payload.' },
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
  const targetId = data.id?.trim() || slugifyWebinarId(data.slug || data.title || 'session');
  if (!targetId || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetId)) {
    return NextResponse.json(
      { error: 'Invalid webinar identifier.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  if (data.action === 'delete') {
    try {
      await adminDb.collection(WEBINARS_COLLECTION).doc(targetId).delete();
      await logAdminAudit({
        actorUid: authResult.actor.uid,
        actorEmail: authResult.actor.email,
        action: 'WEBINAR_DELETE',
        target: targetId,
      });
      safeRevalidateSymposium();
      return NextResponse.json(
        { ok: true, deletedId: targetId },
        { status: 200, headers: NOINDEX_HEADERS }
      );
    } catch (err) {
      return safeApiError(err, 'Failed to delete webinar.', 'webinars/delete', 500, {
        headers: NOINDEX_HEADERS,
      });
    }
  }

  if (data.action === 'toggleFeatured') {
    try {
      const docRef = adminDb.collection(WEBINARS_COLLECTION).doc(targetId);
      const existingSnap = await docRef.get();
      const baseEvent = existingSnap.exists
        ? normalizeWebinarEvent(existingSnap.data(), targetId)
        : DEFAULT_SYMPOSIUM_EVENTS.find((e) => e.id === targetId);
      if (!baseEvent) {
        return NextResponse.json(
          { error: 'Webinar session not found.' },
          { status: 404, headers: NOINDEX_HEADERS }
        );
      }

      const nextFeatured = data.featured ?? !baseEvent.featured;
      const now = new Date().toISOString();
      const batch = adminDb.batch();

      if (nextFeatured) {
        const allSnap = await adminDb.collection(WEBINARS_COLLECTION).where('featured', '==', true).get();
        allSnap.docs.forEach((d) => {
          if (d.id !== targetId) {
            batch.set(d.ref, { featured: false, updatedAt: now }, { merge: true });
          }
        });
        for (const def of DEFAULT_SYMPOSIUM_EVENTS) {
          if (def.featured && def.id !== targetId) {
            batch.set(
              adminDb.collection(WEBINARS_COLLECTION).doc(def.id),
              { ...def, featured: false, updatedAt: now },
              { merge: true }
            );
          }
        }
      }

      const updated = normalizeWebinarEvent(
        { ...baseEvent, featured: nextFeatured, updatedAt: now },
        targetId
      );
      batch.set(docRef, updated, { merge: true });
      await batch.commit();

      await logAdminAudit({
        actorUid: authResult.actor.uid,
        actorEmail: authResult.actor.email,
        action: 'WEBINAR_FEATURE_TOGGLE',
        target: targetId,
        metadata: { featured: nextFeatured },
      });
      safeRevalidateSymposium();

      return NextResponse.json(
        { ok: true, event: updated },
        { status: 200, headers: NOINDEX_HEADERS }
      );
    } catch (err) {
      return safeApiError(err, 'Failed to update featured webinar.', 'webinars/toggleFeatured', 500, {
        headers: NOINDEX_HEADERS,
      });
    }
  }

  // Default: upsert
  if (!data.title || data.title.trim().length < 3) {
    return NextResponse.json(
      { error: 'Title (min 3 chars) is required.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  try {
    const now = new Date().toISOString();
    const docRef = adminDb.collection(WEBINARS_COLLECTION).doc(targetId);
    const existingSnap = await docRef.get();
    const existingData = existingSnap.exists ? existingSnap.data() : undefined;

    const normalized = normalizeWebinarEvent(
      {
        ...existingData,
        ...data,
        id: targetId,
        createdAt: existingData?.createdAt || now,
        updatedAt: now,
      },
      targetId
    );

    const batch = adminDb.batch();
    if (normalized.featured) {
      const allSnap = await adminDb.collection(WEBINARS_COLLECTION).where('featured', '==', true).get();
      allSnap.docs.forEach((d) => {
        if (d.id !== targetId) {
          batch.set(d.ref, { featured: false, updatedAt: now }, { merge: true });
        }
      });
    }
    batch.set(docRef, normalized, { merge: true });
    await batch.commit();

    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: existingSnap.exists ? 'WEBINAR_UPDATE' : 'WEBINAR_CREATE',
      target: targetId,
      metadata: { title: normalized.title, track: normalized.track, status: normalized.status },
    });
    safeRevalidateSymposium();

    return NextResponse.json(
      { ok: true, event: normalized },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  } catch (err) {
    return safeApiError(err, 'Failed to save webinar event.', 'webinars/upsert', 500, {
      headers: NOINDEX_HEADERS,
    });
  }
}
