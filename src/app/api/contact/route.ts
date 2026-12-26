import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue } from '@/config/firestore-field-value';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAuth } from '@/lib/access-control';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';
import { contactSchema } from '@/lib/validation';
import { sendEditorialEmail } from '@/modules/email/email-service';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = await checkDistributedRateLimit(
    `contact-submit:${actor.uid}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many inquiry submissions. Please wait a few minutes and try again.' },
      { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = contactSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Please check the form fields.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Inquiry service is temporarily unavailable on this server.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const isStaff = actor.role === 'ADMIN' || actor.role === 'EDITOR' || actor.isBootstrapAdmin;
  const cleanEmail = isStaff
    ? parsed.data.email.trim().toLowerCase()
    : (actor.email || parsed.data.email).trim().toLowerCase();
  const msgId = `msg_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

  try {
    await adminDb.collection('contactMessages').doc(msgId).set({
      id: msgId,
      userId: actor.uid,
      name: parsed.data.name.trim(),
      email: cleanEmail,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
      status: 'PENDING',
      createdAt: FieldValue.serverTimestamp(),
    });

    // Non-blocking executive desk notification
    void sendEditorialEmail({
      to: getBootstrapAdminEmail(),
      event: 'ADMIN_CONTACT_INQUIRY',
      recipientName: 'Monu Prajapati',
      senderName: parsed.data.name.trim(),
      senderEmail: cleanEmail,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    }).catch((err) => console.warn('Inquiry notification email dispatch:', err));

    return NextResponse.json(
      { ok: true, id: msgId },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[API Contact] Submission failed:', err);
    return NextResponse.json(
      { error: 'Unable to submit inquiry right now. Please try again shortly.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
