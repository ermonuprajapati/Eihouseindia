import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminDb } from '@/config/firebase-admin';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import {
  DEFAULT_SYMPOSIUM_EVENTS,
  WEBINARS_COLLECTION,
  WEBINAR_REGISTRATIONS_COLLECTION,
  buildGoogleCalendarUrl,
  buildIcsContent,
  normalizeWebinarEvent,
  webinarRegistrationSchema,
} from '@/modules/webinar/symposium-catalog';

const MAX_BODY_BYTES = 16 * 1024;
const NOSTORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
};

function safeRevalidateWebinar() {
  for (const path of ['/webinar', '/api/webinars']) {
    try {
      revalidatePath(path);
    } catch {
      // Ignore outside Next.js lifecycle
    }
  }
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = await checkDistributedRateLimit(
    `webinar-register:${clientIp}`,
    12,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many registration requests. Please try again in a few minutes.' },
      {
        status: 429,
        headers: { ...NOSTORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: 'Unable to read request body.' },
      { status: 400, headers: NOSTORE_HEADERS }
    );
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Registration payload is too large.' },
      { status: 413, headers: NOSTORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NOSTORE_HEADERS }
    );
  }

  const parsed = webinarRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please complete all required fields.' },
      { status: 400, headers: NOSTORE_HEADERS }
    );
  }

  const data = parsed.data;
  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Registration service is temporarily unavailable. Please try again shortly.' },
      { status: 503, headers: NOSTORE_HEADERS }
    );
  }

  const now = new Date().toISOString();
  const isProposal = data.type === 'speaker_proposal';
  const normalizedEmail = data.email.trim().toLowerCase();

  try {
    let targetEvent = DEFAULT_SYMPOSIUM_EVENTS.find((e) => e.id === data.webinarId) || null;
    const webinarRef = adminDb.collection(WEBINARS_COLLECTION).doc(data.webinarId);
    const webinarSnap = await webinarRef.get();

    if (webinarSnap.exists) {
      targetEvent = normalizeWebinarEvent(webinarSnap.data(), data.webinarId);
    }

    if (!isProposal && !targetEvent) {
      return NextResponse.json(
        { error: 'The requested symposium session could not be found.' },
        { status: 404, headers: NOSTORE_HEADERS }
      );
    }

    // Deterministic ID per webinar + email for attendees prevents duplicate seat inflation
    const emailHashPart = Buffer.from(normalizedEmail)
      .toString('base64url')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);
    const regId = isProposal
      ? `prop_${Date.now()}_${emailHashPart.slice(0, 16)}`
      : `${data.webinarId}__${emailHashPart}`.slice(0, 128);

    const regRef = adminDb.collection(WEBINAR_REGISTRATIONS_COLLECTION).doc(regId);

    const result = await adminDb.runTransaction(async (tx) => {
      const existingReg = await tx.get(regRef);
      if (!isProposal && existingReg.exists) {
        return { conflict: 'already_registered' as const };
      }

      const freshWebinarSnap = !isProposal ? await tx.get(webinarRef) : null;
      const capacity =
        !isProposal && targetEvent
          ? Number(freshWebinarSnap?.data()?.seatsTotal ?? targetEvent.seatsTotal ?? 0)
          : 0;
      const currentSeats =
        !isProposal && targetEvent
          ? Number(
              freshWebinarSnap?.exists
                ? (freshWebinarSnap.data()?.seatsRegistered ?? targetEvent.seatsRegistered)
                : targetEvent.seatsRegistered
            )
          : 0;

      if (!isProposal && capacity > 0 && currentSeats >= capacity) {
        return { conflict: 'session_full' as const };
      }

      const record = {
        id: regId,
        webinarId: data.webinarId,
        webinarTitle: targetEvent?.title || 'Research Colloquium Proposal',
        name: data.name.trim(),
        email: normalizedEmail,
        organization: data.organization.trim(),
        ...(data.role?.trim() ? { role: data.role.trim() } : {}),
        ...(data.notes?.trim() ? { notes: data.notes.trim() } : {}),
        type: isProposal ? ('speaker_proposal' as const) : ('attendee' as const),
        createdAt: now,
        updatedAt: now,
      };

      tx.set(regRef, record);

      let nextSeatsRegistered = targetEvent?.seatsRegistered || 0;
      if (!isProposal && targetEvent) {
        nextSeatsRegistered = currentSeats + 1;

        if (freshWebinarSnap?.exists) {
          tx.set(
            webinarRef,
            { seatsRegistered: nextSeatsRegistered, updatedAt: now },
            { merge: true }
          );
        } else {
          tx.set(
            webinarRef,
            { ...targetEvent, seatsRegistered: nextSeatsRegistered, updatedAt: now },
            { merge: true }
          );
        }
      }

      return {
        conflict: null,
        record,
        alreadyRegistered: false,
        seatsRegistered: nextSeatsRegistered,
      };
    });

    if (result.conflict === 'already_registered') {
      return NextResponse.json(
        { error: 'This email is already registered for this webinar.' },
        { status: 409, headers: NOSTORE_HEADERS }
      );
    }

    if (result.conflict === 'session_full') {
      return NextResponse.json(
        { error: 'This webinar session is full.' },
        { status: 409, headers: NOSTORE_HEADERS }
      );
    }

    safeRevalidateWebinar();

    return NextResponse.json(
      {
        ok: true,
        alreadyRegistered: result.alreadyRegistered,
        registration: result.record,
        seatsRegistered: result.seatsRegistered,
        calendar: targetEvent
          ? {
              googleUrl: buildGoogleCalendarUrl(targetEvent),
              icsContent: buildIcsContent(targetEvent),
              fileName: `${targetEvent.slug}.ics`,
            }
          : null,
      },
      { status: 200, headers: NOSTORE_HEADERS }
    );
  } catch (err) {
    console.error('Webinar registration error:', err instanceof Error ? err.name : 'Error');
    return NextResponse.json(
      {
        error: 'Failed to process your symposium registration. Please try again.',
      },
      { status: 500, headers: NOSTORE_HEADERS }
    );
  }
}
