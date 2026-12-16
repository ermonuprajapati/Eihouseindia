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

  let body: unknown;
  try {
    body = await request.json();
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
      const freshWebinarSnap = !isProposal ? await tx.get(webinarRef) : null;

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
        createdAt: existingReg.exists
          ? String(existingReg.data()?.createdAt || now)
          : now,
        updatedAt: now,
      };

      tx.set(regRef, record, { merge: true });

      let nextSeatsRegistered = targetEvent?.seatsRegistered || 0;
      if (!isProposal && !existingReg.exists && targetEvent) {
        const currentSeats = freshWebinarSnap?.exists
          ? Number(freshWebinarSnap.data()?.seatsRegistered ?? targetEvent.seatsRegistered)
          : targetEvent.seatsRegistered;
        nextSeatsRegistered = Math.min(targetEvent.seatsTotal, currentSeats + 1);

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
        record,
        alreadyRegistered: existingReg.exists,
        seatsRegistered: nextSeatsRegistered,
      };
    });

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
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Failed to process your symposium registration.',
      },
      { status: 500, headers: NOSTORE_HEADERS }
    );
  }
}
