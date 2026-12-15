import 'server-only';
import QRCode from 'qrcode';
import { getCanonicalBaseUrl } from '@/lib/seo';
import {
  computeSourceKeyHash,
  CREDENTIAL_CATEGORIES,
  DEFAULT_ISSUER_NAME,
  generateUniversalCredentialId,
  generateVerificationToken,
  hashVerificationToken,
  isAllowedGasVerifyUrl,
  isTrustedGasResponseUrl,
  isValidCertificateId,
  normalizeCredentialIssueDate,
  type CertificateVerificationResponse,
  type CredentialCategory,
  type CredentialRegistryItem,
  type EligibleCandidate,
} from '@/modules/certificates/certificate-verify';
import { sendCredentialIssuedEmail } from '@/modules/certificates/credential-email';
import { formatCredentialDisplayDate } from '@/modules/certificates/credential-sharing';

export type { CredentialRegistryItem, EligibleCandidate };

const GAS_ISSUANCE_TIMEOUT_MS = 20000;
const GAS_RENDER_PDF_TIMEOUT_MS = 55000;

export interface IssueCredentialInput {
  eventId: string;
  category: CredentialCategory;
  credentialTitle: string;
  participantName: string;
  recipientEmail: string;
  issueDate: string; // ISO YYYY-MM-DD
  dateText?: string;
  attendanceText?: string;
  expectedCertificateId?: string;
  templateKey?: string;
  forceRotate?: boolean;
  skipPdf?: boolean;
  skipEmail?: boolean;
}

export interface IssueCredentialResult {
  ok: boolean;
  outcome:
    | 'ISSUED'
    | 'ALREADY_SENT'
    | 'ROTATED_AND_SENT'
    | 'SENT_STATUS_UPDATED'
    | 'SENT_STATUS_UPDATE_FAILED'
    | 'PDF_FAILED'
    | 'EMAIL_FAILED'
    | 'ABORTED_REVOKED'
    | 'ERROR';
  certificateId?: string;
  message: string;
}

/**
 * Generates a high-contrast 1024x1024 lossless PNG QR code buffer encoding the permanent credential URL.
 * Security note: the QR image encodes `https://eihouseindia.in/credentials/<rawToken>` and thus
 * contains the bearer token; only pass transiently to stateless PDF rendering and discard from memory.
 */
export async function generateCredentialQrPngBuffer(credentialUrl: string): Promise<Buffer> {
  return QRCode.toBuffer(credentialUrl, {
    type: 'png',
    width: 1024,
    margin: 4,
    errorCorrectionLevel: 'Q',
    color: {
      dark: '#0B1528',
      light: '#FFFFFF',
    },
  });
}

export function buildPermanentCredentialUrl(rawToken: string): string {
  const baseUrl = getCanonicalBaseUrl();
  return `${baseUrl}/credentials/${rawToken}`;
}

async function callGasIssuanceAction(
  payload: Record<string, unknown>
): Promise<{ ok: true; json: Record<string, unknown> } | { ok: false; message: string }> {
  const gasUrl = process.env.GAS_CERT_VERIFY_URL?.trim();
  const gasSecret = process.env.GAS_CERT_VERIFY_SECRET?.trim();

  if (!isAllowedGasVerifyUrl(gasUrl) || !gasSecret) {
    return { ok: false, message: 'Credential GAS backend is not configured.' };
  }

  const timeoutMs =
    payload.action === 'renderPdf' ? GAS_RENDER_PDF_TIMEOUT_MS : GAS_ISSUANCE_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        token: gasSecret,
      }),
      cache: 'no-store',
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!res.ok || !isTrustedGasResponseUrl(res.url)) {
      return { ok: false, message: 'Credential backend returned an upstream error.' };
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return { ok: false, message: 'Credential backend returned a non-JSON response.' };
    }

    const parsed = (await res.json()) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, message: 'Malformed response from credential backend.' };
    }

    return { ok: true, json: parsed as Record<string, unknown> };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error && err.name === 'AbortError'
          ? 'Credential backend request timed out.'
          : 'Credential backend request failed.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Authoritative Node.js Credential Issuance Orchestrator:
 * 1. Computes idempotency `sourceKeyHash` (no email stored in CredentialRegistry).
 * 2. Generates `EIH-CRED-YYYY-XXXXXX` + 256-bit `rawToken` via `crypto.randomBytes(32)`.
 * 3. Sends ONLY `tokenHash` (SHA-256) to GAS `reserveCredential` (under LockService).
 * 4. Generates 1024x1024 QR PNG and calls stateless GAS `renderPdf` (master template untouched).
 * 5. Sends email via Resend with PDF + verification link + LinkedIn/WhatsApp/Facebook captions.
 * 6. Updates `deliveryState` without ever rotating `tokenHash` after email dispatch.
 */
