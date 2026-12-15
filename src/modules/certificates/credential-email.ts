import 'server-only';
import { Resend } from 'resend';
import { SITE_CONFIG } from '@/config/site';
import { resolveDefaultEmailFrom, resolveResendApiKey } from '@/lib/server-secrets';
import {
  CREDENTIAL_CATEGORY_LABELS,
  DEFAULT_ISSUER_NAME,
  type CertificateVerificationResponse,
} from '@/modules/certificates/certificate-shared';
import {
  buildCredentialCaptions,
  buildSocialShareUrls,
  formatCredentialDisplayDate,
} from '@/modules/certificates/credential-sharing';

export interface SendCredentialEmailInput {
  to: string;
  credential: CertificateVerificationResponse;
  credentialUrl: string;
  pdfBuffer?: Buffer;
  pdfFileName?: string;
}

export interface CredentialEmailDispatchResult {
  sent: boolean;
  provider: 'resend' | 'unconfigured';
  id?: string;
  reason?: string;
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function buildCredentialIssuedEmailPayload(input: SendCredentialEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const { credential, credentialUrl } = input;
  const recipientName = escapeHtml(credential.participantName || 'Learner');
  const title = escapeHtml(
    credential.credentialTitle || credential.webinarTitle || 'EI House Program'
  );
  const certificateId = escapeHtml(credential.certificateId || 'EI House Credential');
  const issueDate = escapeHtml(formatCredentialDisplayDate(credential.issueDate));
  const issuer = escapeHtml(credential.issuerName || DEFAULT_ISSUER_NAME);
  const categoryLabel = escapeHtml(
    credential.category ? CREDENTIAL_CATEGORY_LABELS[credential.category] : 'Verified Credential'
  );

  const shareUrls = buildSocialShareUrls(credential, credentialUrl);
  const captions = buildCredentialCaptions(credential, credentialUrl);
  const primaryCaption = escapeHtml(captions[0]?.text || '');
  const attachedPdfName = escapeHtml(
    input.pdfFileName || `${credential.certificateId || 'EI-House-Credential'}.pdf`
  );

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — ${SITE_CONFIG.name}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:620px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          <tr>
            <td style="background-color:#0B1528;padding:22px 28px;border-bottom:3px solid #F59E0B;">
              <span style="font-size:18px;font-weight:800;color:#ffffff;letter-spacing:0.4px;">${SITE_CONFIG.name}</span>
              <span style="display:block;font-size:12px;color:#F59E0B;margin-top:3px;font-weight:600;">Official Digital Credential Delivery</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;color:#0B1528;">
              <p style="margin:0 0 14px 0;font-size:15px;color:#334155;">Hello <strong>${recipientName}</strong>,</p>
              <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#334155;">
                Congratulations! Your verified <strong>${categoryLabel}</strong> credential for <strong>${title}</strong> has been issued by <strong>${issuer}</strong>.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin:0 0 22px 0;">
                <tr>
                  <td style="padding:16px 20px;font-size:13px;color:#334155;line-height:1.7;">
                    <div><strong>Credential ID:</strong> <span style="font-family:monospace;color:#0B1528;">${certificateId}</span></div>
                    <div><strong>Program / Title:</strong> ${title}</div>
                    <div><strong>Issue Date:</strong> ${issueDate}</div>
                    <div><strong>Issuer:</strong> ${issuer}</div>
                    <div><strong>Certificate PDF:</strong> Attached (${attachedPdfName})</div>
                  </td>
                </tr>
              </table>

              <div style="text-align:center;margin:0 0 18px 0;">
                <a href="${escapeHtml(credentialUrl)}" style="display:inline-block;background-color:#172D4D;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 26px;border-radius:8px;margin:4px;">
                  View Verified Credential &rarr;
                </a>
                <a href="${escapeHtml(shareUrls.linkedInAddToProfileUrl)}" style="display:inline-block;background-color:#0A66C2;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 22px;border-radius:8px;margin:4px;">
                  Add to LinkedIn Profile
                </a>
              </div>

              <div style="text-align:center;margin:0 0 22px 0;font-size:12.5px;">
                <span style="color:#475569;font-weight:600;margin-right:6px;">Share achievement:</span>
                <a href="${escapeHtml(shareUrls.linkedInShareUrl)}" style="color:#0A66C2;font-weight:600;text-decoration:underline;margin:0 6px;">Share on LinkedIn</a>
                &middot;
                <a href="${escapeHtml(shareUrls.facebookShareUrl)}" style="color:#1877F2;font-weight:600;text-decoration:underline;margin:0 6px;">Share on Facebook</a>
                &middot;
                <a href="${escapeHtml(shareUrls.whatsAppShareUrl)}" style="color:#15803D;font-weight:600;text-decoration:underline;margin:0 6px;">Share on WhatsApp</a>
              </div>

              <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:16px 18px;margin:0 0 20px 0;">
                <div style="font-size:13px;font-weight:700;color:#92400e;margin-bottom:8px;">Ready-to-Share Social Caption &amp; Recommendations</div>
                <p style="margin:0 0 10px 0;font-size:12.5px;color:#78350f;line-height:1.5;">
                  Share your achievement on LinkedIn, WhatsApp, or Facebook using the permanent verification link above so recruiters and peers can verify it instantly:
                </p>
                <pre style="white-space:pre-wrap;word-break:break-word;background-color:#ffffff;border:1px solid #fcd34d;border-radius:6px;padding:12px;font-family:inherit;font-size:12px;color:#334155;margin:0;">${primaryCaption}</pre>
              </div>

              <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
                <strong>Verification Link Notice:</strong> Anyone with your unique verification link or QR code can view this verified credential. Keep your PDF and verification link safe.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:11.5px;color:#64748b;text-align:center;">
              &copy; ${new Date().getUTCFullYear()} ${SITE_CONFIG.name} &middot; https://eihouseindia.in
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hello ${credential.participantName || 'Learner'},

Congratulations! Your verified credential for "${
    credential.credentialTitle || credential.webinarTitle || 'EI House Program'
  }" has been issued by ${credential.issuerName || DEFAULT_ISSUER_NAME}.

Credential ID: ${credential.certificateId || ''}
Program / Title: ${credential.credentialTitle || credential.webinarTitle || 'EI House Program'}
Issuer: ${credential.issuerName || DEFAULT_ISSUER_NAME}
Issue Date: ${formatCredentialDisplayDate(credential.issueDate)}
Certificate PDF: Attached (${input.pdfFileName || `${credential.certificateId || 'EI-House-Credential'}.pdf`})
Permanent Verification Link: ${credentialUrl}
Add to LinkedIn Profile: ${shareUrls.linkedInAddToProfileUrl}
Share on LinkedIn: ${shareUrls.linkedInShareUrl}
Share on Facebook: ${shareUrls.facebookShareUrl}
Share on WhatsApp: ${shareUrls.whatsAppShareUrl}

Ready-to-share caption:
${captions[0]?.text || ''}

Note: Anyone with this unique verification URL or QR code can verify your credential online.

Engineering Innovation House (EI House)
https://eihouseindia.in`;

