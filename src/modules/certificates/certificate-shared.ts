import { z } from 'zod';

/**
 * Universal Credential ID pattern: EIH-CRED-YYYY-XXXXXX
 */
export const UNIVERSAL_CREDENTIAL_ID_REGEX = /^EIH-CRED-(\d{4})-([A-Z0-9]{6})$/;

/**
 * Legacy Certificate ID pattern: EIH-PCB-YYYYMMDD-####
 */
export const LEGACY_PCB_ID_REGEX = /^EIH-PCB-(\d{4})(\d{2})(\d{2})-(\d{4})$/;

/**
 * 256-bit verification token patterns:
 * - 43-char URL-safe base64url (crypto.randomBytes(32).toString('base64url'))
 * - 64-char hex (crypto.randomBytes(32).toString('hex'))
 */
export const BASE64URL_256_TOKEN_REGEX = /^[A-Za-z0-9_-]{43}$/;
export const HEX_256_TOKEN_REGEX = /^[a-fA-F0-9]{64}$/;

export const CREDENTIAL_CATEGORIES = [
  'WEBINAR',
  'COURSE',
  'INTERNSHIP',
  'WORKSHOP',
  'TRAINING',
  'ACHIEVEMENT',
  'OTHER',
] as const;

export type CredentialCategory = (typeof CREDENTIAL_CATEGORIES)[number];

export const CREDENTIAL_STATUSES = ['VALID', 'REVOKED', 'INVALID'] as const;

export type CredentialStatus = (typeof CREDENTIAL_STATUSES)[number];

export const CREDENTIAL_CATEGORY_LABELS: Record<CredentialCategory, string> = {
  WEBINAR: 'Live Technical Webinar',
  COURSE: 'Engineering Course',
  INTERNSHIP: 'Engineering Internship',
  WORKSHOP: 'Hands-On Workshop',
  TRAINING: 'Technical Training Program',
  ACHIEVEMENT: 'Achievement & Recognition',
  OTHER: 'Verified Credential',
};

export const DEFAULT_ISSUER_NAME = 'Engineering Innovation House (EI House)';

/**
 * Exhaustive allowlist of response keys permitted from the verification API.
 * Any extra fields (email, registrationId, pdfLink, emailLogs, tokenHash, revocationReason, etc.) are dropped.
 */
export const CERTIFICATE_VERIFY_ALLOWED_KEYS = [
  'success',
  'valid',
  'status',
  'certificateId',
  'category',
  'credentialTitle',
  'webinarTitle',
  'participantName',
  'issueDate',
  'issuerName',
] as const;

export interface CertificateVerificationResponse {
  success: boolean;
  valid: boolean;
  status: CredentialStatus;
  certificateId: string | null;
  category: CredentialCategory | null;
  credentialTitle: string | null;
  webinarTitle: string | null;
  participantName: string | null;
  issueDate: string | null;
  issuerName: string | null;
}

export interface EligibleCandidate {
  registrationId: string | null;
  eventId: string;
  category: CredentialCategory;
  credentialTitle: string;
  participantName: string;
  recipientEmail: string;
  issueDate: string;
  attendancePercent: number;
  verifiedBy: string;
  legacyCertificateId: string | null;
  registryStatus: string | null;
  registryDeliveryState: string | null;
  existingCertificateId: string | null;
  adminDecision?: 'REJECTED' | null;
  adminDecisionReason?: string | null;
}

export interface CredentialRegistryItem {
  certificateId: string;
  category: CredentialCategory;
  credentialTitle: string;
  participantName: string;
  issueDate: string;
  status: string;
  deliveryState: string;
  issuerName: string;
  createdAt: string;
  updatedAt: string;
  revokedAt: string;
}

const SHORT_MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

