import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { getAdminDb } from '@/config/firebase-admin';
import { requireEditorOrAdmin } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { logAdminAudit } from '@/lib/email-guard';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { resolveResendApiKey } from '@/lib/server-secrets';
import type { AdminEmailMessage } from '@/types';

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

export async function POST(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-mail-sync:${authResult.actor.uid}`,
    20,
    5 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many mail sync requests. Please wait a moment.', syncedCount: 0 },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const resend = getResendClient();
    if (!resend) {
      return NextResponse.json(
        { error: 'Resend API key not configured', syncedCount: 0 },
        { status: 503 }
      );
    }

    // List recent inbound emails stored on Resend infrastructure
    const listRes = await resend.emails.receiving.list();
    if (listRes.error) {
      return safeApiError(listRes.error, 'Failed to sync inbound emails from mail provider.', 'admin/mail/sync', 502, {
        extra: { syncedCount: 0 },
      });
    }

    const items = listRes.data?.data || [];
    let syncedCount = 0;
    const adminDb = getAdminDb();
    if (!adminDb) {
      return NextResponse.json(
        { error: 'Firebase Admin not configured', syncedCount: 0 },
        { status: 503 }
      );
    }

    for (const item of items) {
      const emailDocId = `inbound_${item.id}`;

      // Check if already synced in Firestore
      const snap = await adminDb.collection('adminEmails').doc(emailDocId).get();
      const alreadyExists = snap.exists;

      if (!alreadyExists) {
        // Fetch full email content (HTML, text, headers) from Resend
        let bodyHtml = '';
        let bodyText = '';
        let senderEmail = item.from;
        let recipientTo = Array.isArray(item.to) ? item.to.join(', ') : String(item.to || 'info@eihouseindia.in');
        let subject = item.subject || 'Incoming Email';

        try {
          const detailRes = await resend.emails.receiving.get(item.id);
          if (detailRes.data) {
            bodyHtml = detailRes.data.html || '';
            bodyText = detailRes.data.text || '';
            senderEmail = detailRes.data.from || senderEmail;
            subject = detailRes.data.subject || subject;
            if (Array.isArray(detailRes.data.to)) {
              recipientTo = detailRes.data.to.join(', ');
            }
          }
        } catch (detailErr) {
          console.warn(`Could not retrieve full body for email ${item.id}:`, detailErr);
        }

        if (!bodyHtml && !bodyText) {
          bodyText = 'No message content available.';
          bodyHtml = '<p>No message content available.</p>';
        }

        const sanitizedBodyHtml = sanitizeEmailHtml(bodyHtml || `<p>${bodyText}</p>`) || '<p>No message content available.</p>';
        const newEmail: AdminEmailMessage = {
          id: emailDocId,
          resendId: item.id,
          folder: 'inbox',
          from: senderEmail,
          to: recipientTo,
          subject,
          bodyHtml: sanitizedBodyHtml,
          bodyText: bodyText || sanitizedBodyHtml.replace(/<[^>]*>?/gm, ''),
          status: 'unread',
          isStarred: false,
          createdAt: item.created_at || new Date().toISOString(),
          source: 'inbound_webhook',
          tags: ['resend_receiving'],
        };

        const cleanDoc = stripUndefined(newEmail as unknown as Record<string, unknown>);

        await adminDb.collection('adminEmails').doc(emailDocId).set(cleanDoc);

        syncedCount++;
      }
    }

    if (syncedCount > 0) {
      await logAdminAudit({
        actorUid: authResult.actor.uid,
        actorEmail: authResult.actor.email,
        action: 'ADMIN_MAIL_SYNC',
        metadata: { syncedCount, totalReceived: items.length },
      });
    }

    return NextResponse.json({
      success: true,
      syncedCount,
      totalReceived: items.length,
      message: `Successfully synced ${syncedCount} new email(s) from Resend.`,
    });
  } catch (error) {
    return safeApiError(error, 'Failed to sync inbound emails.', 'admin/mail/sync', 500, {
      extra: { syncedCount: 0 },
    });
  }
}
