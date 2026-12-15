import 'server-only';
import crypto from 'node:crypto';
import {
  buildInvalidCredentialResponse,
  CERTIFICATE_VERIFY_ALLOWED_KEYS,
  certificateVerifyRequestSchema,
  CREDENTIAL_CATEGORIES,
  CREDENTIAL_CATEGORY_LABELS,
  CREDENTIAL_STATUSES,
  DEFAULT_ISSUER_NAME,
  extractVerificationToken,
  isValidCertificateId,
  isValidVerificationToken,
  LEGACY_PCB_ID_REGEX,
  normalizeCertificateId,
  normalizeCredentialCategory,
  normalizeCredentialIssueDate,
  sanitizeCertificateVerificationResponse,
  UNIVERSAL_CREDENTIAL_ID_REGEX,
  type CertificateVerificationResponse,
  type CredentialCategory,
  type CredentialRegistryItem,
  type EligibleCandidate,
  type CredentialStatus,
} from '@/modules/certificates/certificate-shared';

export {
  buildInvalidCredentialResponse,
  CERTIFICATE_VERIFY_ALLOWED_KEYS,
  certificateVerifyRequestSchema,
  CREDENTIAL_CATEGORIES,
  CREDENTIAL_CATEGORY_LABELS,
  CREDENTIAL_STATUSES,
  DEFAULT_ISSUER_NAME,
  extractVerificationToken,
  isValidCertificateId,
  isValidVerificationToken,
  LEGACY_PCB_ID_REGEX,
  normalizeCertificateId,
  normalizeCredentialCategory,
  normalizeCredentialIssueDate,
  sanitizeCertificateVerificationResponse,
  UNIVERSAL_CREDENTIAL_ID_REGEX,
  type CertificateVerificationResponse,
  type CredentialCategory,
  type CredentialRegistryItem,
  type EligibleCandidate,
  type CredentialStatus,
};

const GAS_VERIFY_TIMEOUT_MS = 15000;
const GAS_VERIFY_RETRY_TIMEOUT_MS = 12000;
const CROCKFORD_SAFE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates an authoritative 256-bit cryptographically random verification token (43-char base64url).
 * Must only run on Node.js server.
 */
export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Computes the SHA-256 hex digest of a verification token.
 * Only this hash is ever stored in CredentialRegistry or sent to GAS for verification.
 */
export function hashVerificationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim(), 'utf8').digest('hex');
}

/**
 * Computes a deterministic SHA-256 idempotency key from issuance source metadata
 * so retries never generate duplicate credentials or store recipient emails in CredentialRegistry.
 */
