import type {
  ComponentTemplate,
  ComponentTaxonomyEntry,
} from '@/modules/engineering-lab/circuit-engine/taxonomy/types';

export interface ResolvedCatalogDatasheetLinks {
  id: string;
  partNumber: string;
  manufacturer: string;
  cleanSearchTerm: string;
  localDatasheetUrl: string;
  datasheetUrl: string;
  verifiedManufacturerUrl?: string;
  allDataSheetUrl: string;
  digiKeyUrl: string;
  mouserUrl: string;
}

const BARE_ROOT_URLS = new Set([
  'https://www.alldatasheet.com',
  'https://www.alldatasheet.com/',
  'https://alldatasheet.com',
  'https://www.ti.com',
  'https://www.ti.com/',
  'https://www.se.com/datasheets',
  'https://www.se.com/datasheets/',
]);

const GENERIC_TYPE_PART_TOKENS = new Set([
  'RESISTOR',
  'CAPACITOR',
  'INDUCTOR',
  'DIODE',
  'LED',
  'LED_RGB',
  'POTENTIOMETER',
  'PUSHBUTTON',
  'SLIDE_SWITCH',
  'SWITCH_SPST',
  'BATTERY',
  'DC_VOLTAGE',
  'AC_VOLTAGE',
  'GROUND',
  'VCC',
  'TRANSFORMER',
  'CRYSTAL',
  'CRYSTAL_RTC',
  'BUZZER',
  'BUZZER_ACTIVE',
  'SERVO',
  'RELAY',
  'WIRE',
]);

/**
 * Generates a deterministic, URL-safe canonical datasheet ID for any of the 8,880 catalog entries.
 */
export function getCatalogDatasheetId(
  entry: Pick<ComponentTemplate, 'templateId' | 'type' | 'name' | 'partNumber' | 'manufacturerPartNumber'>
): string {
  if (entry.templateId && entry.templateId.trim().length > 0) {
    return entry.templateId.trim();
  }
  const base = (entry.manufacturerPartNumber || entry.partNumber || entry.name || entry.type || 'component')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  const typePrefix = (entry.type || 'comp')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (base.startsWith(typePrefix)) {
    return `cat_${base}`;
  }
  return `cat_${typePrefix}_${base}`;
}

/**
 * Extracts a clean, human/search-engine friendly part number or series string
 * for AllDataSheet / DigiKey / Mouser lookups (never dirty underscores or internal IDs).
 */
export function getCleanDatasheetSearchTerm(
  entry: Partial<ComponentTemplate>
): string {
  const candidates = [
    entry.manufacturerPartNumber,
    entry.partNumber,
    entry.series,
    entry.defaultValue,
    entry.name,
    entry.type,
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    let cleaned = raw.trim();
    if (!cleaned) continue;

    // Strip parenthetical annotations if long
    const parenRemoved = cleaned.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (parenRemoved.length >= 2) cleaned = parenRemoved;

    // Take primary part before slash alternatives e.g. "5AR4 / GZ34" -> "5AR4"
    if (cleaned.includes('/')) {
      cleaned = cleaned.split('/')[0].trim();
    }

    // Skip generic internal enum tokens
    const upper = cleaned.toUpperCase();
    if (GENERIC_TYPE_PART_TOKENS.has(upper)) continue;

    // Clean underscores used as separators in synthetic codes like Z80_Z84C00 or ARM_CORTEX_M4
    if (cleaned.includes('_')) {
      cleaned = cleaned.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // Strip synthetic "-01".." -10" numbering suffixes only when prefixed by another dash
    cleaned = cleaned.replace(/^([A-Z0-9-]+)-\d{2}$/i, '$1');

    if (cleaned.length >= 2) {
      return cleaned;
    }
  }

  return (entry.name || entry.type || 'Component').replace(/_/g, ' ').trim();
}

/**
 * Returns true if the URL is a genuine, non-dead, non-Wikipedia, non-generic-root datasheet URL.
 */
export function isVerifiedExternalDatasheetUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('/')) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();

  // Reject dead internal placeholder domains and encyclopedias
  if (host.includes('eihouseindia.in') || host.includes('eihouse.in')) return false;
  if (host.includes('wikipedia.org')) return false;
  if (BARE_ROOT_URLS.has(trimmed) || BARE_ROOT_URLS.has(trimmed.replace(/\/$/, ''))) return false;

  // For AllDataSheet search links, reject dirty searchwords with underscores, spaces, or slashes
  if (host.includes('alldatasheet.com')) {
    const sw = parsed.searchParams.get('Searchword') || '';
    if (!sw || sw.length < 2 || sw.includes('_') || sw.includes(' ') || sw.includes('/')) {
      return false;
    }
  }

  return true;
}

