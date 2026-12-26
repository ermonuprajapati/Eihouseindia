import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue } from '@/config/firestore-field-value';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import { newsletterSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const requestSchema = newsletterSchema.extend({
  source: z.string().trim().min(1).max(60).optional().default('website'),
});

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `newsletter:${getClientIp(request)}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many subscription requests. Please try again later.' },
      { status: 429, headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Enter a valid email address.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Newsletter service is temporarily unavailable.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const subId = `sub_${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 32)}`;

  try {
    await adminDb.collection('newsletterSubscribers').doc(subId).set(
      {
        email: normalizedEmail,
        source: parsed.data.source,
        subscribedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return NextResponse.json(
      { ok: true },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[API Newsletter] Subscription failed:', err);
    return NextResponse.json(
      { error: 'Could not complete subscription right now.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
