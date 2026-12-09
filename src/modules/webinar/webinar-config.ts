import { z } from 'zod';

export interface WebinarConfig {
  isActive: boolean;
  formUrl: string;
  title: string;
  dateBadge: string;
  description: string;
  updatedAt?: string;
}

export const DEFAULT_WEBINAR_CONFIG: WebinarConfig = {
  isActive: false,
  formUrl: '',
  title: 'Live Engineering & Virtual Lab Webinar',
  dateBadge: 'Upcoming Live Session · IST',
  description:
    'Register below to reserve your seat for our live technical walkthrough, Q&A, and hands-on hardware demonstration.',
};

/**
 * Strictly validates that a URL is an HTTPS Google Forms link on docs.google.com/forms/...
 * Rejects http:, javascript:, data:, credential smuggling, custom ports, and non-Google domains.
 */
export function sanitizeGoogleFormUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    if (parsed.hostname.toLowerCase() !== 'docs.google.com') return null;
    if (!parsed.pathname.startsWith('/forms/') || parsed.pathname.length <= '/forms/'.length) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Normalizes a valid Google Form URL for iframe embedding by ensuring `?embedded=true`.
 * Returns an empty string if the input is not a valid Google Form URL.
 */
export function toGoogleFormEmbedUrl(validUrl: string): string {
  const safe = sanitizeGoogleFormUrl(validUrl);
  if (!safe) return '';

  try {
    const parsed = new URL(safe);
    parsed.searchParams.set('embedded', 'true');
    return parsed.toString();
  } catch {
    return '';
  }
}

function cleanText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
}

/**
 * Sanitizes and normalizes untrusted/stored webinar config into a safe WebinarConfig object.
 * Forces `isActive = false` whenever `formUrl` fails strict Google Form validation.
 */
export function normalizeWebinarConfig(raw: unknown): WebinarConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WEBINAR_CONFIG };
  }

  const data = raw as Record<string, unknown>;
  const safeUrl = typeof data.formUrl === 'string' ? sanitizeGoogleFormUrl(data.formUrl) || '' : '';

  return {
    isActive: Boolean(data.isActive) && safeUrl.length > 0,
    formUrl: safeUrl,
    title: cleanText(data.title, DEFAULT_WEBINAR_CONFIG.title, 140),
    dateBadge: cleanText(data.dateBadge, DEFAULT_WEBINAR_CONFIG.dateBadge, 80),
    description: cleanText(data.description, DEFAULT_WEBINAR_CONFIG.description, 400),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
  };
}

export const webinarAdminPayloadSchema = z
  .object({
    action: z.enum(['save', 'clear']).optional(),
    isActive: z.boolean().optional(),
    formUrl: z.string().trim().max(1000).optional(),
    title: z.string().trim().max(140).optional(),
    dateBadge: z.string().trim().max(80).optional(),
    description: z.string().trim().max(400).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === 'clear') return;

    const rawUrl = (val.formUrl ?? '').trim();
    if (rawUrl.length > 0 && sanitizeGoogleFormUrl(rawUrl) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['formUrl'],
        message: 'Google Form Link must be a valid HTTPS URL starting with https://docs.google.com/forms/',
      });
    }
    if (val.isActive && rawUrl.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['formUrl'],
        message: 'Please provide a valid https://docs.google.com/forms/... link before activating.',
      });
    }
  });
