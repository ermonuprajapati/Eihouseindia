import type { ComponentTemplate } from '@/modules/engineering-lab/circuit-engine/taxonomy/types';
import { getCategory25ForComponent } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';
import type { CatalogDatasheetSummary } from '@/modules/datasheets/catalog-index';

export interface SearchSlimEntry {
  i: string;
  b: string;
  p: string;
  n: string;
  t: string;
  m: string;
  c: string;
  f: string;
  s: string;
  ss: string;
  sr: string;
  fp: string;
  tid: string | null;
}

const INTERNAL_RATING_KEYS = new Set([
  'id',
  'name',
  'datasheet_url',
  'simulation_model_available',
]);

export function trimSummaryRatings(
  ratings?: Record<string, unknown>
): Record<string, string | number | boolean> {
  if (!ratings || typeof ratings !== 'object') return {};
  const out: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const [k, v] of Object.entries(ratings)) {
    if (INTERNAL_RATING_KEYS.has(k) || v === undefined || v === null || v === '') continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
      count++;
      if (count >= 4) break;
    }
  }
  return out;
}

export function buildCatalogSummaryFromTemplate(
  entry: ComponentTemplate
): CatalogDatasheetSummary {
  const c25 = getCategory25ForComponent(entry);
  const links = resolveCatalogDatasheetLinks(entry);
  const part = entry.manufacturerPartNumber || entry.partNumber || entry.type;
  const rawDesc = String(entry.description || '');
  const description = rawDesc.length > 220 ? `${rawDesc.slice(0, 217)}...` : rawDesc;

  return {
    id: links.id,
    templateId: entry.templateId || null,
    type: entry.type,
    name: entry.name,
    partNumber: part,
    manufacturer: entry.manufacturer || 'Standard Reference',
    series: entry.series || links.cleanSearchTerm,
    category25Id: c25.id,
    categoryNumber: c25.number,
    categoryName: c25.name,
    familyType: entry.familyType || c25.name,
    subType: entry.subType || entry.subCategory || 'General',
    subSubType: entry.subSubType || entry.name,
    defaultValue: entry.defaultValue,
    description,
    footprint: entry.footprint || 'Standard',
    packageType: entry.packageType || 'THT',
    mountingType: entry.mountingType || 'THT',
    simulationStatus: entry.simulationStatus || 'behavioral',
    pinCount: Array.isArray(entry.pins) ? entry.pins.length : 0,
    operatingTempMinC: entry.operatingTempMinC,
    operatingTempMaxC: entry.operatingTempMaxC,
    datasheetRatings: trimSummaryRatings(entry.datasheetRatings as Record<string, unknown>),
    localDatasheetUrl: links.localDatasheetUrl,
    datasheetUrl: links.datasheetUrl,
    verifiedManufacturerUrl: links.verifiedManufacturerUrl || null,
    allDataSheetUrl: links.allDataSheetUrl,
  };
}

export function matchesCatalogSearchFields(
  fields: Array<string | null | undefined>,
  partNumber: string | undefined,
  q: string,
  normQ: string
): boolean {
  for (const f of fields) {
    if (f && f.toLowerCase().includes(q)) return true;
  }
  if (normQ.length > 0) {
    const normPart = (partNumber || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normPart.includes(normQ)) return true;
  }
  return false;
}

export function filterCatalogRecords<T>(
  records: T[],
  accessor: (item: T) => {
    partNumber?: string;
    name?: string;
    type?: string;
    manufacturer?: string;
    familyType?: string;
    subType?: string;
    subSubType?: string;
    series?: string;
    footprint?: string;
    templateId?: string | null;
  },
  options: {
    q: string;
    familyFilter: string;
    subTypeFilter: string;
    subSubTypeFilter: string;
  }
): {
  filtered: T[];
  familyTypes: string[];
  subTypes: string[];
  subSubTypes: string[];
} {
  let filtered = records;
  const familySet = new Set<string>();
  for (const item of filtered) {
    const fam = accessor(item).familyType;
    if (fam) familySet.add(fam);
  }
  const familyTypes = Array.from(familySet).sort();

  if (options.familyFilter && options.familyFilter !== 'all') {
    filtered = filtered.filter((item) => accessor(item).familyType === options.familyFilter);
  }

  const subTypeSet = new Set<string>();
  for (const item of filtered) {
    const sub = accessor(item).subType;
    if (sub) subTypeSet.add(sub);
  }
  const subTypes = Array.from(subTypeSet).sort();

  if (options.subTypeFilter && options.subTypeFilter !== 'all') {
    filtered = filtered.filter((item) => accessor(item).subType === options.subTypeFilter);
  }

  const subSubTypeSet = new Set<string>();
  for (const item of filtered) {
    const subSub = accessor(item).subSubType;
    if (subSub) subSubTypeSet.add(subSub);
  }
  const subSubTypes = Array.from(subSubTypeSet).sort();

  if (options.subSubTypeFilter && options.subSubTypeFilter !== 'all') {
    filtered = filtered.filter((item) => accessor(item).subSubType === options.subSubTypeFilter);
  }

  if (options.q) {
    const qLower = options.q.toLowerCase();
    const normQ = qLower.replace(/[^a-z0-9]/g, '');
    filtered = filtered.filter((item) => {
      const a = accessor(item);
      return matchesCatalogSearchFields(
        [
          a.partNumber,
          a.name,
          a.type,
          a.manufacturer,
          a.familyType,
          a.subType,
          a.subSubType,
          a.series,
          a.footprint,
          a.templateId,
        ],
        a.partNumber,
        qLower,
        normQ
      );
    });
  }

  return { filtered, familyTypes, subTypes, subSubTypes };
}
