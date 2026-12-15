import { NextResponse } from 'next/server';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import {
  buildInvalidCredentialResponse,
  certificateVerifyRequestSchema,
  verifyCredentialByToken,
} from '@/modules/certificates/certificate-verify';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const RATE_LIMIT_MAX_REQUESTS = 20;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

const NO_STORE_HEADERS = {
  'Cache-Control': 'private, no-store, no-cache, must-revalidate, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

function safeErrorResponse(
  status: number,
  errorMessage: string,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(
    {
      ...buildInvalidCredentialResponse(false),
      error: errorMessage,
    },
    {
      status,
      headers: {
        ...NO_STORE_HEADERS,
        ...(extraHeaders || {}),
      },
    }
  );
}

/**
 * POST /api/certificates/verify
 * Secure server-side proxy to Google Apps Script CredentialRegistry verification.
 * - Requires a 256-bit per-credential verification token (rejects ID-only requests).
 * - Hashes token with SHA-256 before forwarding `credentialTokenHash` to GAS.
 * - Zero caching (`no-store`) so revocations take effect immediately.
 * - Strictly strips all private fields (email, registrationId, PDF link, email logs, tokenHash).
 */
export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(
    `cert-verify:${getClientIp(request)}`,
    RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_MS
  );

  if (!rate.allowed) {
    return safeErrorResponse(
      429,
      'Too many verification requests. Please wait a moment and try again.',
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return safeErrorResponse(400, 'Invalid JSON request body.');
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return safeErrorResponse(400, 'Invalid request payload.');
  }

  const parsed = certificateVerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeErrorResponse(
      400,
      parsed.error.issues[0]?.message ||
        'A valid credential verification link or 256-bit verification token is required.'
    );
  }

  const { token, certificateId } = parsed.data;
  const outcome = await verifyCredentialByToken(token, certificateId);

  if (!outcome.ok) {
    return safeErrorResponse(outcome.statusCode, outcome.message);
  }

  return NextResponse.json(outcome.data, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });
}
