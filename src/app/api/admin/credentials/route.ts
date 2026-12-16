import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { authorizeRequest } from '@/lib/access-control';
import { logAdminAudit } from '@/lib/email-guard';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  computeSourceKeyHash,
  CREDENTIAL_CATEGORIES,
  isValidCertificateId,
  normalizeCertificateId,
} from '@/modules/certificates/certificate-verify';
import {
  getEligibleCandidates,
  issueUniversalCredential,
  listCredentialStatuses,
  retryCredentialSentStatusUpdate,
  revokeCredentialById,
} from '@/modules/certificates/credential-issuer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store, max-age=0',
};

const adminCredentialActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.enum(['issue', 'rotate', 'retryPdf', 'retryEmail']),
    eventId: z.string().trim().min(1).max(120),
    category: z.enum(CREDENTIAL_CATEGORIES),
    credentialTitle: z.string().trim().min(2).max(240),
    participantName: z.string().trim().min(2).max(160),
    recipientEmail: z.string().trim().email().max(180),
    issueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO YYYY-MM-DD issueDate.'),
    dateText: z.string().trim().max(80).optional(),
    attendanceText: z.string().trim().max(64).optional(),
    expectedCertificateId: z
      .string()
      .optional()
      .transform((v) => (typeof v === 'string' && v.trim().length > 0 ? normalizeCertificateId(v) : undefined))
      .refine((v) => v === undefined || isValidCertificateId(v), 'Invalid expected Certificate ID format.'),
    templateKey: z.string().trim().max(80).optional(),
    skipPdf: z.boolean().optional(),
    skipEmail: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('revoke'),
    certificateId: z
      .string()
      .transform((v) => normalizeCertificateId(v))
      .refine((v) => isValidCertificateId(v), 'Invalid Certificate ID format.'),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal('retrySentStatus'),
    certificateId: z
      .string()
      .transform((v) => normalizeCertificateId(v))
      .refine((v) => isValidCertificateId(v), 'Invalid Certificate ID format.'),
  }),
  z.object({
    action: z.literal('rejectCandidate'),
    eventId: z.string().trim().min(1).max(120),
    category: z.enum(CREDENTIAL_CATEGORIES),
    recipientEmail: z.string().trim().email().max(180),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal('restoreCandidate'),
    eventId: z.string().trim().min(1).max(120),
    category: z.enum(CREDENTIAL_CATEGORIES),
    recipientEmail: z.string().trim().email().max(180),
  }),
]);

const CANDIDATE_DECISIONS_COLLECTION = 'credential_candidate_decisions';

function safeGetDecisionDb() {
  try {
    return getAdminDb();
  } catch {
    return null;
  }
}

async function loadCandidateDecisionMap(
  candidates: Array<{ category: (typeof CREDENTIAL_CATEGORIES)[number]; eventId: string; recipientEmail: string }>
): Promise<Map<string, { decision: 'REJECTED'; reason: string | null }>> {
  const map = new Map<string, { decision: 'REJECTED'; reason: string | null }>();
  if (candidates.length === 0) return map;
  const adminDb = safeGetDecisionDb();
  if (!adminDb) return map;

  try {
    const hashes = candidates.map((c) => computeSourceKeyHash(c.category, c.eventId, c.recipientEmail));
    const snaps = await Promise.all(
      hashes.map((h) => adminDb.collection(CANDIDATE_DECISIONS_COLLECTION).doc(h).get().catch(() => null))
    );
    snaps.forEach((snap, idx) => {
      if (snap && snap.exists) {
        const data = snap.data();
        if (data?.decision === 'REJECTED') {
          map.set(hashes[idx], {
            decision: 'REJECTED',
            reason: typeof data.reason === 'string' ? data.reason : null,
          });
        }
      }
    });
  } catch {
    // Non-fatal read fallback
  }
  return map;
}

/**
 * GET /api/admin/credentials
 * Admin-only endpoint to preview eligible candidates (`view=eligible`)
 * and inspect safe CredentialRegistry delivery/verification statuses (`view=status` or `view=all`).
 */