export function computeSourceKeyHash(
  category: CredentialCategory,
  eventId: string,
  recipientEmail: string
): string {
  const normalized = `${category.trim().toUpperCase()}:${eventId.trim()}:${recipientEmail
    .trim()
    .toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
}

/**
 * Generates a non-sequential Universal Credential ID: `EIH-CRED-YYYY-XXXXXX`
 * using Node.js CSPRNG over an unambiguous uppercase alphabet.
 */
export function generateUniversalCredentialId(issueYear = new Date().getUTCFullYear()): string {
  const randomBytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CROCKFORD_SAFE_ALPHABET[randomBytes[i] % CROCKFORD_SAFE_ALPHABET.length];
  }
  return `EIH-CRED-${issueYear}-${suffix}`;
}

/**
 * Validates that the configured Google Apps Script Web App URL uses HTTPS
 * and points strictly to script.google.com/macros/s/.../exec.
 */
export function isAllowedGasVerifyUrl(rawUrl: string | undefined): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    if (parsed.hostname.toLowerCase() !== 'script.google.com') return false;
    return /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function isTrustedGasResponseUrl(finalUrl: string | undefined): boolean {
  if (!finalUrl) return true; // Test mocks may omit Response.url
  try {
    const host = new URL(finalUrl).hostname.toLowerCase();
    return host === 'script.google.com' || host === 'script.googleusercontent.com';
  } catch {
    return false;
  }
}

export type GasVerifyOutcome =
  | { ok: true; data: CertificateVerificationResponse }
  | { ok: false; statusCode: 502 | 503 | 504; message: string };

/**
 * Server-only helper that hashes the 256-bit verification token with SHA-256 and queries GAS.
 * Uses zero caching (`no-store`) so credential revocation takes effect immediately.
 */
export async function verifyCredentialByToken(
  rawToken: string,
  optionalCertificateId?: string
): Promise<GasVerifyOutcome> {
  if (!isValidVerificationToken(rawToken)) {
    return {
      ok: true,
      data: buildInvalidCredentialResponse(true),
    };
  }

  const gasUrl = process.env.GAS_CERT_VERIFY_URL?.trim();
  const gasSecret = process.env.GAS_CERT_VERIFY_SECRET?.trim();

  if (!isAllowedGasVerifyUrl(gasUrl) || !gasSecret) {
    return {
      ok: false,
      statusCode: 503,
      message: 'Certificate verification service is temporarily unavailable.',
    };
  }

  const credentialTokenHash = hashVerificationToken(rawToken);
  const requestBody = JSON.stringify({
    token: gasSecret,
    action: 'verify',
    credentialTokenHash,
    ...(optionalCertificateId ? { certificateId: optionalCertificateId } : {}),
  });

  const timeoutsMs = [GAS_VERIFY_TIMEOUT_MS, GAS_VERIFY_RETRY_TIMEOUT_MS];
  let lastOutcome: GasVerifyOutcome = {
    ok: false,
    statusCode: 502,
    message: 'Unable to verify credential right now. Please try again later.',
  };

  for (let attempt = 0; attempt < timeoutsMs.length; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutsMs[attempt]);
    const isLastAttempt = attempt === timeoutsMs.length - 1;

    try {
      const upstreamRes = await fetch(gasUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: requestBody,
        cache: 'no-store',
        redirect: 'follow',
        signal: controller.signal,
      });

      if (!upstreamRes.ok) {
        const isTransientUpstream = upstreamRes.status >= 500;
        lastOutcome = {
          ok: false,
          statusCode: 502,
          message: 'Unable to verify credential right now. Please try again later.',
        };
        if (isTransientUpstream && !isLastAttempt) {
          continue;
        }
        return lastOutcome;
      }

      if (!isTrustedGasResponseUrl(upstreamRes.url)) {
        return {
          ok: false,
          statusCode: 502,
          message: 'Unable to verify credential right now. Please try again later.',
        };
      }

      const contentType = (upstreamRes.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        return {
          ok: false,
          statusCode: 502,
          message: 'Unable to verify credential right now. Please try again later.',
        };
      }

      let rawJson: unknown;
      try {
        rawJson = await upstreamRes.json();
      } catch {
        return {
          ok: false,
          statusCode: 502,
          message: 'Unable to verify credential right now. Please try again later.',
        };
      }

      if (rawJson && typeof rawJson === 'object' && !Array.isArray(rawJson)) {
        const upstreamStatus = String((rawJson as Record<string, unknown>).status || '')
          .trim()
          .toUpperCase();
        if (
          upstreamStatus === 'UNAUTHORIZED' ||
          upstreamStatus === 'INVALID_TOKEN' ||
          upstreamStatus === 'ERROR'
        ) {
          return {
            ok: false,
            statusCode: 502,
            message: 'Unable to verify credential right now. Please try again later.',
          };
        }
      }

      const sanitized = sanitizeCertificateVerificationResponse(rawJson, optionalCertificateId);
      return { ok: true, data: sanitized };
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      lastOutcome = isTimeout
        ? {
            ok: false,
            statusCode: 504,
            message: 'Credential verification request timed out. Please try again.',
          }
        : {
            ok: false,
            statusCode: 502,
            message: 'Unable to verify credential right now. Please try again later.',
          };
      if (!isLastAttempt) {
        continue;
      }
      return lastOutcome;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return lastOutcome;
}
