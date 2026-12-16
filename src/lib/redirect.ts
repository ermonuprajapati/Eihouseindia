const AUTH_LOOP_PREFIXES = ['/auth', '/login', '/signup', '/register'] as const;
const AUTH_REDIRECT_TARGET_KEY = 'eihouse_auth_redirect_target';
const LAST_VISITED_URL_KEY = 'eihouse_last_visited_url';
const AUTH_REDIRECT_BACKUP_KEY = 'eihouse_auth_redirect_backup';
const REDIRECT_BACKUP_TTL_MS = 15 * 60 * 1000;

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
export function sanitizeRedirectPath(rawPath?: string | null, fallback = '/'): string {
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

function readBackupRedirectTarget(): string {
  if (typeof window === 'undefined') return '';
  try {
    if (typeof window.localStorage?.getItem !== 'function') return '';
    const raw = window.localStorage.getItem(AUTH_REDIRECT_BACKUP_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { path?: unknown; expiresAt?: unknown };
    if (typeof parsed?.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem?.(AUTH_REDIRECT_BACKUP_KEY);
      return '';
    }
    return typeof parsed.path === 'string' ? sanitizeReturnUrl(parsed.path, '') : '';
  } catch {
    return '';
  }
}

function writeBackupRedirectTarget(safeTarget: string): void {
  if (typeof window === 'undefined' || !safeTarget) return;
  try {
    if (typeof window.localStorage?.setItem !== 'function') return;
    window.localStorage.setItem(
      AUTH_REDIRECT_BACKUP_KEY,
      JSON.stringify({ path: safeTarget, expiresAt: Date.now() + REDIRECT_BACKUP_TTL_MS })
    );
  } catch {
    // Ignore storage quota or private-mode restriction
  }
}

/**
 * Records the current non-auth route into sessionStorage + 15-min localStorage backup
 * without overwriting an explicit in-progress redirect intent unnecessarily.
 */
export function recordNonAuthVisitedUrl(explicitPath?: string | null): string {
  if (typeof window === 'undefined') return '';
  try {
    const candidate =
      explicitPath !== undefined
        ? explicitPath
        : `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const safeTarget = sanitizeReturnUrl(candidate, '');
    if (safeTarget) {
      window.sessionStorage?.setItem?.(LAST_VISITED_URL_KEY, safeTarget);
      writeBackupRedirectTarget(safeTarget);
    }
    return safeTarget;
  } catch {
    return '';
  }
}

/**
 * Captures an originating non-auth URL into both sessionStorage and a 15-minute
 * timestamped localStorage backup for cross-tab / OAuth redirect durability.
 */
export function captureReturnUrl(explicitPath?: string | null): string {
  if (typeof window === 'undefined') return '';
  try {
    const candidate =
      explicitPath !== undefined
        ? explicitPath
        : `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const safeTarget = sanitizeReturnUrl(candidate, '');
    if (safeTarget) {
      window.sessionStorage?.setItem?.(AUTH_REDIRECT_TARGET_KEY, safeTarget);
      window.sessionStorage?.setItem?.(LAST_VISITED_URL_KEY, safeTarget);
      writeBackupRedirectTarget(safeTarget);
    }
    return safeTarget;
  } catch {
    return '';
  }
}

/**
 * Non-destructively reads the stored return URL across URL query (`?redirect=`),
 * `sessionStorage`, 15-min `localStorage` backup, last visited non-auth page,
 * and same-origin `document.referrer`.
 */
export function peekStoredRedirectTarget(fallback?: string): string {
  const resolvedFallback =
    fallback !== undefined ? fallback : getSafeReferrerReturnUrl() || '/';
  if (typeof window === 'undefined') return resolvedFallback;
  try {
    const rawQuery = new URLSearchParams(window.location.search).get('redirect');
    const urlTarget = sanitizeReturnUrl(rawQuery, '');
    if (urlTarget) return urlTarget;
    // Reject explicit unsafe ?redirect= params directly rather than trusting prior storage
    if (rawQuery && rawQuery.trim().length > 0) {
      return resolvedFallback;
    }

    const sessionTarget = sanitizeReturnUrl(
      window.sessionStorage?.getItem?.(AUTH_REDIRECT_TARGET_KEY),
      ''
    );
    if (sessionTarget) return sessionTarget;

    const backupTarget = readBackupRedirectTarget();
    if (backupTarget) return backupTarget;

    const lastVisited = sanitizeReturnUrl(
      window.sessionStorage?.getItem?.(LAST_VISITED_URL_KEY),
      ''
    );
    if (lastVisited) return lastVisited;

    const referrerTarget = getSafeReferrerReturnUrl();
    return referrerTarget || resolvedFallback;
  } catch {
    return resolvedFallback;
  }
}

/**
 * Alias for `peekStoredRedirectTarget` (non-destructive).
 */
export function getStoredRedirectTarget(fallback?: string): string {
  return peekStoredRedirectTarget(fallback);
}

/**
 * Clears all stored redirect targets (invoke ONLY right before final navigation or on logout).
 */
export function clearStoredRedirectTarget(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage?.removeItem?.(AUTH_REDIRECT_TARGET_KEY);
    window.sessionStorage?.removeItem?.(LAST_VISITED_URL_KEY);
    if (typeof window.localStorage?.removeItem === 'function') {
      window.localStorage.removeItem(AUTH_REDIRECT_BACKUP_KEY);
    }
  } catch {
    // Ignore storage cleanup restrictions
  }
}