export async function issueUniversalCredential(
  input: IssueCredentialInput
): Promise<IssueCredentialResult> {
  if (!(CREDENTIAL_CATEGORIES as readonly string[]).includes(input.category)) {
    return { ok: false, outcome: 'ERROR', message: 'Invalid credential category.' };
  }

  const issueDate = input.issueDate.trim();
  const issueYearMatch = /^(\d{4})-\d{2}-\d{2}$/.exec(issueDate);
  const issueYear = issueYearMatch ? Number(issueYearMatch[1]) : new Date().getUTCFullYear();
  const participantName = input.participantName.trim();
  const credentialTitle = input.credentialTitle.trim();
  const recipientEmail = input.recipientEmail.trim().toLowerCase();

  if (!participantName || !credentialTitle || !recipientEmail.includes('@')) {
    return { ok: false, outcome: 'ERROR', message: 'Invalid candidate name, title, or email.' };
  }

  const sourceKeyHash = computeSourceKeyHash(input.category, input.eventId, recipientEmail);
  const rawToken = generateVerificationToken();
  const tokenHash = hashVerificationToken(rawToken);

  const MAX_COLLISION_ATTEMPTS = 5;
  let reserveRes: { ok: true; json: Record<string, unknown> } | { ok: false; message: string } = {
    ok: false,
    message: 'Reservation failed.',
  };
  let candidateCertId = '';

  for (let attempt = 0; attempt < MAX_COLLISION_ATTEMPTS; attempt += 1) {
    candidateCertId = generateUniversalCredentialId(issueYear);
    reserveRes = await callGasIssuanceAction({
      action: 'reserveCredential',
      sourceKeyHash,
      certificateId: candidateCertId,
      tokenHash,
      category: input.category,
      credentialTitle,
      participantName,
      issueDate,
      issuerName: DEFAULT_ISSUER_NAME,
      forceRotate: Boolean(input.forceRotate),
      ...(input.expectedCertificateId
        ? { expectedCertificateId: input.expectedCertificateId.trim().toUpperCase() }
        : {}),
    });

    if (!reserveRes.ok || reserveRes.json.success !== true) {
      break;
    }

    const attemptOutcome = String(reserveRes.json.outcome || '').toUpperCase();
    if (attemptOutcome !== 'COLLISION_RETRY') {
      break;
    }
  }

  if (!reserveRes.ok || reserveRes.json.success !== true) {
    return {
      ok: false,
      outcome: 'ERROR',
      ...(input.expectedCertificateId
        ? { certificateId: input.expectedCertificateId.trim().toUpperCase() }
        : {}),
      message: reserveRes.ok ? String(reserveRes.json.message || 'Reservation failed.') : reserveRes.message,
    };
  }

  const outcome = String(reserveRes.json.outcome || '').toUpperCase();
  if (outcome === 'COLLISION_RETRY') {
    return {
      ok: false,
      outcome: 'ERROR',
      message: 'Unable to allocate a unique Credential ID after multiple attempts.',
    };
  }
  const certificateId = String(reserveRes.json.certificateId || candidateCertId);
  const status = String(reserveRes.json.status || 'VALID').toUpperCase();

  if (status === 'REVOKED') {
    return {
      ok: false,
      outcome: 'ABORTED_REVOKED',
      certificateId,
      message: 'Credential is revoked; issuance aborted.',
    };
  }

  if (outcome === 'ALREADY_SENT' && !input.forceRotate) {
    return {
      ok: true,
      outcome: 'ALREADY_SENT',
      certificateId,
      message: 'Credential was already issued and delivered for this recipient.',
    };
  }

  const credentialUrl = buildPermanentCredentialUrl(rawToken);
  const resolvedDateText = input.dateText?.trim() || formatCredentialDisplayDate(issueDate);
  // Populate attendance ONLY when verified WEBINAR attendance text is explicitly supplied; pass "" to clear otherwise.
  const resolvedAttendanceText =
    input.category === 'WEBINAR' && input.attendanceText?.trim() ? input.attendanceText.trim() : '';
  let pdfBuffer: Buffer | undefined;

  if (!input.skipPdf) {
    const qrBuffer = await generateCredentialQrPngBuffer(credentialUrl);
    const qrPngBase64 = qrBuffer.toString('base64');

    const pdfRes = await callGasIssuanceAction({
      action: 'renderPdf',
      certificateId,
      templateKey: input.templateKey || input.category,
      fields: {
        category: input.category,
        participantName,
        credentialTitle,
        certificateId,
        issueDate,
        dateText: resolvedDateText,
        attendanceText: resolvedAttendanceText,
      },
      qrPngBase64,
    });

    if (!pdfRes.ok || pdfRes.json.success !== true || typeof pdfRes.json.pdfBase64 !== 'string') {
      const errCode = pdfRes.ok ? String(pdfRes.json.code || '').toUpperCase() : '';
      const isRevokedMidFlight = errCode === 'REVOKED';
      const isQrMissing = errCode === 'QR_PLACEHOLDER_NOT_FOUND';
      const isTemplateMissing = errCode === 'TEMPLATE_NOT_CONFIGURED';
      const isTemplateInvalidKey = errCode === 'INVALID_TEMPLATE_KEY';
      const isTemplateUnauthorized = errCode === 'UNAUTHORIZED_TEMPLATE_ID';
      const isTemplateFieldsMissing = errCode === 'TEMPLATE_FIELDS_MISSING';
      const isTemplateWebinarArtwork = errCode === 'TEMPLATE_WEBINAR_ARTWORK_DETECTED';

      const auditErrorCode = isRevokedMidFlight
        ? 'REVOKED'
        : isQrMissing
          ? 'QR_PLACEHOLDER_NOT_FOUND'
          : isTemplateMissing ||
              isTemplateInvalidKey ||
              isTemplateUnauthorized ||
              isTemplateFieldsMissing ||
              isTemplateWebinarArtwork
            ? errCode
            : 'PDF_RENDER_ERROR';

      await callGasIssuanceAction({
        action: 'markDeliveryStatus',
        certificateId,
        deliveryState: isRevokedMidFlight ? 'ABORTED_REVOKED' : 'PDF_FAILED',
        errorCode: auditErrorCode,
      }).catch(() => undefined);

      return {
        ok: false,
        outcome: isRevokedMidFlight ? 'ABORTED_REVOKED' : 'PDF_FAILED',
        certificateId,
        message: isRevokedMidFlight
          ? 'Credential revoked prior to PDF export.'
          : isQrMissing
            ? 'QR placeholder element could not be verified on the approved template. PDF export aborted safely.'
            : isTemplateMissing
              ? 'Category-neutral certificate template is not configured for non-webinar credentials. Configure EIH_NEUTRAL_TEMPLATE_ID in Apps Script.'
              : isTemplateInvalidKey
                ? 'Invalid template key supplied for PDF rendering.'
                : isTemplateUnauthorized
                  ? 'Template ID is unauthorized for this credential category.'
                  : isTemplateFieldsMissing
                    ? 'Template copy is missing required dynamic text object IDs (p1_i51, p1_i53, p1_i44, p1_i22). Run inspectNeutralTemplateElements() in Apps Script.'
                    : isTemplateWebinarArtwork
                      ? 'Non-webinar template copy still contains static WEBINAR artwork labels. Remove static WEBINAR text in Slides before rendering.'
                      : 'PDF generation failed. Retry safely to rotate token and re-render.',
      };
    }

    pdfBuffer = Buffer.from(pdfRes.json.pdfBase64, 'base64');
  }

  if (!input.skipEmail) {
    // Re-verify registry status immediately before email dispatch (guards against revocation during Slides export)
    const preEmailStatus = await callGasIssuanceAction({
      action: 'checkCredentialStatus',
      certificateId,
    });

    if (!preEmailStatus.ok || preEmailStatus.json.success !== true) {
      return {
        ok: false,
        outcome: 'ERROR',
        certificateId,
        message: 'Unable to confirm credential status prior to email dispatch. Email aborted safely.',
      };
    }

    if (String(preEmailStatus.json.status || '').trim().toUpperCase() === 'REVOKED') {
      return {
        ok: false,
        outcome: 'ABORTED_REVOKED',
        certificateId,
        message: 'Credential was revoked prior to email delivery; dispatch aborted.',
      };
    }

    const publicCredential: CertificateVerificationResponse = {
      success: true,
      valid: true,
      status: 'VALID',
      certificateId,
      category: input.category,
      credentialTitle,
      webinarTitle: input.category === 'WEBINAR' ? credentialTitle : null,
      participantName,
      issueDate,
      issuerName: DEFAULT_ISSUER_NAME,
    };

    const emailRes = await sendCredentialIssuedEmail({
      to: input.recipientEmail.trim(),
      credential: publicCredential,
      credentialUrl,
      pdfBuffer,
      pdfFileName: `${certificateId}.pdf`,
    });

    if (!emailRes.sent) {
      await callGasIssuanceAction({
        action: 'markDeliveryStatus',
        certificateId,
        deliveryState: 'EMAIL_FAILED',
        errorCode: 'EMAIL_DISPATCH_ERROR',
      }).catch(() => undefined);

      return {
        ok: false,
        outcome: 'EMAIL_FAILED',
        certificateId,
        message: 'Email delivery failed. Retry safely without creating duplicate credentials.',
      };
    }
  }

  // Email succeeded: record SENT without ever altering `tokenHash`
  const markSentRes = await callGasIssuanceAction({
    action: 'markDeliveryStatus',
    certificateId,
    deliveryState: 'SENT',
  });

  if (!markSentRes.ok || markSentRes.json.success !== true) {
    return {
      ok: false,
      outcome: 'SENT_STATUS_UPDATE_FAILED',
      certificateId,
      message:
        'Credential email was delivered, but updating delivery status to SENT failed. Retry status update only without rotating the verification token or regenerating the PDF.',
    };
  }

  return {
    ok: true,
    outcome: outcome === 'ROTATED_FOR_RETRY' || input.forceRotate ? 'ROTATED_AND_SENT' : 'ISSUED',
    certificateId,
    message: 'Credential issued and delivered successfully.',
  };
}

