import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authorizeRequest } from '@/lib/access-control';
import {
  CREDENTIAL_CATEGORIES,
  isValidCertificateId,
  normalizeCertificateId,
} from '@/modules/certificates/certificate-verify';
import {
  issueUniversalCredential,
  retryCredentialSentStatusUpdate,
  revokeCredentialById,
} from '@/modules/certificates/credential-issuer';

export const dynamic = 'force-dynamic';

const NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store, max-age=0',
};

const adminCredentialActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.enum(['issue', 'rotate']),
    eventId: z.string().trim().min(1).max(120),
    category: z.enum(CREDENTIAL_CATEGORIES),
    credentialTitle: z.string().trim().min(2).max(240),
    participantName: z.string().trim().min(2).max(160),
    recipientEmail: z.string().trim().email().max(180),
    issueDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected ISO YYYY-MM-DD issueDate.'),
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
]);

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
    return authResult.response;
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
    return NextResponse.json(res, {
      status: res.ok ? 200 : 502,
      headers: NOINDEX_HEADERS,
    });
  }

  if (payload.action === 'retrySentStatus') {
    const res = await retryCredentialSentStatusUpdate(payload.certificateId);
    return NextResponse.json(res, {
      status: res.ok ? 200 : res.outcome === 'ERROR' ? 400 : 502,
      headers: NOINDEX_HEADERS,
    });
  }

  const result = await issueUniversalCredential({
    eventId: payload.eventId,
    category: payload.category,
    credentialTitle: payload.credentialTitle,
    participantName: payload.participantName,
    recipientEmail: payload.recipientEmail,
    issueDate: payload.issueDate,
    templateKey: payload.templateKey,
    forceRotate: payload.action === 'rotate',
    skipPdf: payload.skipPdf,
    skipEmail: payload.skipEmail,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : result.outcome === 'ABORTED_REVOKED' ? 409 : 502,
    headers: NOINDEX_HEADERS,
  });
}
