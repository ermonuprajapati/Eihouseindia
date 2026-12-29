import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { getAdminDb } from '@/config/firebase-admin';
import { safeApiError } from '@/lib/api-error';
import { normalizeEmailAddress, recordEmailSuppression } from '@/lib/email-guard';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { resolveResendApiKey } from '@/lib/server-secrets';
import type { AdminEmailMessage } from '@/types';

const MAX_WEBHOOK_BYTES = 512 * 1024;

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

function extractEmailsFromField(raw: unknown): string[] {
  const list: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') {
        const cleaned = normalizeEmailAddress(item);
        if (cleaned.includes('@')) list.push(cleaned);
      }
    }
  } else if (typeof raw === 'string') {
    for (const part of raw.split(',')) {
      const cleaned = normalizeEmailAddress(part);
      if (cleaned.includes('@')) list.push(cleaned);
    }
  }
  return Array.from(new Set(list));
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
      return NextResponse.json({ error: 'Webhook payload exceeds size limit.' }, { status: 413 });
    }
    const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim() || '';

    if (!webhookSecret) {
      return NextResponse.json(
        { error: 'Webhook signing secret is not configured on the server.' },
        { status: 503 }
      );
    }

    const svixId = request.headers.get('svix-id') || '';
    const svixTimestamp = request.headers.get('svix-timestamp') || '';
    const svixSignature = request.headers.get('svix-signature') || '';
    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json(
        { error: 'Missing required webhook signature headers.' },
        { status: 401 }
      );
    }

    let payload: Record<string, unknown> = {};
    try {
      const verifier = getResendClient() || new Resend('re_webhook_verifier');
      const verified = verifier.webhooks.verify({
        payload: rawBody,
        headers: {
          id: svixId,
          timestamp: svixTimestamp,
          signature: svixSignature,
        },
        webhookSecret,
      });
      payload = verified as unknown as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Service Unavailable: Admin database is not configured.' },
        { status: 503 }
      );
    }

    // Extract event details
    const eventType = String(payload.type || payload.event || 'email.received');
    const eventData = (payload.data || payload) as Record<string, unknown>;
    const rawResendEmailId = String(eventData.email_id || eventData.id || '').trim();
    const resendEmailId = /^[a-zA-Z0-9_-]{1,128}$/.test(rawResendEmailId) ? rawResendEmailId : '';

    // Handle outbound email events (delivered, opened, bounced, complained, suppressed, clicked, sent)
    if (eventType !== 'email.received') {
      const deliveryStatus = eventType.replace('email.', '');
      const now = new Date().toISOString();
      const discoveredRecipients = new Set<string>(extractEmailsFromField(eventData.to));
      const bounceObj =
        eventData.bounce && typeof eventData.bounce === 'object'
          ? (eventData.bounce as Record<string, unknown>)
          : null;
      const rawBounceReason =
        (typeof bounceObj?.message === 'string' && bounceObj.message.trim()) ||
        (typeof eventData.reason === 'string' && eventData.reason.trim()) ||
        (typeof bounceObj?.subType === 'string' && bounceObj.subType.trim()) ||
        '';
      const bounceReason = rawBounceReason
        ? rawBounceReason.slice(0, 500)
        : eventType === 'email.suppressed'
          ? 'Suppressed by Resend provider suppression list'
          : undefined;

      if (resendEmailId) {
        try {
          const snapshot = await adminDb
            .collection('adminEmails')
            .where('resendId', '==', resendEmailId)
            .limit(1)
            .get();

          if (!snapshot.empty) {
            const docSnap = snapshot.docs[0];
            const data = docSnap.data();
            const existingTags: string[] = Array.isArray(data.tags) ? data.tags : [];
            for (const addr of extractEmailsFromField(data.to)) {
              discoveredRecipients.add(addr);
            }
            await docSnap.ref.update({
              deliveryStatus,
              ...(bounceReason ? { bounceReason } : {}),
              tags: Array.from(new Set([...existingTags, eventType])),
              updatedAt: now,
            });
          }
        } catch (updateErr) {
          console.warn('Could not update adminEmails delivery status:', updateErr);
        }

        try {
          const logRef = adminDb.collection('emailLogs').doc(resendEmailId);
          const logSnap = await logRef.get();
          if (logSnap.exists) {
            const logData = logSnap.data() || {};
            for (const addr of extractEmailsFromField(logData.toRaw || logData.to)) {
              discoveredRecipients.add(addr);
            }
            await logRef.update({
              deliveryStatus,
              status: deliveryStatus,
              ...(bounceReason ? { bounceReason } : {}),
              lastEvent: eventType,
              updatedAt: now,
            });
          }
        } catch (logErr) {
          console.warn('Could not update emailLogs delivery status:', logErr);
        }
      }

      if (
        eventType === 'email.bounced' ||
        eventType === 'email.complained' ||
        eventType === 'email.suppressed'
      ) {
        const suppressionType = eventType === 'email.complained' ? 'complained' : 'bounced';
        const resolvedReason =
          bounceReason ||
          (eventType === 'email.suppressed'
            ? 'Suppressed by Resend provider suppression list'
            : 'Hard bounce');
        for (const recipient of discoveredRecipients) {
          await recordEmailSuppression(recipient, suppressionType, {
            reason: resolvedReason,
            bounceMessage: resolvedReason,
            resendId: resendEmailId || undefined,
            eventType,
            ...(bounceObj ? { bounce: bounceObj } : {}),
          });
        }
      }

      return NextResponse.json({
        received: true,
        event: eventType,
        message: `Outbound event ${eventType} logged successfully`,
      });
    }

    // Process Inbound Email (email.received)
    let from = String(eventData.from || 'sender@example.com');
    const to = Array.isArray(eventData.to)
      ? eventData.to.join(', ')
      : String(eventData.to || 'info@eihouseindia.in');
    let subject = String(eventData.subject || 'Incoming Email');
    let bodyHtml = String(eventData.html || '');
    let bodyText = String(eventData.text || '');

    // If body is missing but we have an email_id, fetch full content from Resend Received Emails API
    if ((!bodyHtml && !bodyText) && resendEmailId) {
      const resend = getResendClient();
      if (resend) {
        try {
          const fetched = await resend.emails.receiving.get(resendEmailId);
          if (fetched.data) {
            from = fetched.data.from || from;
            subject = fetched.data.subject || subject;
            bodyHtml = fetched.data.html || '';
            bodyText = fetched.data.text || '';
            if (Array.isArray(fetched.data.to)) {
              // override to if present
            }
          }
        } catch (fetchErr) {
          console.warn('Failed to retrieve full email from Resend API:', fetchErr);
        }
      }
    }

    if (!bodyHtml && !bodyText) {
      bodyText = String(eventData.snippet || 'No message content provided.');
      bodyHtml = `<p>${bodyText}</p>`;
    }

    const sanitizedBodyHtml = sanitizeEmailHtml(bodyHtml || `<p>${bodyText}</p>`) || '<p>No message content provided.</p>';
    const emailId = resendEmailId ? `inbound_${resendEmailId}` : `inbound_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newRecord: AdminEmailMessage = {
      id: emailId,
      folder: 'inbox',
      from,
      to,
      subject,
      bodyHtml: sanitizedBodyHtml,
      bodyText: bodyText || sanitizedBodyHtml.replace(/<[^>]*>?/gm, ''),
      status: 'unread',
      isStarred: false,
      createdAt: new Date().toISOString(),
      source: 'inbound_webhook',
      tags: [eventType],
      ...(resendEmailId ? { resendId: resendEmailId } : {}),
    };

    const docData = stripUndefined(newRecord as unknown as Record<string, unknown>);
    await adminDb.collection('adminEmails').doc(emailId).set(docData);

    return NextResponse.json({
      received: true,
      id: emailId,
      message: 'Inbound email received and saved to admin inbox',
    });
  } catch (error) {
    return safeApiError(error, 'Failed to process inbound email webhook.', 'webhooks/resend', 500);
  }
}

// Support GET for Resend webhook ping / health check verification
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    endpoint: '/api/webhooks/resend',
    service: 'EI HOUSE Resend Inbound Receiver',
    timestamp: new Date().toISOString(),
  });
}