export async function GET(request: Request) {
  const authResult = await authorizeRequest(request, {
    allowedRoles: ['ADMIN'],
    allowInternalSecret: false,
  });

  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    authResult.response.headers.set('Cache-Control', 'no-store, max-age=0');
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-credentials-get:${authResult.actor.uid}`,
    60,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many credential workspace requests. Please wait and try again.' },
      {
        status: 429,
        headers: { ...NOINDEX_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  const url = new URL(request.url);
  const view = (url.searchParams.get('view') || 'all').trim().toLowerCase();
  const limitParam = Number(url.searchParams.get('limit') || '100');
  const safeLimit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 250) : 100;

  if (view === 'eligible') {
    const eligibleRes = await getEligibleCandidates();
    const decisions = await loadCandidateDecisionMap(eligibleRes.eligible);
    const enrichedEligible = eligibleRes.eligible.map((item) => {
      const hash = computeSourceKeyHash(item.category, item.eventId, item.recipientEmail);
      const dec = decisions.get(hash);
      return {
        ...item,
        adminDecision: dec ? dec.decision : null,
        adminDecisionReason: dec ? dec.reason : null,
      };
    });
    return NextResponse.json(
      { ...eligibleRes, eligible: enrichedEligible },
      {
        status: eligibleRes.ok ? 200 : 502,
        headers: NOINDEX_HEADERS,
      }
    );
  }

  if (view === 'status') {
    const statusRes = await listCredentialStatuses(safeLimit);
    return NextResponse.json(statusRes, {
      status: statusRes.ok ? 200 : 502,
      headers: NOINDEX_HEADERS,
    });
  }

  const [eligibleRes, statusRes] = await Promise.all([
    getEligibleCandidates(),
    listCredentialStatuses(safeLimit),
  ]);
  const decisions = await loadCandidateDecisionMap(eligibleRes.eligible);
  const enrichedEligible = eligibleRes.eligible.map((item) => {
    const hash = computeSourceKeyHash(item.category, item.eventId, item.recipientEmail);
    const dec = decisions.get(hash);
    return {
      ...item,
      adminDecision: dec ? dec.decision : null,
      adminDecisionReason: dec ? dec.reason : null,
    };
  });

  const anyOk = eligibleRes.ok || statusRes.ok;
  return NextResponse.json(
    {
      ok: eligibleRes.ok && statusRes.ok,
      systemStatus: eligibleRes.systemStatus,
      approvedTemplateConfigured: eligibleRes.approvedTemplateConfigured,
      totalScanned: eligibleRes.totalScanned,
      eligible: enrichedEligible,
      eligibleCode: eligibleRes.code || null,
      unverifiedConditions: eligibleRes.unverifiedConditions || [],
      eligibleError: eligibleRes.ok ? null : eligibleRes.message || 'Unable to load eligible candidates.',
      initialized: statusRes.initialized,
      credentials: statusRes.credentials,
      statusError: statusRes.ok ? null : statusRes.message || 'Unable to load credential registry.',
    },
    {
      status: anyOk ? 200 : 502,
      headers: NOINDEX_HEADERS,
    }
  );
}

/**
 * POST /api/admin/credentials
 * Admin-only Node.js orchestrator endpoint for issuing, rotating, or revoking universal credentials.
 */
export async function POST(request: Request) {
  const authResult = await authorizeRequest(request, {
    allowedRoles: ['ADMIN'],
    allowInternalSecret: false,
  });

  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    authResult.response.headers.set('Cache-Control', 'no-store, max-age=0');
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `admin-credentials-post:${authResult.actor.uid}`,
    30,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many credential action requests. Please wait and try again.' },
      {
        status: 429,
        headers: { ...NOINDEX_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const parsed = adminCredentialActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid credential payload.' },
      { status: 400, headers: NOINDEX_HEADERS }
    );
  }

  const payload = parsed.data;
  if (payload.action === 'revoke') {
    const res = await revokeCredentialById(payload.certificateId, payload.reason);
    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'CREDENTIAL_REVOKE',
      target: payload.certificateId,
      metadata: { ok: res.ok, reason: payload.reason },
    });
    return NextResponse.json(res, {
      status: res.ok ? 200 : 502,
      headers: NOINDEX_HEADERS,
    });
  }

  if (payload.action === 'retrySentStatus') {
    const res = await retryCredentialSentStatusUpdate(payload.certificateId);
    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'CREDENTIAL_RETRY_SENT_STATUS',
      target: payload.certificateId,
      metadata: { ok: res.ok, outcome: res.outcome },
    });
    return NextResponse.json(res, {
      status: res.ok ? 200 : res.outcome === 'ERROR' ? 400 : 502,
      headers: NOINDEX_HEADERS,
    });
  }

  if (payload.action === 'rejectCandidate') {
    const adminDb = safeGetDecisionDb();
    if (!adminDb) {
      return NextResponse.json(
        { ok: false, outcome: 'ERROR', message: 'Firebase Admin database is not configured.' },
        { status: 503, headers: NOINDEX_HEADERS }
      );
    }
    const sourceKeyHash = computeSourceKeyHash(payload.category, payload.eventId, payload.recipientEmail);
    await adminDb.collection(CANDIDATE_DECISIONS_COLLECTION).doc(sourceKeyHash).set({
      sourceKeyHash,
      decision: 'REJECTED',
      reason: payload.reason.trim(),
      decidedByUid: authResult.actor.uid,
      decidedByRole: authResult.actor.role,
      updatedAt: new Date().toISOString(),
    });
    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'CREDENTIAL_REJECT_CANDIDATE',
      target: payload.recipientEmail,
      metadata: { category: payload.category, eventId: payload.eventId, reason: payload.reason.trim() },
    });
    return NextResponse.json(
      {
        ok: true,
        outcome: 'CANDIDATE_REJECTED',
        message: 'Candidate issuance rejected and audit-logged cleanly.',
      },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  }

  if (payload.action === 'restoreCandidate') {
    const adminDb = safeGetDecisionDb();
    if (!adminDb) {
      return NextResponse.json(
        { ok: false, outcome: 'ERROR', message: 'Firebase Admin database is not configured.' },
        { status: 503, headers: NOINDEX_HEADERS }
      );
    }
    const sourceKeyHash = computeSourceKeyHash(payload.category, payload.eventId, payload.recipientEmail);
    await adminDb.collection(CANDIDATE_DECISIONS_COLLECTION).doc(sourceKeyHash).delete();
    await logAdminAudit({
      actorUid: authResult.actor.uid,
      actorEmail: authResult.actor.email,
      action: 'CREDENTIAL_RESTORE_CANDIDATE',
      target: payload.recipientEmail,
      metadata: { category: payload.category, eventId: payload.eventId },
    });
    return NextResponse.json(
      {
        ok: true,
        outcome: 'CANDIDATE_RESTORED',
        message: 'Candidate approval restored cleanly.',
      },
      { status: 200, headers: NOINDEX_HEADERS }
    );
  }

  // Enforce candidate rejection guard on new issuance when Admin DB is active
  if (payload.action === 'issue') {
    const adminDb = safeGetDecisionDb();
    if (adminDb) {
      const sourceKeyHash = computeSourceKeyHash(payload.category, payload.eventId, payload.recipientEmail);
      const decisionSnap = await adminDb
        .collection(CANDIDATE_DECISIONS_COLLECTION)
        .doc(sourceKeyHash)
        .get()
        .catch(() => null);
      if (decisionSnap?.exists && decisionSnap.data()?.decision === 'REJECTED') {
        return NextResponse.json(
          {
            ok: false,
            outcome: 'REJECTED_BY_ADMIN',
            message:
              'Candidate issuance was rejected by an administrator. Restore approval before issuing.',
          },
          { status: 409, headers: NOINDEX_HEADERS }
        );
      }
    }
  }

  const result = await issueUniversalCredential({
    eventId: payload.eventId,
    category: payload.category,
    credentialTitle: payload.credentialTitle,
    participantName: payload.participantName,
    recipientEmail: payload.recipientEmail,
    issueDate: payload.issueDate,
    dateText: payload.dateText,
    attendanceText: payload.category === 'WEBINAR' ? payload.attendanceText : undefined,
    expectedCertificateId: payload.expectedCertificateId,
    templateKey: payload.templateKey,
    forceRotate: payload.action === 'rotate',
    skipPdf: payload.skipPdf,
    skipEmail: payload.skipEmail,
  });

  await logAdminAudit({
    actorUid: authResult.actor.uid,
    actorEmail: authResult.actor.email,
    action: `CREDENTIAL_${payload.action.toUpperCase()}`,
    target: payload.recipientEmail,
    metadata: {
      category: payload.category,
      eventId: payload.eventId,
      certificateId: result.certificateId || null,
      outcome: result.outcome,
      ok: result.ok,
    },
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : result.outcome === 'ABORTED_REVOKED' ? 409 : 502,
    headers: NOINDEX_HEADERS,
  });
}