/**
 * Resolves full working datasheet links (in-app interactive sheet + external manufacturer/AllDataSheet/distributor).
 */
export function resolveCatalogDatasheetLinks(
  entry: Partial<ComponentTemplate> & { type: string; name?: string }
): ResolvedCatalogDatasheetLinks {
  const id = getCatalogDatasheetId({
    templateId: entry.templateId,
    type: entry.type,
    name: entry.name || entry.type,
    partNumber: entry.partNumber,
    manufacturerPartNumber: entry.manufacturerPartNumber,
  });

  const cleanSearchTerm = getCleanDatasheetSearchTerm(entry);
  const localDatasheetUrl = `/datasheets/${encodeURIComponent(id)}`;
  const allDataSheetUrl = `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(cleanSearchTerm)}`;
  const digiKeyUrl = `https://www.digikey.in/en/products/result?keywords=${encodeURIComponent(cleanSearchTerm)}`;
  const mouserUrl = `https://www.mouser.in/c/?q=${encodeURIComponent(cleanSearchTerm)}`;

  const rawUrl = entry.datasheetUrl?.trim();
  const hasVerifiedExternal = isVerifiedExternalDatasheetUrl(rawUrl);
  const verifiedManufacturerUrl =
    hasVerifiedExternal && rawUrl && !rawUrl.includes('alldatasheet.com') ? rawUrl : undefined;

  // Prefer verified manufacturer PDF/product link if present; otherwise point directly to
  // the working in-app interactive engineering datasheet route (never 404 or Wikipedia).
  const datasheetUrl = hasVerifiedExternal && rawUrl ? rawUrl : localDatasheetUrl;

  return {
    id,
    partNumber: entry.partNumber || entry.manufacturerPartNumber || cleanSearchTerm,
    manufacturer: entry.manufacturer || 'EI House Standard Engineering Reference',
    cleanSearchTerm,
    localDatasheetUrl,
    datasheetUrl,
    verifiedManufacturerUrl,
    allDataSheetUrl,
    digiKeyUrl,
    mouserUrl,
  };
}

/**
 * Infers realistic IEC/JEDEC operating temperature bounds for any component family.
 */
export function inferOperatingTempBounds(entry: Partial<ComponentTemplate>): {
  minC: number;
  maxC: number;
} {
  const ds = (entry.datasheetRatings || {}) as Record<string, unknown>;
  const ep = (entry.electricalParameters || entry.defaultParams || {}) as Record<string, unknown>;

  const rawMin =
    entry.operatingTempMinC ??
    (typeof ds.operatingTempMinC === 'number' ? ds.operatingTempMinC : undefined) ??
    (typeof ep.operatingTempMinC === 'number' ? ep.operatingTempMinC : undefined);
  const rawMax =
    entry.operatingTempMaxC ??
    (typeof ds.operatingTempMaxC === 'number' ? ds.operatingTempMaxC : undefined) ??
    (typeof ep.operatingTempMaxC === 'number' ? ep.operatingTempMaxC : undefined);

  if (typeof rawMin === 'number' && typeof rawMax === 'number' && Number.isFinite(rawMin) && Number.isFinite(rawMax)) {
    return { minC: rawMin, maxC: rawMax };
  }

  // Parse string forms like "-40°C to +85°C" or "-55°C to +150°C"
  const tempStr = String(ds['Operating Temp'] || ds['Operating Temperature'] || ds.operatingTemp || '');
  const match = tempStr.match(/(-?\d+)\s*°?C?\s*(?:to|–|-|~)\s*\+?(-?\d+)\s*°?C?/i);
  if (match) {
    return { minC: parseInt(match[1], 10), maxC: parseInt(match[2], 10) };
  }

  const cat25 = (entry.category25Id || '').toLowerCase();
  const cat = (entry.category || '').toLowerCase();
  const t = (entry.type || '').toUpperCase();

  if (cat25 === 'measuring_instruments' || cat === 'instruments' || t.startsWith('METER_')) {
    return { minC: -10, maxC: 50 };
  }
  if (cat25 === 'batteries_power_sources' || cat === 'power' || t.includes('BATTERY')) {
    return { minC: -20, maxC: 60 };
  }
  if (cat25 === 'motors_drives' || cat === 'motor_control' || t.startsWith('MOTOR_')) {
    return { minC: -20, maxC: 80 };
  }
  if (cat25 === 'switchgear_controlgear' || cat === 'relays_contactors' || t.startsWith('CONTACTOR')) {
    return { minC: -25, maxC: 70 };
  }
  if (cat25 === 'circuit_protection' || cat25 === 'protection_devices' || cat === 'protection') {
    return { minC: -40, maxC: 85 };
  }
  if (cat25 === 'optoelectronics_displays' || cat === 'displays' || t.includes('LCD') || t.includes('OLED')) {
    return { minC: -20, maxC: 70 };
  }
  if (cat === 'passive' || cat25 === 'resistors' || cat25 === 'capacitors' || cat25 === 'inductors_transformers') {
    return { minC: -55, maxC: 125 };
  }
  if (cat === 'semiconductors' || cat25 === 'diodes' || cat25 === 'transistors' || cat25 === 'thyristors_power_semis') {
    return { minC: -55, maxC: 150 };
  }
  return { minC: -40, maxC: 85 };
}

