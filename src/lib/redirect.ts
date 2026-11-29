/**
 * Sanitizes and validates internal redirect paths.
 * Strictly prevents open-redirect vulnerabilities by allowing only safe relative URLs.
 */
export function sanitizeRedirectPath(rawPath?: string | null, fallback = '/dashboard'): string {
  if (!rawPath || typeof rawPath !== 'string') return fallback;

  const trimmed = rawPath.trim();

  // Must begin with a single forward slash and never a protocol-relative '//' or '/\'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    // Ensure the hostname did not escape to an external domain
    if (parsed.origin !== 'http://localhost' || !parsed.pathname.startsWith('/')) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