/**
 * Normalizes an issueDate value returned by Google Sheets / GAS (either ISO `YYYY-MM-DD`
 * or a `Date.toString()` like `"Mon Dec 14 2026 00:00:00 GMT+0530 (India Standard Time)"`)
 * back to its exact calendar `YYYY-MM-DD` without UTC off-by-one shifts.
 */
export function normalizeCredentialIssueDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(trimmed);
  if (isoMatch && isValidCalendarDate(isoMatch[1], isoMatch[2], isoMatch[3])) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const jsDateStrMatch =
    /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{4})\b/i.exec(
      trimmed
    );
  if (jsDateStrMatch) {
    const monthStr = SHORT_MONTH_MAP[jsDateStrMatch[1].toLowerCase()];
    const dayStr = jsDateStrMatch[2].padStart(2, '0');
    const yearStr = jsDateStrMatch[3];
    if (monthStr && isValidCalendarDate(yearStr, monthStr, dayStr)) {
      return `${yearStr}-${monthStr}-${dayStr}`;
    }
  }

  return trimmed.slice(0, 64);
}

function isValidCalendarDate(yearStr: string, monthStr: string, dayStr: string): boolean {
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Normalizes a candidate Certificate ID by trimming whitespace and uppercasing.
 */
export function normalizeCertificateId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase();
}

/**
 * Validates that a Certificate ID matches either Universal (`EIH-CRED-YYYY-XXXXXX`)
 * or Legacy (`EIH-PCB-YYYYMMDD-####`) format with valid year/calendar date.
 */
export function isValidCertificateId(certificateId: string): boolean {
  const universalMatch = UNIVERSAL_CREDENTIAL_ID_REGEX.exec(certificateId);
  if (universalMatch) {
    const year = Number(universalMatch[1]);
    return Number.isInteger(year) && year >= 2000 && year <= 2100;
  }

  const legacyMatch = LEGACY_PCB_ID_REGEX.exec(certificateId);
  if (legacyMatch) {
    return isValidCalendarDate(legacyMatch[1], legacyMatch[2], legacyMatch[3]);
  }

  return false;
}

const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const TRUSTED_CREDENTIAL_HOSTS = new Set(['eihouseindia.in', 'www.eihouseindia.in']);

/**
 * Decodes a 43-char unpadded base64url string into 32 raw bytes using pure TypeScript
 * (browser- and Node-safe), rejecting any non-canonical trailing padding bits.
 */
function decodeCanonicalBase64Url256(input: string): Uint8Array | null {
  if (!BASE64URL_256_TOKEN_REGEX.test(input)) return null;
  const bytes = new Uint8Array(32);
  let byteIndex = 0;

  for (let i = 0; i < 40; i += 4) {
    const a = BASE64URL_ALPHABET.indexOf(input[i]);
    const b = BASE64URL_ALPHABET.indexOf(input[i + 1]);
    const c = BASE64URL_ALPHABET.indexOf(input[i + 2]);
    const d = BASE64URL_ALPHABET.indexOf(input[i + 3]);
    if (a < 0 || b < 0 || c < 0 || d < 0) return null;

    bytes[byteIndex++] = (a << 2) | (b >> 4);
    bytes[byteIndex++] = ((b & 0x0f) << 4) | (c >> 2);
    bytes[byteIndex++] = ((c & 0x03) << 6) | d;
  }

  const x = BASE64URL_ALPHABET.indexOf(input[40]);
  const y = BASE64URL_ALPHABET.indexOf(input[41]);
  const z = BASE64URL_ALPHABET.indexOf(input[42]);
  if (x < 0 || y < 0 || z < 0) return null;

  // 32 bytes = 256 bits -> 42*6 + 4 bits; the lowest 2 bits of the 43rd char must be 0.
  if ((z & 0x03) !== 0) return null;

  bytes[byteIndex++] = (x << 2) | (y >> 4);
  bytes[byteIndex++] = ((y & 0x0f) << 4) | (z >> 2);

  return bytes.length === 32 ? bytes : null;
}

function encodeCanonicalBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    out += BASE64URL_ALPHABET[b0 >> 2];
    out += BASE64URL_ALPHABET[((b0 & 0x03) << 4) | (b1 >> 4)];
    if (hasB1) {
      out += BASE64URL_ALPHABET[((b1 & 0x0f) << 2) | (b2 >> 6)];
    }
    if (hasB2) {
      out += BASE64URL_ALPHABET[b2 & 0x3f];
    }
  }
  return out;
}

/**
 * Validates that a token represents 32 random bytes:
 * - canonical 43-char base64url (decoded length === 32 and exact re-encode equality)
 * - or legacy 64-char hexadecimal (32 bytes)
 */
export function isValidVerificationToken(rawToken: unknown): boolean {
  if (typeof rawToken !== 'string') return false;
  const trimmed = rawToken.trim();
  if (HEX_256_TOKEN_REGEX.test(trimmed)) {
    return true;
  }
  const decoded = decodeCanonicalBase64Url256(trimmed);
  if (!decoded || decoded.length !== 32) {
    return false;
  }
  return encodeCanonicalBase64Url(decoded) === trimmed;
}

/**
 * Extracts a 256-bit verification token from either a raw token string or a trusted
 * EI House credential URL (`https://eihouseindia.in/credentials/<token>` or `/learn?verify=<token>`).
 * Rejects arbitrary external URLs, non-HTTPS absolute URLs, malformed URLs, and Certificate IDs alone.
 */
export function extractVerificationToken(rawInput: unknown): string | null {
  if (typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 512) return null;

  if (isValidVerificationToken(trimmed)) {
    return trimmed;
  }

  // Reject protocol-relative URLs (//evil.com/...)
  if (trimmed.startsWith('//')) {
    return null;
  }

  let candidateUrl: URL;
  try {
    if (trimmed.startsWith('/')) {
      candidateUrl = new URL(trimmed, 'https://eihouseindia.in');
    } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      candidateUrl = new URL(trimmed);
      if (candidateUrl.protocol !== 'https:') {
        return null;
      }
      if (candidateUrl.username || candidateUrl.password || candidateUrl.port) {
        return null;
      }
      if (!TRUSTED_CREDENTIAL_HOSTS.has(candidateUrl.hostname.toLowerCase())) {
        return null;
      }
    } else {
      return null;
    }
  } catch {
    return null;
  }

  const pathMatch = /^\/credentials\/([A-Za-z0-9_-]+)\/?$/.exec(candidateUrl.pathname);
  if (pathMatch && isValidVerificationToken(pathMatch[1])) {
    return pathMatch[1];
  }

  if (/^\/learn\/?$/.test(candidateUrl.pathname)) {
    const queryToken =
      candidateUrl.searchParams.get('verify') || candidateUrl.searchParams.get('token');
    if (queryToken && isValidVerificationToken(queryToken)) {
      return queryToken.trim();
    }
  }

  return null;
}

export const certificateVerifyRequestSchema = z.object({
  token: z
    .string({ error: 'A valid 256-bit verification token or credential URL is required.' })
    .transform((val) => extractVerificationToken(val))
    .refine((val): val is string => val !== null && isValidVerificationToken(val), {
      message:
        'Public verification requires a valid EI House credential verification link or 256-bit verification token. Certificate ID alone cannot be verified.',
    }),
  certificateId: z
    .string()
    .optional()
    .transform((val) => (typeof val === 'string' && val.trim().length > 0 ? normalizeCertificateId(val) : undefined))
    .refine((val) => val === undefined || isValidCertificateId(val), {
      message: 'Invalid Certificate ID format.',
    }),
});

function cleanPublicText(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : null;
}

