/**
 * Server-only configuration secrets and privileged operational addresses.
 * Never import this module from Client Components.
 */
export function getBootstrapAdminEmail(): string {
  return (process.env.BOOTSTRAP_ADMIN_EMAIL || 'er.monuprajapati.2024@gmail.com')
    .trim()
    .toLowerCase();
}

export function isPlaceholderResendApiKey(value: string | undefined): boolean {
  const trimmed = (value || '').trim();
  return !trimmed || trimmed === 're_YOUR_RESEND_API_KEY' || trimmed.startsWith('re_YOUR_');
}

/**
 * Resolves the active Resend API key across supported env var names,
 * skipping empty or placeholder (`re_YOUR_*`) values so a real `RESEND_API_KEY`
 * is never masked by a template default in `RESEND_API_MAIN` or `EMAIL_PROVIDER_API_KEY`.
 */
export function resolveResendApiKey(): string | null {
  const candidates = [
    process.env.EMAIL_PROVIDER_API_KEY,
    process.env.RESEND_API_MAIN,
    process.env.RESEND_API_KEY,
  ];
  for (const candidate of candidates) {
    if (!isPlaceholderResendApiKey(candidate)) {
      return candidate!.trim();
    }
  }
  return null;
}

export function resolveDefaultEmailFrom(): string {
  return (
    process.env.MAIL_FROM ||
    process.env.RESEND_FROM_EMAIL ||
    'Engineering Innovation House <info@eihouseindia.in>'
  );
}
