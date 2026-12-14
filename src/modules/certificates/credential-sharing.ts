import {
  CREDENTIAL_CATEGORY_LABELS,
  DEFAULT_ISSUER_NAME,
  normalizeCredentialIssueDate,
  type CertificateVerificationResponse,
  type CredentialCategory,
} from '@/modules/certificates/certificate-shared';

export interface CredentialShareUrls {
  linkedInAddToProfileUrl: string;
  linkedInShareUrl: string;
  whatsAppShareUrl: string;
  facebookShareUrl: string;
}

export interface CredentialCaptionOption {
  id: string;
  label: string;
  text: string;
}

/**
 * Extracts 4-digit year and 1-based month from ISO `YYYY-MM-DD` or human-readable date strings.
 */
export function parseIssueYearMonth(issueDate: string | null): { year?: string; month?: string } {
  if (!issueDate) return {};
  const normalized = normalizeCredentialIssueDate(issueDate) || issueDate.trim();
  const isoMatch = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(normalized);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) {
      return { year: String(year), month: String(month) };
    }
  }

  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    const year = parsed.getUTCFullYear();
    const month = parsed.getUTCMonth() + 1;
    if (year >= 2000 && year <= 2100) {
      return { year: String(year), month: String(month) };
    }
  }

  return {};
}

export function formatCredentialDisplayDate(issueDate: string | null): string {
  if (!issueDate) return 'Issued by EI House';
  const normalized = normalizeCredentialIssueDate(issueDate) || issueDate.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(normalized);
  const parsed = isoMatch
    ? new Date(Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])))
    : new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    return normalized;
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

/**
 * Builds the official LinkedIn "Add Licenses & Certifications" deep-link.
 */
export function buildLinkedInAddToProfileUrl(
  credential: CertificateVerificationResponse,
  credentialUrl: string
): string {
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: credential.credentialTitle || credential.webinarTitle || 'EI House Verified Credential',
    organizationName: credential.issuerName || DEFAULT_ISSUER_NAME,
    certUrl: credentialUrl,
  });

  if (credential.certificateId) {
    params.set('certId', credential.certificateId);
  }

  const { year, month } = parseIssueYearMonth(credential.issueDate);
  if (year) params.set('issueYear', year);
  if (month) params.set('issueMonth', month);

  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function buildSocialShareUrls(
  credential: CertificateVerificationResponse,
  credentialUrl: string
): CredentialShareUrls {
  const title = credential.credentialTitle || credential.webinarTitle || 'Engineering Credential';
  const issuer = credential.issuerName || DEFAULT_ISSUER_NAME;
  const certIdPart = credential.certificateId ? ` (Credential ID: ${credential.certificateId})` : '';
  const whatsAppText = `I earned a verified credential in "${title}" from ${issuer}${certIdPart}. Verify here: ${credentialUrl}`;

  return {
    linkedInAddToProfileUrl: buildLinkedInAddToProfileUrl(credential, credentialUrl),
    linkedInShareUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      credentialUrl
    )}`,
    whatsAppShareUrl: `https://wa.me/?text=${encodeURIComponent(whatsAppText)}`,
    facebookShareUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      credentialUrl
    )}`,
  };
}

function getCategoryActionPhrase(category: CredentialCategory | null): string {
  switch (category) {
    case 'COURSE':
      return 'completing the practical engineering course';
    case 'INTERNSHIP':
      return 'completing the engineering internship';
    case 'WORKSHOP':
      return 'completing the hands-on workshop';
    case 'TRAINING':
      return 'completing the technical training program';
    case 'ACHIEVEMENT':
      return 'receiving recognition for';
    case 'WEBINAR':
      return 'attending and completing the live technical session';
    default:
      return 'earning the verified credential';
  }
}

/**
 * Generates ready-made professional captions with EI House issuer attribution.
 */
export function buildCredentialCaptions(
  credential: CertificateVerificationResponse,
  credentialUrl: string
): CredentialCaptionOption[] {
  const title = credential.credentialTitle || credential.webinarTitle || 'Engineering Program';
  const issuer = credential.issuerName || DEFAULT_ISSUER_NAME;
  const categoryLabel = credential.category
    ? CREDENTIAL_CATEGORY_LABELS[credential.category]
    : 'Verified Credential';
  const actionPhrase = getCategoryActionPhrase(credential.category);
  const idLine = credential.certificateId ? `\nCredential ID: ${credential.certificateId}` : '';

  return [
    {
      id: 'linkedin-professional',
      label: 'LinkedIn Professional Post',
      text: `Excited to share that I have earned a ${categoryLabel} credential from ${issuer} for ${actionPhrase} "${title}".\n\nThank you to the EI House engineering team for the hands-on learning experience.${idLine}\nVerify credential: ${credentialUrl}\n\n#Engineering #EmbeddedSystems #EIH #EIHouseIndia #ContinuousLearning`,
    },
    {
      id: 'technical-highlight',
      label: 'Technical Portfolio Update',
      text: `New milestone unlocked: "${title}" — verified by ${issuer}.${idLine}\n\nAlways sharpening practical hardware and firmware engineering skills.\nVerification link: ${credentialUrl}\n\n#HardwareEngineering #STEM #Electronics #EIHouse`,
    },
    {
      id: 'concise-whatsapp',
      label: 'Short Achievement Caption',
      text: `Proud to receive my verified credential for "${title}" issued by ${issuer}.${idLine}\nVerify online: ${credentialUrl}`,
    },
  ];
}
