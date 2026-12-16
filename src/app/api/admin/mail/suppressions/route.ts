import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAdmin, requireEditorOrAdmin } from '@/lib/access-control';
import {
  logAdminAudit,
  normalizeEmailAddress,
  removeEmailSuppression,
} from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const deleteSuppressionSchema = z.object({
  email: z.string().trim().email('Valid email address is required.'),
});

export interface SuppressedRecipientRecord {
  email: string;
  reason: 'bounced' | 'complained' | string;
  bounceReason?: string;
  updatedAt?: string;
  details?: Record<string, unknown>;
}

export interface DeliverabilityMetrics {
  totalSent: number;
  delivered: number;
  opened: number;
  bounced: number;
  complained: number;
  suppressedCount: number;
  deliveredRate: number;
}

export interface AdminAuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target?: string;
  createdAt: string;
}

export async function GET(request: Request) {
  const authResult = await requireEditorOrAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-mail-suppressions-get:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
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
    const { searchParams } = new URL(request.url);
    const includeAudits =
      searchParams.get('includeAudits') === '1' &&
      (authResult.actor.role === 'ADMIN' || authResult.actor.isBootstrapAdmin);

    const [suppSnap, logsSnap, sentAdminSnap, auditSnap] = await Promise.all([
      adminDb
        .collection('emailSuppressions')
        .orderBy('updatedAt', 'desc')
        .limit(250)
        .get()
        .catch(() => adminDb.collection('emailSuppressions').limit(250).get()),
      adminDb
        .collection('emailLogs')
        .orderBy('createdAt', 'desc')
        .limit(500)
        .get()
        .catch(() => adminDb.collection('emailLogs').limit(500).get()),
      adminDb
        .collection('adminEmails')
        .where('folder', '==', 'sent')
        .limit(500)
        .get()
        .catch(() => null),
      includeAudits
        ? adminDb
            .collection('adminAuditLogs')
            .orderBy('createdAt', 'desc')
            .limit(6)
            .get()
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const suppressions: SuppressedRecipientRecord[] = suppSnap.docs.map((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const details =
        data.details && typeof data.details === 'object'
          ? (data.details as Record<string, unknown>)
          : undefined;
      const bounceReason =
        (typeof data.bounceReason === 'string' && data.bounceReason) ||
        (typeof details?.bounceMessage === 'string' && details.bounceMessage) ||
        undefined;
      return {
        email: typeof data.email === 'string' ? data.email : docSnap.id,
        reason: typeof data.reason === 'string' ? data.reason : 'bounced',
        ...(bounceReason ? { bounceReason } : {}),
        ...(typeof data.updatedAt === 'string' ? { updatedAt: data.updatedAt } : {}),
        ...(details ? { details } : {}),
      };
    });

    // Deduplicate outbound records by resendId (or doc ID) across emailLogs and legacy adminEmails
    const statusByKey = new Map<string, string>();
    for (const d of logsSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      const key = typeof data.resendId === 'string' && data.resendId ? data.resendId : d.id;
      const st = String(data.deliveryStatus || data.status || 'sent').toLowerCase();
      statusByKey.set(key, st);
    }
    if (sentAdminSnap) {
      for (const d of sentAdminSnap.docs) {
        const data = d.data() as Record<string, unknown>;
        const key = typeof data.resendId === 'string' && data.resendId ? data.resendId : d.id;
        if (!statusByKey.has(key)) {
          const st = String(data.deliveryStatus || 'sent').toLowerCase();
          statusByKey.set(key, st);
        }
      }
    }

    let delivered = 0;
    let opened = 0;
    let bounced = 0;
    let complained = 0;

    for (const st of statusByKey.values()) {
      if (st === 'bounced') {
        bounced += 1;
      } else if (st === 'complained') {
        complained += 1;
      } else if (st === 'opened' || st === 'clicked') {
        opened += 1;
        delivered += 1;
      } else if (st === 'delivered') {
        delivered += 1;
      }
    }

    const totalSent = statusByKey.size;
    const deliveredRate =
      totalSent > 0 ? Math.round((delivered / totalSent) * 1000) / 10 : 0;

    const metrics: DeliverabilityMetrics = {
      totalSent,
      delivered,
      opened,
      bounced,
      complained,
      suppressedCount: suppressions.length,
      deliveredRate,
    };

    const recentAudits: AdminAuditLogRecord[] = auditSnap
      ? auditSnap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: typeof data.id === 'string' ? data.id : d.id,
            actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
            actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
            action: typeof data.action === 'string' ? data.action : 'ADMIN_ACTION',
            ...(typeof data.target === 'string' ? { target: data.target } : {}),
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : '',
          };
        })
      : [];

    return NextResponse.json({
      success: true,
      metrics,
      suppressions,
      ...(includeAudits ? { recentAudits } : {}),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to load suppressions and metrics',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authResult = await requireAdmin(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-mail-suppressions-del:${authResult.actor.uid}`,
    30,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many suppression modification requests. Please wait.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const queryEmail = searchParams.get('email');
    const body = queryEmail
      ? { email: queryEmail }
      : await request.json().catch(() => null);

    const parsed = deleteSuppressionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Valid email is required.' },
        { status: 400 }
      );
    }

    const normalized = normalizeEmailAddress(parsed.data.email);
    const result = await removeEmailSuppression(normalized);

    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'REMOVE_EMAIL_SUPPRESSION',
      target: normalized,
      metadata: { removed: result.removed },
    });

    return NextResponse.json({
      success: true,
      removed: result.removed,
      email: normalized,
      message: result.removed
        ? `${normalized} removed from suppression list.`
        : `${normalized} was not present on the suppression list.`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to remove suppression' },
      { status: 500 }
    );
  }
}
