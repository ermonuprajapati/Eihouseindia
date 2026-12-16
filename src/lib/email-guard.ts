import { getAdminDb } from '@/config/firebase-admin';

/**
 * Escapes HTML special characters in untrusted or user-supplied text
 * before interpolating into HTML email templates.
 */
export function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Strips CR/LF, control characters, and angle brackets from email header fields
 * (such as sender display names) to prevent header injection.
 */
export function sanitizeHeaderValue(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/[\r\n\u0000-\u001F\u007F<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes an email address (or `"Display Name <email>"` string) to lowercase trimmed address.
 */
export function normalizeEmailAddress(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const angleMatch = /<([^<>]+)>/.exec(trimmed);
  return (angleMatch ? angleMatch[1] : trimmed).trim().toLowerCase();
}

/**
 * Checks Firestore `emailSuppressions` via Admin SDK to block dispatches to
 * addresses that previously hard-bounced or filed a spam complaint.
 */
export async function isEmailSuppressed(
  email: string
): Promise<{ suppressed: boolean; reason?: string }> {
  const normalized = normalizeEmailAddress(email);
  if (!normalized || !normalized.includes('@')) {
    return { suppressed: false };
  }

  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }
  if (!adminDb) {
    return { suppressed: false };
  }

  try {
    const snap = await adminDb.collection('emailSuppressions').doc(normalized).get();
    if (snap && snap.exists) {
      const data = snap.data() as Record<string, unknown> | undefined;
      return {
        suppressed: true,
        reason: typeof data?.reason === 'string' ? data.reason : 'suppressed',
      };
    }
  } catch (err) {
    console.warn('[EMAIL_GUARD] Failed to query emailSuppressions:', err);
  }

  return { suppressed: false };
}

/**
 * Upserts a recipient address into Firestore `emailSuppressions`.
 */
export async function recordEmailSuppression(
  email: string,
  reason: 'bounced' | 'complained',
  details?: Record<string, unknown>
): Promise<void> {
  const normalized = normalizeEmailAddress(email);
  if (!normalized || !normalized.includes('@')) {
    return;
  }

  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }
  if (!adminDb) {
    return;
  }

  const now = new Date().toISOString();
  const bounceMessage =
    typeof details?.bounceMessage === 'string' && details.bounceMessage.trim()
      ? details.bounceMessage.trim()
      : undefined;
  try {
    await adminDb
      .collection('emailSuppressions')
      .doc(normalized)
      .set(
        {
          email: normalized,
          reason,
          ...(bounceMessage ? { bounceReason: bounceMessage } : {}),
          ...(details ? { details } : {}),
          updatedAt: now,
        },
        { merge: true }
      );
  } catch (err) {
    console.warn('[EMAIL_GUARD] Failed to record email suppression:', err);
  }
}

/**
 * Removes an email address from Firestore `emailSuppressions` (used by verified admins
 * to clear a false-positive or resolved bounce suppression).
 */
export async function removeEmailSuppression(
  email: string
): Promise<{ removed: boolean; email: string }> {
  const normalized = normalizeEmailAddress(email);
  if (!normalized || !normalized.includes('@')) {
    return { removed: false, email: normalized };
  }

  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }
  if (!adminDb) {
    throw new Error('Admin database is not configured.');
  }

  const ref = adminDb.collection('emailSuppressions').doc(normalized);
  const snap = await ref.get();
  if (!snap.exists) {
    return { removed: false, email: normalized };
  }
  await ref.delete();
  return { removed: true, email: normalized };
}

/**
 * Writes a tamper-evident administrative security audit event to `adminAuditLogs`.
 */
export async function logAdminAudit(entry: {
  actorUid: string;
  actorEmail: string;
  action: string;
  target?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }
  if (!adminDb) {
    return;
  }

  const now = new Date().toISOString();
  const docId = `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    await adminDb
      .collection('adminAuditLogs')
      .doc(docId)
      .set({
        id: docId,
        actorUid: entry.actorUid,
        actorEmail: entry.actorEmail,
        action: entry.action,
        ...(entry.target ? { target: entry.target } : {}),
        ...(entry.metadata ? { metadata: entry.metadata } : {}),
        createdAt: now,
      });
  } catch (err) {
    console.warn('[EMAIL_GUARD] Failed to write admin audit log:', err);
  }
}

/**
 * Persists outbound email dispatch metadata into Firestore `emailLogs`
 * (keyed by `resendId` when present) so Resend webhooks can track delivery/bounces
 * for transactional and credential emails as well as Admin Mail Suite messages.
 */
export async function logOutboundEmail(entry: {
  resendId?: string;
  to: string;
  from: string;
  subject: string;
  source: string;
  status: string;
}): Promise<void> {
  let adminDb = null;
  try {
    adminDb = getAdminDb();
  } catch {
    adminDb = null;
  }
  if (!adminDb) {
    return;
  }

  const cleanResendId = entry.resendId?.trim() || '';
  const docId =
    cleanResendId || `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();

  try {
    await adminDb
      .collection('emailLogs')
      .doc(docId)
      .set(
        {
          ...(cleanResendId ? { resendId: cleanResendId } : {}),
          to: normalizeEmailAddress(entry.to),
          toRaw: entry.to,
          from: entry.from,
          subject: entry.subject,
          source: entry.source,
          status: entry.status,
          deliveryStatus: entry.status,
          createdAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
  } catch (err) {
    console.warn('[EMAIL_GUARD] Failed to log outbound email:', err);
  }
}
