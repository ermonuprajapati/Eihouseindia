const AUTH_LOOP_PREFIXES = ['/auth', '/login', '/signup', '/register'] as const;

export function isAuthRoutePath(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  return AUTH_LOOP_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Sanitizes and validates internal redirect paths.
 * Strictly prevents open-redirect vulnerabilities and auth-page redirect loops
 * by allowing only safe relative internal URLs.
 */
export function sanitizeRedirectPath(rawPath?: string | null, fallback = '/dashboard'): string {
  if (!rawPath || typeof rawPath !== 'string') return fallback;

  const trimmed = rawPath.trim();

  // Must begin with a single forward slash and never a protocol-relative '//' or '/\'
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('\\')
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    // Ensure the hostname did not escape to an external domain
    if (parsed.origin !== 'http://localhost' || !parsed.pathname.startsWith('/')) {
      return fallback;
    }
    if (isAuthRoutePath(parsed.pathname)) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validates that a candidate return URL is a safe relative internal path
 * and does not loop back to login/signup/auth pages.
 */
export function sanitizeReturnUrl(rawUrl?: string | null, fallback = '/'): string {
  return sanitizeRedirectPath(rawUrl, fallback);
}

/**
 * Builds an auth route URL (`/auth/login`, `/auth/register`, etc.) preserving
 * the validated originating route via `?redirect=...` when safe and non-auth.
 */
export function buildAuthHref(
  authPath: '/auth/login' | '/auth/register' | '/auth/forgot-password',
  returnUrl?: string | null
): string {
  const safeReturn = sanitizeReturnUrl(returnUrl, '');
  if (!safeReturn) return authPath;
  return `${authPath}?redirect=${encodeURIComponent(safeReturn)}`;
}

/**
 * Extracts a safe same-origin return path from `document.referrer` when available
 * (returning `''` in SSR, test environments, or when referrer is an auth page).
 */
export function getSafeReferrerReturnUrl(): string {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.referrer) {
    return '';
  }
  try {
    const refUrl = new URL(document.referrer);
    if (refUrl.origin !== window.location.origin) {
      return '';
    }
    return sanitizeReturnUrl(`${refUrl.pathname}${refUrl.search}${refUrl.hash}`, '');
  } catch {
    return '';
  }
}
