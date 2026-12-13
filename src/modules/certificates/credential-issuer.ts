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
  type CertificateVerificationResponse,
  type CredentialCategory,
} from '@/modules/certificates/certificate-verify';
import { sendCredentialIssuedEmail } from '@/modules/certificates/credential-email';

const GAS_ISSUANCE_TIMEOUT_MS = 20000;

export interface IssueCredentialInput {
  eventId: string;
  category: CredentialCategory;
  credentialTitle: string;
  participantName: string;
  recipientEmail: string;
  issueDate: string; // ISO YYYY-MM-DD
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

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GAS_ISSUANCE_TIMEOUT_MS);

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

  const sourceKeyHash = computeSourceKeyHash(input.category, input.eventId, input.recipientEmail);
  const rawToken = generateVerificationToken();
  const tokenHash = hashVerificationToken(rawToken);
  const candidateCertId = generateUniversalCredentialId(issueYear);

  const reserveRes = await callGasIssuanceAction({
    action: 'reserveCredential',
    sourceKeyHash,
    certificateId: candidateCertId,
    tokenHash,
    category: input.category,
    credentialTitle: input.credentialTitle.trim(),
    participantName: input.participantName.trim(),
    issueDate,
    issuerName: DEFAULT_ISSUER_NAME,
    forceRotate: Boolean(input.forceRotate),
  });

  if (!reserveRes.ok || reserveRes.json.success !== true) {
    return {
      ok: false,
      outcome: 'ERROR',
      message: reserveRes.ok ? String(reserveRes.json.message || 'Reservation failed.') : reserveRes.message,
    };
  }

  const outcome = String(reserveRes.json.outcome || '').toUpperCase();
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
  let pdfBuffer: Buffer | undefined;

  if (!input.skipPdf) {
    const qrBuffer = await generateCredentialQrPngBuffer(credentialUrl);
    const qrPngBase64 = qrBuffer.toString('base64');

    const pdfRes = await callGasIssuanceAction({
      action: 'renderPdf',
      certificateId,
      templateKey: input.templateKey || input.category,
      fields: {
        participantName: input.participantName.trim(),
        credentialTitle: input.credentialTitle.trim(),
        certificateId,
        issueDate,
      },
      qrPngBase64,
    });

    if (!pdfRes.ok || pdfRes.json.success !== true || typeof pdfRes.json.pdfBase64 !== 'string') {
      const isRevokedMidFlight = pdfRes.ok && String(pdfRes.json.code || '').toUpperCase() === 'REVOKED';
      await callGasIssuanceAction({
        action: 'markDeliveryStatus',
        certificateId,
        deliveryState: isRevokedMidFlight ? 'ABORTED_REVOKED' : 'PDF_FAILED',
        errorCode: isRevokedMidFlight ? 'REVOKED' : 'PDF_RENDER_ERROR',
      }).catch(() => undefined);

      return {
        ok: false,
        outcome: isRevokedMidFlight ? 'ABORTED_REVOKED' : 'PDF_FAILED',
        certificateId,
        message: isRevokedMidFlight
          ? 'Credential revoked prior to PDF export.'
          : 'PDF generation failed. Retry safely to rotate token and re-render.',
      };
    }

    pdfBuffer = Buffer.from(pdfRes.json.pdfBase64, 'base64');
  }

  if (!input.skipEmail) {
    const publicCredential: CertificateVerificationResponse = {
      success: true,
      valid: true,
      status: 'VALID',
      certificateId,
      category: input.category,
      credentialTitle: input.credentialTitle.trim(),
      webinarTitle: input.category === 'WEBINAR' ? input.credentialTitle.trim() : null,
      participantName: input.participantName.trim(),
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