/**
 * Status-update-only retry path for credentials whose email was already delivered
 * but whose `markDeliveryStatus('SENT')` update failed.
 * Strictly NEVER rotates `tokenHash`, NEVER regenerates PDF, and NEVER resends email.
 */
export async function retryCredentialSentStatusUpdate(
  certificateId: string
): Promise<IssueCredentialResult> {
  const normalized = certificateId.trim().toUpperCase();
  if (!isValidCertificateId(normalized)) {
    return { ok: false, outcome: 'ERROR', message: 'Invalid Certificate ID format.' };
  }

  const markSentRes = await callGasIssuanceAction({
    action: 'markDeliveryStatus',
    certificateId: normalized,
    deliveryState: 'SENT',
  });

  if (!markSentRes.ok || markSentRes.json.success !== true) {
    return {
      ok: false,
      outcome: 'SENT_STATUS_UPDATE_FAILED',
      certificateId: normalized,
      message: 'Failed to update credential delivery status to SENT. Token was not rotated.',
    };
  }

  return {
    ok: true,
    outcome: 'SENT_STATUS_UPDATED',
    certificateId: normalized,
    message: `Delivery status for ${normalized} updated to SENT without rotating token.`,
  };
}

/**
 * Revokes an existing credential immediately by Certificate ID.
 */
