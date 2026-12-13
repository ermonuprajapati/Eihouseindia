/**
 * Parses an INR display price string (e.g. "₹899", "₹2,499", "899.50") into integer paise.
 * Returns null if the price is missing, non-numeric, or <= 0.
 */
export function parseInrPriceToPaise(rawPrice: string | number | undefined | null): number | null {
  if (typeof rawPrice === 'number') {
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) return null;
    return Math.round(rawPrice * 100);
  }
  if (typeof rawPrice !== 'string') return null;

  const cleaned = rawPrice.replace(/[₹,\s]/g, '').replace(/^INR/i, '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const rupees = Number(cleaned);
  if (!Number.isFinite(rupees) || rupees <= 0) {
    return null;
  }

  return Math.round(rupees * 100);
}

/**
 * Formats integer paise into a human-readable INR currency string (e.g. "₹2,499").
 */
export function formatPaiseToInr(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}
