/**
 * Server-only configuration secrets and privileged operational addresses.
 * Never import this module from Client Components.
 */
export function getBootstrapAdminEmail(): string {
  return (process.env.BOOTSTRAP_ADMIN_EMAIL || 'er.monuprajapati.2024@gmail.com')
    .trim()
    .toLowerCase();
}