function formatTempLabel(minC: number, maxC: number): string {
  const maxStr = maxC >= 0 ? `+${maxC}°C` : `${maxC}°C`;
  return `${minC}°C to ${maxStr}`;
}

/**
 * Enforces complete 4-level taxonomy, series, operating temperature, and working datasheet URLs
 * across every entry in MASTER_TAXONOMY_ENTRIES and the 174 legacy templates.
 */
export function enforceCatalogDatasheetStandard(
  entry: ComponentTemplate,
  resolvedCategoryName?: string
): void {
  const links = resolveCatalogDatasheetLinks(entry);
  const { minC, maxC } = inferOperatingTempBounds(entry);
  const tempLabel = formatTempLabel(minC, maxC);

  // 1. 4-Level Taxonomy Enforcement (Category -> Type -> Subtype -> Sub-Subtype)
  if (!entry.familyType || !entry.familyType.trim()) {
    entry.familyType =
      resolvedCategoryName ||
      (entry.category ? entry.category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'General Components');
  }
  if (!entry.subType || !entry.subType.trim()) {
    entry.subType =
      (entry.subCategory && entry.subCategory.trim()) ||
      entry.familyType;
  }
  if (!entry.subSubType || !entry.subSubType.trim()) {
    entry.subSubType = entry.name || entry.componentName || entry.type;
  }
  if (!entry.series || !entry.series.trim()) {
    entry.series = links.cleanSearchTerm;
  }

  // 2. Identity & Manufacturer Part Numbers
  entry.manufacturer = entry.manufacturer || links.manufacturer;
  entry.partNumber = entry.partNumber || links.partNumber;
  entry.manufacturerPartNumber = entry.manufacturerPartNumber || entry.partNumber;

  // 3. Operating Temperature
  entry.operatingTempMinC = minC;
  entry.operatingTempMaxC = maxC;

  // 4. Working Datasheet URL (never dead eihouseindia.in/eihouse.in, never Wikipedia, never bare root)
  entry.datasheetUrl = links.datasheetUrl;

  // 5. Enrich datasheetRatings & electricalParameters cleanly without clobbering existing keys
  const ratings = (entry.datasheetRatings || {}) as Record<string, string | number | boolean>;
  if (!('Operating Temp' in ratings) && !('operatingTempMinC' in ratings) && !('Operating Temperature' in ratings)) {
    ratings['Operating Temp'] = tempLabel;
  }
  if (!('operatingTempMinC' in ratings)) ratings.operatingTempMinC = minC;
  if (!('operatingTempMaxC' in ratings)) ratings.operatingTempMaxC = maxC;
  if (!('manufacturer' in ratings) && !('Manufacturer' in ratings)) {
    ratings.manufacturer = entry.manufacturer;
  }
  if (!('partNumber' in ratings) && !('Part Number' in ratings)) {
    ratings.partNumber = entry.partNumber;
  }
  if (!('series' in ratings) && !('Series' in ratings)) {
    ratings.series = entry.series;
  }

  // Replace any dead datasheet_url embedded inside datasheetRatings or electricalParameters
  if (typeof ratings.datasheet_url === 'string' && !isVerifiedExternalDatasheetUrl(ratings.datasheet_url)) {
    ratings.datasheet_url = links.localDatasheetUrl;
  }
  entry.datasheetRatings = ratings;

  if (entry.electricalParameters && typeof entry.electricalParameters === 'object') {
    const ep = entry.electricalParameters as Record<string, string | number | boolean>;
    if (typeof ep.datasheet_url === 'string' && !isVerifiedExternalDatasheetUrl(ep.datasheet_url)) {
      ep.datasheet_url = links.localDatasheetUrl;
    }
  }
}

export function isTaxonomyEntry(entry: ComponentTemplate): entry is ComponentTaxonomyEntry {
  return Boolean(entry.templateId);
}