export function normalizeCredentialCategory(
  rawCategory: unknown,
  certificateId: string | null
): CredentialCategory {
  if (typeof rawCategory === 'string') {
    const upper = rawCategory.trim().toUpperCase();
    if ((CREDENTIAL_CATEGORIES as readonly string[]).includes(upper)) {
      return upper as CredentialCategory;
    }
    if (upper.includes('WEBINAR')) return 'WEBINAR';
    if (upper.includes('COURSE')) return 'COURSE';
    if (upper.includes('INTERN')) return 'INTERNSHIP';
    if (upper.includes('WORKSHOP')) return 'WORKSHOP';
    if (upper.includes('TRAIN')) return 'TRAINING';
    if (upper.includes('ACHIEV') || upper.includes('AWARD')) return 'ACHIEVEMENT';
  }
  if (certificateId && LEGACY_PCB_ID_REGEX.test(certificateId)) {
    return 'WEBINAR';
  }
  return 'OTHER';
}

function normalizeStatus(rawStatus: unknown, validFlag: boolean): CredentialStatus {
  if (typeof rawStatus === 'string') {
    const upper = rawStatus.trim().toUpperCase();
    if (upper === 'REVOKED' || upper === 'CANCELLED') {
      return 'REVOKED';
    }
    if (upper === 'VALID' && validFlag) {
      return 'VALID';
    }
    if (
      upper === 'INVALID' ||
      upper === 'NOT_FOUND' ||
      upper === 'UNAUTHORIZED' ||
      upper === 'INVALID_TOKEN' ||
      upper === 'ERROR'
    ) {
      return 'INVALID';
    }
  }
  return validFlag ? 'VALID' : 'INVALID';
}

/**
 * Creates a clean INVALID verification response with all credential data scrubbed.
 */
export function buildInvalidCredentialResponse(success = true): CertificateVerificationResponse {
  return {
    success,
    valid: false,
    status: 'INVALID',
    certificateId: null,
    category: null,
    credentialTitle: null,
    webinarTitle: null,
    participantName: null,
    issueDate: null,
    issuerName: null,
  };
}

/**
 * Sanitizes upstream Google Apps Script JSON into the strict allowlisted public shape.
 * Never passes through email, registrationId, PDF links, email logs, tokenHash, or internal errors.
 * INVALID responses always return null for all holder/title/date/ID fields.
 */
export function sanitizeCertificateVerificationResponse(
  raw: unknown,
  requestedCertificateId?: string
): CertificateVerificationResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return buildInvalidCredentialResponse(false);
  }

  const record = raw as Record<string, unknown>;
  const rawValid = record.valid === true;
  const status = normalizeStatus(record.status, rawValid);

  if (status === 'INVALID') {
    const success = typeof record.success === 'boolean' ? record.success : true;
    return buildInvalidCredentialResponse(success);
  }

  const valid = status === 'VALID' && rawValid;
  const success = typeof record.success === 'boolean' ? record.success : true;

  const returnedCertId = cleanPublicText(record.certificateId, 64);
  const normalizedReturnedCertId =
    returnedCertId && isValidCertificateId(returnedCertId.toUpperCase())
      ? returnedCertId.toUpperCase()
      : null;

  const certificateId =
    normalizedReturnedCertId ||
    (requestedCertificateId && isValidCertificateId(requestedCertificateId)
      ? requestedCertificateId
      : null);

  const category = normalizeCredentialCategory(record.category, certificateId);
  const titleFromUpstream =
    cleanPublicText(record.credentialTitle, 240) || cleanPublicText(record.webinarTitle, 240);
  const webinarAlias =
    cleanPublicText(record.webinarTitle, 240) ||
    (category === 'WEBINAR' ? titleFromUpstream : null);

  return {
    success,
    valid,
    status,
    certificateId,
    category,
    credentialTitle: titleFromUpstream,
    webinarTitle: webinarAlias,
    participantName: cleanPublicText(record.participantName, 160),
    issueDate: normalizeCredentialIssueDate(record.issueDate),
    issuerName: cleanPublicText(record.issuerName, 160) || DEFAULT_ISSUER_NAME,
  };
}
