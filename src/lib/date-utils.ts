/**
 * Formats an ISO timestamp or Date in deterministic UTC (`en-US`) so SSR
 * (e.g. Vercel UTC) and client browsers in any timezone hydrate identically.
 */
export function formatUtcDisplayDate(
  rawDate: string | Date | null | undefined,
  monthStyle: 'short' | 'long' = 'short'
): string {
  if (!rawDate) return '';
  const parsed = rawDate instanceof Date ? rawDate : new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return typeof rawDate === 'string' ? rawDate : '';
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: monthStyle,
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}