  return {
    subject: 'EI House — Your Credential Has Been Issued',
    html,
    text,
  };
}

export async function sendCredentialIssuedEmail(
  input: SendCredentialEmailInput
): Promise<CredentialEmailDispatchResult> {
  const apiKey = resolveResendApiKey();

  if (!apiKey) {
    return {
      sent: false,
      provider: 'unconfigured',
      reason: 'Email provider API key is not configured on the server.',
    };
  }

  const from = resolveDefaultEmailFrom();

  try {
    const resend = new Resend(apiKey);
    const { subject, html, text } = buildCredentialIssuedEmailPayload(input);

    const response = await resend.emails.send({
      from,
      to: input.to,
      subject,
      html,
      text,
      replyTo: 'info@eihouseindia.in',
      ...(input.pdfBuffer
        ? {
            attachments: [
              {
                filename:
                  input.pdfFileName || `${input.credential.certificateId || 'EI-House-Credential'}.pdf`,
                content: input.pdfBuffer,
              },
            ],
          }
        : {}),
    });

    if (response.error) {
      return {
        sent: false,
        provider: 'resend',
        reason: response.error.message,
      };
    }

    return {
      sent: true,
      provider: 'resend',
      id: response.data?.id,
    };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      reason: err instanceof Error ? err.message : 'Credential email delivery failed.',
    };
  }
}