export async function revokeCredentialById(
  certificateId: string,
  reason: string
): Promise<{ ok: boolean; message: string }> {
  const normalized = certificateId.trim().toUpperCase();
  if (!isValidCertificateId(normalized)) {
    return { ok: false, message: 'Invalid Certificate ID format.' };
  }

  const res = await callGasIssuanceAction({
    action: 'revokeCredential',
    certificateId: normalized,
    reason: reason.trim().slice(0, 300),
  });

  if (!res.ok || res.json.success !== true) {
    return {
      ok: false,
      message: res.ok ? String(res.json.message || 'Revocation failed.') : res.message,
    };
  }

  return { ok: true, message: `Credential ${normalized} has been revoked.` };
}

/**
 * Fetches eligible candidates from GAS using existing spreadsheet eligibility rules.
 * Never exposes internal secrets or token hashes.
 */
export async function getEligibleCandidates(): Promise<{
  ok: boolean;
  code?: string;
  unverifiedConditions?: string[];
  systemStatus: string;
  approvedTemplateConfigured: boolean;
  totalScanned: number;
  eligible: EligibleCandidate[];
  message?: string;
}> {
  const res = await callGasIssuanceAction({
    action: 'getEligible',
    includeDisabledPreview: true,
  });

  if (!res.ok || res.json.success !== true) {
    const code = res.ok && typeof res.json.code === 'string' ? res.json.code : undefined;
    const unverifiedConditions =
      res.ok && Array.isArray(res.json.unverifiedConditions)
        ? res.json.unverifiedConditions.filter((c): c is string => typeof c === 'string')
        : undefined;
    return {
      ok: false,
      ...(code ? { code } : {}),
      ...(unverifiedConditions ? { unverifiedConditions } : {}),
      systemStatus:
        res.ok && typeof res.json.systemStatus === 'string'
          ? res.json.systemStatus.trim().toUpperCase()
          : 'UNKNOWN',
      approvedTemplateConfigured: res.ok ? Boolean(res.json.approvedTemplateConfigured) : false,
      totalScanned: 0,
      eligible: [],
      message: res.ok ? String(res.json.message || 'Unable to fetch eligible candidates.') : res.message,
    };
  }

  const rawList = Array.isArray(res.json.eligible) ? res.json.eligible : [];
  const eligible: EligibleCandidate[] = rawList
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const rawCat = String(item.category || 'WEBINAR').trim().toUpperCase();
      const category = (CREDENTIAL_CATEGORIES as readonly string[]).includes(rawCat)
        ? (rawCat as CredentialCategory)
        : 'WEBINAR';
      return {
        registrationId: typeof item.registrationId === 'string' ? item.registrationId : null,
        eventId: String(item.eventId || 'WEBINAR-DEFAULT').trim(),
        category,
        credentialTitle: String(item.credentialTitle || '').trim(),
        participantName: String(item.participantName || '').trim(),
        recipientEmail: String(item.recipientEmail || '').trim().toLowerCase(),
        issueDate: String(item.issueDate || '').trim(),
        attendancePercent: Number(item.attendancePercent || 0),
        verifiedBy: String(item.verifiedBy || '').trim(),
        legacyCertificateId:
          typeof item.legacyCertificateId === 'string' && item.legacyCertificateId
            ? item.legacyCertificateId
            : null,
        registryStatus: typeof item.registryStatus === 'string' ? item.registryStatus : null,
        registryDeliveryState:
          typeof item.registryDeliveryState === 'string' ? item.registryDeliveryState : null,
        existingCertificateId:
          typeof item.existingCertificateId === 'string' ? item.existingCertificateId : null,
      };
    });

  return {
    ok: true,
    systemStatus: String(res.json.systemStatus || 'DISABLED').trim().toUpperCase(),
    approvedTemplateConfigured: Boolean(res.json.approvedTemplateConfigured),
    totalScanned: Number(res.json.totalScanned || eligible.length),
    eligible,
  };
}

