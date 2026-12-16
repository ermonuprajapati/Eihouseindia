import 'server-only';
import { Resend } from 'resend';
import { SITE_CONFIG } from '@/config/site';
import { escapeHtml, isEmailSuppressed, logOutboundEmail } from '@/lib/email-guard';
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

export function buildCredentialIssuedEmailPayload(input: SendCredentialEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const { credential, credentialUrl } = input;
  const rawRecipientName = credential.participantName || 'Learner';
  const rawTitle = credential.credentialTitle || credential.webinarTitle || 'EI House Program';
  const rawCertificateId = credential.certificateId || 'EI House Credential';
  const rawIssueDate = formatCredentialDisplayDate(credential.issueDate);
  const rawIssuer = credential.issuerName || DEFAULT_ISSUER_NAME;
  const rawCategoryLabel = credential.category
    ? CREDENTIAL_CATEGORY_LABELS[credential.category]
    : 'Verified Credential';
  const rawAttachedPdfName =
    input.pdfFileName || `${credential.certificateId || 'EI-House-Credential'}.pdf`;

  const recipientName = escapeHtml(rawRecipientName);
  const title = escapeHtml(rawTitle);
  const certificateId = escapeHtml(rawCertificateId);
  const issueDate = escapeHtml(rawIssueDate);
  const issuer = escapeHtml(rawIssuer);
  const categoryLabel = escapeHtml(rawCategoryLabel);
  const attachedPdfName = escapeHtml(rawAttachedPdfName);
  const safeCredentialUrl = escapeHtml(credentialUrl);

  const canonicalBaseUrl = escapeHtml((SITE_CONFIG.canonicalUrl || 'https://eihouseindia.in').replace(/\/+$/, ''));
  const logoUrl = `${canonicalBaseUrl}/images/logo.png`;
  const siteDisplayName = escapeHtml(SITE_CONFIG.name);
  const siteBrandName = escapeHtml(SITE_CONFIG.brandName);
  const siteTagline = escapeHtml(SITE_CONFIG.tagline);
  const supportEmail = escapeHtml(SITE_CONFIG.emails?.info || 'info@eihouseindia.in');

  const shareUrls = buildSocialShareUrls(credential, credentialUrl);
  const captions = buildCredentialCaptions(credential, credentialUrl);
  const primaryCaption = escapeHtml(captions[0]?.text || '');

  const preheaderText = escapeHtml(
    `Congratulations ${rawRecipientName} — your official EI House ${rawCategoryLabel} credential (${rawCertificateId}) and PDF certificate are ready.`
  );

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>${title} — ${siteDisplayName}</title>
  <style type="text/css">
    @media only screen and (max-width: 620px) {
      .ei-outer-pad { padding: 16px 10px !important; }
      .ei-header-pad { padding: 20px 20px !important; }
      .ei-body-pad { padding: 24px 20px !important; }
      .ei-footer-pad { padding: 20px 20px !important; }
      .ei-stack-col { display: block !important; width: 100% !important; box-sizing: border-box !important; }
      .ei-btn-cell { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; }
      .ei-btn-link { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: center !important; }
      .ei-share-link { display: inline-block !important; margin: 4px 6px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#EEF2F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;color:#0B1528;">
  <!-- Accessible Inbox Preheader -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#EEF2F7;">
    ${preheaderText} &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EEF2F7;">
    <tr>
      <td align="center" class="ei-outer-pad" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background-color:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #D8E0EB;box-shadow:0 8px 24px rgba(11,21,40,0.08);">
          <!-- Executive Navy Brand Header with Original Logo -->
          <tr>
            <td class="ei-header-pad" style="background-color:#0B1528;padding:26px 32px;border-bottom:3px solid #C6933A;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="58" valign="middle" style="width:58px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="background-color:#FFFFFF;border-radius:10px;border:1px solid #C6933A;">
                      <tr>
                        <td style="padding:4px;">
                          <img src="${logoUrl}" width="44" height="44" alt="${siteBrandName} Logo" style="display:block;width:44px;height:44px;border:0;outline:none;text-decoration:none;border-radius:6px;" />
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" style="padding-left:16px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#E5B95C;margin:0 0 3px 0;">
                      Official Digital Credential Registry
                    </div>
                    <div style="font-size:19px;font-weight:800;letter-spacing:0.3px;color:#FFFFFF;line-height:1.25;margin:0;">
                      ${siteDisplayName}
                    </div>
                    <div style="font-size:12px;color:#CBD5E1;margin:3px 0 0 0;font-weight:500;">
                      ${siteBrandName} &middot; ${siteTagline}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td class="ei-body-pad" style="padding:32px 32px 28px 32px;color:#1E293B;">
              <!-- Status Pill + Personalized Heading -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px 0;">
                <tr>
                  <td style="background-color:#FBF6EA;border:1px solid #E5C98B;border-radius:999px;padding:5px 12px;font-size:11px;font-weight:700;letter-spacing:0.9px;text-transform:uppercase;color:#8A5A10;">
                    Verified ${categoryLabel} Credential
                  </td>
                </tr>
              </table>

              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.28;font-weight:800;letter-spacing:-0.02em;color:#0B1528;">
                Certificate Issued to ${recipientName}
              </h1>

              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:#334155;">
                Dear <strong style="color:#0B1528;">${recipientName}</strong>,<br />
                Congratulations on your achievement. Your official verified <strong>${categoryLabel}</strong> credential for <strong style="color:#0B1528;">${title}</strong> has been issued by <strong>${issuer}</strong> and recorded in our public verification registry.
              </p>

              <!-- Structured Credential Record Table -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F8FAFC;border:1px solid #DCE4F0;border-top:3px solid #C6933A;border-radius:10px;margin:0 0 22px 0;">
                <tr>
                  <td style="padding:18px 22px;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#475569;margin:0 0 12px 0;">
                      Credential Summary
                    </div>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:13.5px;line-height:1.55;">
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 6px 0;color:#475569;font-weight:600;border-bottom:1px solid #E2E8F0;">Recipient Name</td>
                        <td valign="top" style="padding:6px 0;color:#0B1528;font-weight:700;border-bottom:1px solid #E2E8F0;">${recipientName}</td>
                      </tr>
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 6px 0;color:#475569;font-weight:600;border-bottom:1px solid #E2E8F0;">Program / Title</td>
                        <td valign="top" style="padding:6px 0;color:#0B1528;font-weight:700;border-bottom:1px solid #E2E8F0;">${title}</td>
                      </tr>
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 6px 0;color:#475569;font-weight:600;border-bottom:1px solid #E2E8F0;">Credential ID</td>
                        <td valign="top" style="padding:6px 0;border-bottom:1px solid #E2E8F0;">
                          <span style="display:inline-block;background-color:#EEF2F7;border:1px solid #CBD5E1;border-radius:5px;padding:2px 8px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:12px;font-weight:700;color:#0B1528;letter-spacing:0.2px;white-space:nowrap;">${certificateId}</span>
                        </td>
                      </tr>
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 6px 0;color:#475569;font-weight:600;border-bottom:1px solid #E2E8F0;">Issue Date</td>
                        <td valign="top" style="padding:6px 0;color:#0B1528;font-weight:600;border-bottom:1px solid #E2E8F0;">${issueDate}</td>
                      </tr>
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 6px 0;color:#475569;font-weight:600;border-bottom:1px solid #E2E8F0;">Issuing Authority</td>
                        <td valign="top" style="padding:6px 0;color:#0B1528;font-weight:600;border-bottom:1px solid #E2E8F0;">${issuer}</td>
                      </tr>
                      <tr>
                        <td width="132" valign="top" style="padding:6px 10px 0 0;color:#475569;font-weight:600;">Verification Status</td>
                        <td valign="top" style="padding:6px 0 0 0;">
                          <span style="display:inline-block;background-color:#ECFDF5;border:1px solid #A7F3D0;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;color:#065F46;">
                            Active &amp; Publicly Verifiable
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- PDF Certificate Attachment Presentation -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FFFFFF;border:1px solid #DCE4F0;border-left:4px solid #0B1528;border-radius:8px;margin:0 0 24px 0;">
                <tr>
                  <td style="padding:14px 18px;">
                    <div style="font-size:13px;font-weight:700;color:#0B1528;margin:0 0 4px 0;">
                      Certificate PDF: Attached (${attachedPdfName})
                    </div>
                    <div style="font-size:12.5px;line-height:1.55;color:#475569;margin:0;">
                      Your print-ready official PDF certificate is attached directly to this message and contains an embedded verification QR code linked to your permanent EI House verification URL.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Primary Verification CTA & LinkedIn Profile CTA -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px 0;">
                <tr>
                  <td align="center">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="ei-btn-cell" style="padding:0 6px 8px 6px;">
                          <a href="${safeCredentialUrl}" class="ei-btn-link" style="display:inline-block;background-color:#0B1528;border:1px solid #C6933A;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;line-height:1.2;padding:13px 26px;border-radius:8px;">
                            View Verified Credential &rarr;
                          </a>
                        </td>
                        <td class="ei-btn-cell" style="padding:0 6px 8px 6px;">
                          <a href="${escapeHtml(shareUrls.linkedInAddToProfileUrl)}" class="ei-btn-link" style="display:inline-block;background-color:#0A66C2;border:1px solid #0A66C2;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;line-height:1.2;padding:13px 22px;border-radius:8px;">
                            Add to LinkedIn Profile
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Social Sharing Links -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;margin:0 0 22px 0;">
                <tr>
                  <td align="center" style="padding:14px 10px;font-size:13px;line-height:1.6;">
                    <span style="color:#334155;font-weight:700;margin-right:6px;">Share credential:</span>
                    <a href="${escapeHtml(shareUrls.linkedInShareUrl)}" class="ei-share-link" style="color:#0A66C2;font-weight:700;text-decoration:underline;margin:0 8px;">Share on LinkedIn</a>
                    <span style="color:#CBD5E1;">&bull;</span>
                    <a href="${escapeHtml(shareUrls.facebookShareUrl)}" class="ei-share-link" style="color:#1877F2;font-weight:700;text-decoration:underline;margin:0 8px;">Share on Facebook</a>
                    <span style="color:#CBD5E1;">&bull;</span>
                    <a href="${escapeHtml(shareUrls.whatsAppShareUrl)}" class="ei-share-link" style="color:#15803D;font-weight:700;text-decoration:underline;margin:0 8px;">Share on WhatsApp</a>
                  </td>
                </tr>
              </table>

              <!-- Ready-to-Share Caption Card -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FBF8F1;border:1px solid #E8D5A3;border-radius:10px;margin:0 0 20px 0;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:12.5px;font-weight:700;letter-spacing:0.3px;color:#78350F;margin:0 0 6px 0;">
                      Ready-to-Share Achievement Post
                    </div>
                    <p style="margin:0 0 10px 0;font-size:12.5px;color:#6B4412;line-height:1.5;">
                      Copy the text below when sharing on LinkedIn, Facebook, or WhatsApp so recruiters and peers can independently verify your credential:
                    </p>
                    <pre style="white-space:pre-wrap;word-break:break-word;background-color:#FFFFFF;border:1px solid #E5C98B;border-radius:6px;padding:12px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:1.55;color:#1E293B;margin:0;">${primaryCaption}</pre>
                  </td>
                </tr>
              </table>

              <!-- Permanent Verification Link Fallback & Notice -->
              <p style="margin:0 0 8px 0;font-size:12px;color:#475569;line-height:1.6;">
                <strong>Permanent Verification URL:</strong><br />
                <a href="${safeCredentialUrl}" style="color:#0B1528;word-break:break-all;text-decoration:underline;">${safeCredentialUrl}</a>
              </p>
              <p style="margin:0;font-size:12px;color:#64748B;line-height:1.55;">
                <strong>Authenticity Notice:</strong> Anyone with your unique verification URL or attached QR code can confirm credential authenticity at EI House. Keep your official PDF and verification link in a safe place.
              </p>
            </td>
          </tr>

          <!-- Corporate Footer -->
          <tr>
            <td class="ei-footer-pad" style="background-color:#0B1528;border-top:2px solid #C6933A;padding:22px 32px;text-align:center;">
              <div style="font-size:13px;font-weight:700;color:#FFFFFF;margin:0 0 4px 0;">
                ${siteDisplayName} (${escapeHtml(SITE_CONFIG.shortName)})
              </div>
              <div style="font-size:12px;color:#E5B95C;margin:0 0 10px 0;">
                ${siteTagline}
              </div>
              <div style="font-size:12px;color:#CBD5E1;line-height:1.6;margin:0 0 8px 0;">
                Official Website: <a href="${canonicalBaseUrl}" style="color:#FFFFFF;text-decoration:underline;">eihouseindia.in</a>
                &nbsp;&middot;&nbsp;
                Credential Support: <a href="mailto:${supportEmail}" style="color:#FFFFFF;text-decoration:underline;">${supportEmail}</a>
              </div>
              <div style="font-size:11px;color:#94A3B8;margin:0;">
                &copy; ${new Date().getUTCFullYear()} ${siteDisplayName}. All rights reserved.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${SITE_CONFIG.name} (${SITE_CONFIG.brandName})
Official Digital Credential Registry — ${SITE_CONFIG.tagline}
========================================================================

Certificate Issued to ${rawRecipientName}

Dear ${rawRecipientName},

Congratulations! Your verified ${rawCategoryLabel} credential for "${rawTitle}" has been issued by ${rawIssuer}.

CREDENTIAL SUMMARY
------------------
Recipient Name    : ${rawRecipientName}
Program / Title   : ${rawTitle}
Credential Type   : ${rawCategoryLabel}
Credential ID     : ${rawCertificateId}
Issue Date        : ${rawIssueDate}
Issuing Authority : ${rawIssuer}
Verification      : Active & Publicly Verifiable
Certificate PDF   : Attached (${rawAttachedPdfName})

VERIFY & ADD TO PROFILE
-----------------------
View Verified Credential : ${credentialUrl}
Add to LinkedIn Profile  : ${shareUrls.linkedInAddToProfileUrl}

SHARE YOUR CREDENTIAL
---------------------
Share on LinkedIn: ${shareUrls.linkedInShareUrl}
Share on Facebook: ${shareUrls.facebookShareUrl}
Share on WhatsApp: ${shareUrls.whatsAppShareUrl}

READY-TO-SHARE CAPTION
----------------------
${captions[0]?.text || ''}

Note: Anyone with this unique verification URL or the QR code inside your attached PDF can verify your credential online.

${SITE_CONFIG.name} (${SITE_CONFIG.shortName})
Official Website   : ${SITE_CONFIG.canonicalUrl || 'https://eihouseindia.in'}
Credential Support : ${SITE_CONFIG.emails?.info || 'info@eihouseindia.in'}`;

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

  const suppression = await isEmailSuppressed(input.to);
  if (suppression.suppressed) {
    return {
      sent: false,
      provider: 'resend',
      reason: 'Suppressed: recipient previously bounced or complained.',
    };
  }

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

    await logOutboundEmail({
      resendId: response.data?.id,
      to: input.to,
      from,
      subject,
      source: 'credential',
      status: 'sent',
    });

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
