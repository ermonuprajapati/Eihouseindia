import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { SITE_CONFIG } from '@/config/site';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import {
  isEmailSuppressed,
  logAdminAudit,
  logOutboundEmail,
  normalizeEmailAddress,
  sanitizeHeaderValue,
} from '@/lib/email-guard';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { resolveResendApiKey } from '@/lib/server-secrets';
import type { AdminEmailMessage, EmailFolder } from '@/types';

const emailAddressSchema = z.string().email();

const sendAdminMailSchema = z.object({
  to: z.string().trim().min(1, 'Recipient address is required.').max(1000),
  subject: z.string().trim().min(1, 'Email subject is required.').max(300),
  bodyHtml: z.string().max(200_000).optional(),
  bodyText: z.string().max(100_000).optional(),
  cc: z.string().max(1000).optional(),
  bcc: z.string().max(1000).optional(),
  fromName: z.string().max(80, 'Sender display name must be 80 characters or fewer.').optional(),
  fromAccount: z.enum(['info', 'admin', 'founder']).default('info'),
  inReplyTo: z.string().max(200).optional(),
});

function parseAndValidateEmailList(raw: string): { valid: true; emails: string[] } | { valid: false; invalidValue: string } {
  const parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { valid: false, invalidValue: raw };
  }
  const normalized: string[] = [];
  for (const part of parts) {
    if (/[\r\n]/.test(part)) {
      return { valid: false, invalidValue: part };
    }
    const candidate = normalizeEmailAddress(part);
    const check = emailAddressSchema.safeParse(candidate);
    if (!check.success) {
      return { valid: false, invalidValue: part };
    }
    normalized.push(check.data);
  }
  return { valid: true, emails: normalized };
}

function getResendClient(): Resend | null {
  const apiKey = resolveResendApiKey();
  return apiKey ? new Resend(apiKey) : null;
}

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = val;
    }
  }
  return clean;
}

