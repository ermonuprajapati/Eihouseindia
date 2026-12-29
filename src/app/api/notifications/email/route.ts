import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendEditorialEmail } from '@/modules/email/email-service';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';
import { requireAuth } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

const emailRequestSchema = z.object({
  to: z.string().email().optional(),
  event: z.enum([
    'WELCOME',
    'WELCOME_FEEDBACK',
    'EMAIL_VERIFICATION_NOTICE',
    'ARTICLE_SUBMITTED',
    'ARTICLE_APPROVED',
    'ARTICLE_REJECTED',
    'CHANGES_REQUESTED',
    'ACCOUNT_NOTICE',
    'ADMIN_POST_SUBMITTED',
    'ADMIN_CONTACT_INQUIRY',
    'ADMIN_INQUIRY_REPLY',
    'PAYMENT_RECEIPT',
    'SUBSCRIPTION_RECEIPT',
    'COURSE_ACCESS',
  ]),
  recipientName: z.string().min(1).max(100),
  articleTitle: z.string().max(160).optional(),
  articleSlug: z.string().max(140).optional(),
  reason: z.string().max(500).optional(),
  customMessage: z.string().max(2000).optional(),
  senderName: z.string().max(120).optional(),
  senderEmail: z.string().email().optional(),
  subject: z.string().max(200).optional(),
  message: z.string().max(5000).optional(),
  authorName: z.string().max(120).optional(),
  authorEmail: z.string().email().optional(),
  category: z.string().max(100).optional(),
  excerpt: z.string().max(1000).optional(),
  orderId: z.string().max(100).optional(),
  amount: z.string().max(60).optional(),
  currency: z.string().max(10).optional(),
  planName: z.string().max(120).optional(),
  courseName: z.string().max(160).optional(),
  invoiceUrl: z
    .string()
    .url()
    .refine((val) => {
      try {
        const parsed = new URL(val);
        return (
          parsed.protocol === 'https:' &&
          (parsed.hostname === 'eihouseindia.in' || parsed.hostname === 'www.eihouseindia.in')
        );
      } catch {
        return false;
      }
    }, 'URL must use https:// on eihouseindia.in')
    .optional(),
  fromAccount: z.enum(['info', 'admin', 'founder']).optional(),
  feedbackUrl: z
    .string()
    .url()
    .refine((val) => {
      try {
        const parsed = new URL(val);
        return (
          parsed.protocol === 'https:' &&
          (parsed.hostname === 'eihouseindia.in' || parsed.hostname === 'www.eihouseindia.in')
        );
      } catch {
        return false;
      }
    }, 'URL must use https:// on eihouseindia.in')
    .optional(),
  isLocalhostTest: z.boolean().optional(),
});

const ADMIN_OR_EDITOR_EVENTS = new Set([
  'PAYMENT_RECEIPT',
  'SUBSCRIPTION_RECEIPT',
  'COURSE_ACCESS',
  'ADMIN_INQUIRY_REPLY',
  'ARTICLE_APPROVED',
  'ARTICLE_REJECTED',
  'CHANGES_REQUESTED',
  'ACCOUNT_NOTICE',
]);

const ADMIN_DESK_EVENTS = new Set(['ADMIN_POST_SUBMITTED', 'ADMIN_CONTACT_INQUIRY']);

// Cache recently dispatched welcome emails to prevent duplicate sends during fast reloads
const sentWelcomeCache = new Set<string>();

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const { actor } = authResult;
  const isStaff = actor.role === 'ADMIN' || actor.role === 'EDITOR' || actor.isBootstrapAdmin;

  const rate = await checkDistributedRateLimit(`email:${actor.uid}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many email notification requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = emailRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid email payload' },
        { status: 400 }
      );
    }

    const { event } = parsed.data;

    if (ADMIN_OR_EDITOR_EVENTS.has(event) && !isStaff) {
      return NextResponse.json(
        { error: 'Forbidden: Requires EDITOR or ADMIN role for this notification event.' },
        { status: 403 }
      );
    }

    let targetTo = parsed.data.to?.trim() || '';
    if (ADMIN_DESK_EVENTS.has(event)) {
      // Never allow arbitrary recipient override on internal admin desk notifications
      targetTo = getBootstrapAdminEmail();
    } else if (!isStaff) {
      // Standard users may only trigger self-notifications to their verified account email
      if (!actor.email || (targetTo && targetTo.toLowerCase() !== actor.email.toLowerCase())) {
        return NextResponse.json(
          { error: 'Forbidden: Recipient email must match authenticated user email.' },
          { status: 403 }
        );
      }
      targetTo = actor.email;
    }

    if (!targetTo) {
      return NextResponse.json({ error: 'Recipient email address is required.' }, { status: 400 });
    }

    if (event === 'WELCOME' || event === 'WELCOME_FEEDBACK') {
      const normalizedTo = targetTo.trim().toLowerCase();
      if (sentWelcomeCache.has(normalizedTo)) {
        return NextResponse.json(
          { sent: true, provider: 'resend' },
          { status: 200 }
        );
      }
      if (sentWelcomeCache.size >= 1000) {
        sentWelcomeCache.clear();
      }
      sentWelcomeCache.add(normalizedTo);
    }

    const hostHeader = request.headers.get('host') || new URL(request.url).host || '';
    const allowLocalhostSimulation =
      Boolean(parsed.data.isLocalhostTest) &&
      process.env.NODE_ENV !== 'production' &&
      (hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1'));

    const result = await sendEditorialEmail({
      ...parsed.data,
      to: targetTo,
      ...(ADMIN_DESK_EVENTS.has(event) && !isStaff && actor.email
        ? {
            senderEmail: parsed.data.senderEmail ? actor.email : undefined,
            authorEmail: parsed.data.authorEmail ? actor.email : undefined,
          }
        : {}),
      isLocalhostTest: allowLocalhostSimulation,
    });
    if (!result.sent) {
      console.warn('[notifications/email] Dispatch unsuccessful:', result.reason || 'unknown');
      return NextResponse.json(
        { sent: false, provider: result.provider, error: 'Failed to send email notification.' },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { sent: true, provider: result.provider, id: result.id },
      { status: 200 }
    );
  } catch (error) {
    return safeApiError(error, 'Failed to process email notification.', 'notifications/email', 500);
  }
}