/**
 * Lists safe CredentialRegistry statuses for the Admin UI.
 * Strictly strips any internal hashes or raw tokens.
 */
export async function listCredentialStatuses(limit = 100): Promise<{
  ok: boolean;
  initialized: boolean;
  credentials: CredentialRegistryItem[];
  message?: string;
}> {
  const res = await callGasIssuanceAction({
    action: 'listCredentials',
    limit: Math.min(Math.max(limit, 1), 250),
  });

  if (!res.ok || res.json.success !== true) {
    return {
      ok: false,
      initialized: false,
      credentials: [],
      message: res.ok ? String(res.json.message || 'Unable to list credentials.') : res.message,
    };
  }

  const rawItems = Array.isArray(res.json.credentials) ? res.json.credentials : [];
  const credentials: CredentialRegistryItem[] = rawItems
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const rawCat = String(item.category || 'OTHER').trim().toUpperCase();
      const category = (CREDENTIAL_CATEGORIES as readonly string[]).includes(rawCat)
        ? (rawCat as CredentialCategory)
        : 'OTHER';
      return {
        certificateId: String(item.certificateId || '').trim().toUpperCase(),
        category,
        credentialTitle: String(item.credentialTitle || '').trim(),
        participantName: String(item.participantName || '').trim(),
        issueDate:
          normalizeCredentialIssueDate(item.issueDate) || String(item.issueDate || '').trim(),
        status: String(item.status || '').trim().toUpperCase(),
        deliveryState: String(item.deliveryState || '').trim().toUpperCase(),
        issuerName: String(item.issuerName || DEFAULT_ISSUER_NAME).trim(),
        createdAt: String(item.createdAt || '').trim(),
        updatedAt: String(item.updatedAt || '').trim(),
        revokedAt: String(item.revokedAt || '').trim(),
      };
    });

  return {
    ok: true,
    initialized: Boolean(res.json.initialized ?? true),
    credentials,
  };
}
