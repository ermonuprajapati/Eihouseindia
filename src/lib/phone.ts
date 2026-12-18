export interface NormalizedPhoneResult {
  valid: boolean;
  normalized: string;
  e164: string;
  error?: string;
}

const INVALID_PHONE_ERROR =
  'Please enter a valid mobile number (10-digit Indian number or international format with + country code, e.g. +14155552671).';

function isAllSameDigits(digits: string): boolean {
  return /^(\d)\1+$/.test(digits);
}

/**
 * Normalizes an Indian or international mobile number.
 * - Strips spaces, hyphens, parentheses, and dots.
 * - Normalizes 10-digit Indian numbers (starting 6-9), 0-prefixed 11-digit,
 *   and +91/91-prefixed numbers to a canonical 10-digit `normalized`
 *   key and `+91XXXXXXXXXX` E.164 string.
 * - Supports international E.164 numbers (`+[1-9]\d{7,14}`).
 */
export function normalizePhoneNumber(raw: string): NormalizedPhoneResult {
  const cleaned = String(raw || '').trim().replace(/[\s\-().]/g, '');

  if (!cleaned) {
    return { valid: false, normalized: '', e164: '', error: 'Mobile number is required.' };
  }

  // Indian 10-digit format: 6-9 followed by 9 digits
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    if (isAllSameDigits(cleaned)) {
      return { valid: false, normalized: '', e164: '', error: INVALID_PHONE_ERROR };
    }
    return {
      valid: true,
      normalized: cleaned,
      e164: `+91${cleaned}`,
    };
  }

  // Indian with leading 0: 0 + 10 digits
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    const ten = cleaned.slice(1);
    if (isAllSameDigits(ten)) {
      return { valid: false, normalized: '', e164: '', error: INVALID_PHONE_ERROR };
    }
    return {
      valid: true,
      normalized: ten,
      e164: `+91${ten}`,
    };
  }

  // Indian with 91, +91, 0091, or +910 prefix
  if (/^(?:(?:\+|00)?91)0?[6-9]\d{9}$/.test(cleaned)) {
    const ten = cleaned.slice(-10);
    if (isAllSameDigits(ten)) {
      return { valid: false, normalized: '', e164: '', error: INVALID_PHONE_ERROR };
    }
    return {
      valid: true,
      normalized: ten,
      e164: `+91${ten}`,
    };
  }

  // General international E.164 (+ followed by 8 to 15 digits)
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) {
    const digits = cleaned.slice(1);
    if (isAllSameDigits(digits)) {
      return { valid: false, normalized: '', e164: '', error: INVALID_PHONE_ERROR };
    }
    return {
      valid: true,
      normalized: digits,
      e164: cleaned,
    };
  }

  return {
    valid: false,
    normalized: '',
    e164: '',
    error: INVALID_PHONE_ERROR,
  };
}

/**
 * Returns true if the login identifier looks like a phone number rather than an email.
 */
export function isPhoneIdentifier(identifier: string): boolean {
  const trimmed = String(identifier || '').trim();
  if (!trimmed || trimmed.includes('@')) return false;
  const stripped = trimmed.replace(/[\s\-().+]/g, '');
  return /^\d{7,15}$/.test(stripped);
}