export async function GET(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }
  const rate = await checkDistributedRateLimit(
    `admin-mail-get:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many mail list requests. Please wait shortly.', emails: [] },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    const folder = (searchParams.get('folder') || 'all') as EmailFolder | 'all';
    const filter = searchParams.get('filter') || 'all'; // 'all' | 'unread' | 'starred'
    const searchQuery = (searchParams.get('q') || '').toLowerCase().trim();

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        {
          success: false,
          error: 'Service Unavailable: Admin database is not configured.',
          emails: [],
          resendConfigured: Boolean(getResendClient()),
        },
        { status: 503 }
      );
    }

    const emails: AdminEmailMessage[] = [];
    const q = adminDb.collection('adminEmails').orderBy('createdAt', 'desc').limit(200);
    const snapshot = await q.get();
    snapshot.forEach((d) => {
      emails.push({ id: d.id, ...d.data() } as AdminEmailMessage);
    });

    let filtered = emails;
    if (folder !== 'all') {
      filtered = filtered.filter((m) => (m.folder || 'inbox') === folder);
    }
    if (filter === 'unread') {
      filtered = filtered.filter((m) => m.status === 'unread');
    } else if (filter === 'starred') {
      filtered = filtered.filter((m) => Boolean(m.isStarred));
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (m) =>
          m.subject?.toLowerCase().includes(searchQuery) ||
          m.from?.toLowerCase().includes(searchQuery) ||
          m.to?.toLowerCase().includes(searchQuery) ||
          m.bodyText?.toLowerCase().includes(searchQuery)
      );
    }

    return NextResponse.json({
      success: true,
      emails: filtered,
      total: filtered.length,
      resendConfigured: Boolean(getResendClient()),
    });
  } catch (error) {
    return safeApiError(error, 'Failed to fetch admin emails.', 'admin/mail/get', 500, {
      extra: {
        success: false,
        emails: [],
        resendConfigured: Boolean(getResendClient()),
      },
    });
  }
}

export async function POST(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-mail:${authResult.actor.uid}`,
    30,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many outbound email requests. Please wait before sending more.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Service Unavailable: Admin database is not configured.' },
      { status: 503 }
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = sendAdminMailSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid email payload' },
        { status: 400 }
      );
    }

    const { to, subject, bodyHtml, bodyText, cc, bcc, fromName, fromAccount, inReplyTo } = parsed.data;
    if (!bodyHtml && !bodyText) {
      return NextResponse.json({ error: 'Missing required email body (bodyHtml or bodyText)' }, { status: 400 });
    }

    const toParsed = parseAndValidateEmailList(to);
    if (!toParsed.valid) {
      return NextResponse.json(
        { error: `Invalid recipient email address in To: ${toParsed.invalidValue}` },
        { status: 400 }
      );
    }

    let ccEmails: string[] = [];
    if (cc && cc.trim()) {
      const ccParsed = parseAndValidateEmailList(cc);
      if (!ccParsed.valid) {
        return NextResponse.json(
          { error: `Invalid recipient email address in CC: ${ccParsed.invalidValue}` },
          { status: 400 }
        );
      }
      ccEmails = ccParsed.emails;
    }

    let bccEmails: string[] = [];
    if (bcc && bcc.trim()) {
      const bccParsed = parseAndValidateEmailList(bcc);
      if (!bccParsed.valid) {
        return NextResponse.json(
          { error: `Invalid recipient email address in BCC: ${bccParsed.invalidValue}` },
          { status: 400 }
        );
      }
      bccEmails = bccParsed.emails;
    }

    const allRecipients = Array.from(new Set([...toParsed.emails, ...ccEmails, ...bccEmails]));
    const suppressedFound: Array<{ email: string; reason: string }> = [];
    for (const recipient of allRecipients) {
      const suppression = await isEmailSuppressed(recipient);
      if (suppression.suppressed) {
        suppressedFound.push({
          email: recipient,
          reason: suppression.reason || 'bounced',
        });
      }
    }
    if (suppressedFound.length > 0) {
      return NextResponse.json(
        {
          error: `Blocked send: suppressed recipient(s) due to prior bounce/complaint: ${suppressedFound.map((s) => `${s.email} (${s.reason})`).join(', ')}`,
          suppressedEmails: suppressedFound,
        },
        { status: 422 }
      );
    }

    const safeFromName = fromName ? sanitizeHeaderValue(fromName).slice(0, 80) : '';
    const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    if (!safeSubject) {
      return NextResponse.json({ error: 'Email subject cannot be empty.' }, { status: 400 });
    }

    const resend = getResendClient();

    // Configure sender identity and replyTo based on chosen account (info, admin, founder)
    let senderDisplay = `${SITE_CONFIG.name} <info@eihouseindia.in>`;
    let replyToEmail = 'info@eihouseindia.in';

    if (fromAccount === 'founder') {
      senderDisplay = safeFromName
        ? `${safeFromName} <founder@eihouseindia.in>`
        : 'Monu Prajapati | Founder EI HOUSE <founder@eihouseindia.in>';
      replyToEmail = 'founder@eihouseindia.in';
    } else if (fromAccount === 'admin') {
      senderDisplay = safeFromName
        ? `${safeFromName} <admin@eihouseindia.in>`
        : 'EI HOUSE Admin & Billing <admin@eihouseindia.in>';
      replyToEmail = 'admin@eihouseindia.in';
    } else {
      senderDisplay = safeFromName
        ? `${safeFromName} <info@eihouseindia.in>`
        : process.env.RESEND_FROM_EMAIL || `${SITE_CONFIG.name} <info@eihouseindia.in>`;
      replyToEmail = 'info@eihouseindia.in';
    }

    let resendId: string | undefined = undefined;

    const sanitizedHtml = bodyHtml ? sanitizeEmailHtml(bodyHtml) : `<p>${bodyText || ''}</p>`;

    if (resend) {
      const emailHtml = sanitizedHtml;
      const emailText = bodyText || sanitizedHtml.replace(/<[^>]*>?/gm, '');

      const payload: {
        from: string;
        to: string | string[];
        subject: string;
        html: string;
        text?: string;
        cc?: string[];
        bcc?: string[];
        replyTo?: string;
      } = {
        from: senderDisplay,
        to: toParsed.emails.length === 1 ? toParsed.emails[0] : toParsed.emails,
        subject: safeSubject,
        html: emailHtml,
        text: emailText,
        replyTo: replyToEmail,
      };

      if (ccEmails.length > 0) {
        payload.cc = ccEmails;
      }
      if (bccEmails.length > 0) {
        payload.bcc = bccEmails;
      }

      const sendResponse = await resend.emails.send(payload as Parameters<typeof resend.emails.send>[0]);
      if (sendResponse.error) {
        return safeApiError(sendResponse.error, 'Email provider rejected the send request.', 'admin/mail/resend', 502);
      }
      resendId = sendResponse.data?.id;

      await logOutboundEmail({
        resendId,
        to: toParsed.emails.join(', '),
        from: senderDisplay,
        subject: safeSubject,
        source: 'composer',
        status: 'sent',
      });
    }

    const emailId = `mail_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newRecord: AdminEmailMessage = {
      id: emailId,
      folder: 'sent',
      from: senderDisplay,
      to: toParsed.emails.join(', '),
      subject: safeSubject,
      bodyHtml: sanitizedHtml,
      bodyText: bodyText || sanitizedHtml.replace(/<[^>]*>?/gm, ''),
      status: 'read',
      deliveryStatus: resend ? 'sent' : undefined,
      isStarred: false,
      createdAt: new Date().toISOString(),
      source: 'composer',
      replyTo: replyToEmail,
      tags: [fromAccount],
      ...(ccEmails.length > 0 ? { cc: ccEmails.join(', ') } : {}),
      ...(bccEmails.length > 0 ? { bcc: bccEmails.join(', ') } : {}),
      ...(resendId ? { resendId } : {}),
      ...(inReplyTo ? { inReplyTo } : {}),
    };

    const docData = stripUndefined(newRecord as unknown as Record<string, unknown>);
    await adminDb.collection('adminEmails').doc(emailId).set(docData);

    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'ADMIN_MAIL_DISPATCH',
      target: toParsed.emails.join(', '),
      metadata: {
        emailId,
        fromAccount,
        resendId: resendId || null,
        ccCount: ccEmails.length,
        bccCount: bccEmails.length,
      },
    });

    return NextResponse.json({
      success: true,
      message: resend ? 'Email sent successfully via Resend' : 'Email saved in local sent box (Resend unconfigured)',
      email: newRecord,
      resendDispatched: Boolean(resend),
    });
  } catch (error) {
    return safeApiError(error, 'Internal server error while sending email.', 'admin/mail/post', 500);
  }
}
