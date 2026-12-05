import { NextRequest, NextResponse } from 'next/server';
import {
  COMPONENT_CATALOG,
  findCatalogEntryByDatasheetSlug,
} from '@/modules/engineering-lab/circuit-engine/component-catalog';
import {
  MASTER_25_CATEGORIES,
  getCategory25ForComponent,
} from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';

export const dynamic = 'force-dynamic';

type IndexedCatalogItem = {
  raw: (typeof COMPONENT_CATALOG)[number];
  cat25Id: string;
  cat25Name: string;
  cat25Number: string;
  searchBlob: string;
  normPart: string;
  summary: {
    id: string;
    templateId: string | null;
    type: string;
    name: string;
    partNumber: string;
    manufacturer: string;
    series: string;
    category25Id: string;
    categoryNumber: string;
    categoryName: string;
    familyType: string;
    subType: string;
    subSubType: string;
    defaultValue: string;
    description: string | undefined;
    footprint: string | undefined;
    packageType: string;
    mountingType: string;
    simulationStatus: string;
    pinCount: number;
    operatingTempMinC: number | undefined;
    operatingTempMaxC: number | undefined;
    datasheetRatings: Record<string, unknown>;
    localDatasheetUrl: string;
    datasheetUrl: string;
    verifiedManufacturerUrl: string | null;
    allDataSheetUrl: string;
  };
};

let cachedCatalogIndex: {
  indexed: IndexedCatalogItem[];
  categories: Array<{ id: string; number: string; name: string; label: string; count: number }>;
  allFamilies: string[];
  allSubTypes: string[];
} | null = null;

function getCatalogIndex() {
  if (cachedCatalogIndex) return cachedCatalogIndex;
  const catCounts: Record<string, number> = {};
  const famSet = new Set<string>();
  const subSet = new Set<string>();
  const indexed: IndexedCatalogItem[] = COMPONENT_CATALOG.map((item) => {
    const c25 = getCategory25ForComponent(item);
    catCounts[c25.id] = (catCounts[c25.id] || 0) + 1;
    if (item.familyType) famSet.add(item.familyType);
    if (item.subType) subSet.add(item.subType);
    const links = resolveCatalogDatasheetLinks(item);
    const part = (item.manufacturerPartNumber || item.partNumber || '').toLowerCase();
    const summary = {
      id: links.id,
      templateId: item.templateId || null,
      type: item.type,
      name: item.name,
      partNumber: item.manufacturerPartNumber || item.partNumber || item.type,
      manufacturer: item.manufacturer || 'Standard Reference',
      series: item.series || links.cleanSearchTerm,
      category25Id: c25.id,
      categoryNumber: c25.number,
      categoryName: c25.name,
      familyType: item.familyType || c25.name,
      subType: item.subType || item.subCategory || 'General',
      subSubType: item.subSubType || item.name,
      defaultValue: item.defaultValue,
      description: item.description,
      footprint: item.footprint,
      packageType: item.packageType || 'THT',
      mountingType: item.mountingType || 'THT',
      simulationStatus: item.simulationStatus || 'behavioral',
      pinCount: item.pins.length,
      operatingTempMinC: item.operatingTempMinC,
      operatingTempMaxC: item.operatingTempMaxC,
      datasheetRatings: (item.datasheetRatings || {}) as Record<string, unknown>,
      localDatasheetUrl: links.localDatasheetUrl,
      datasheetUrl: links.datasheetUrl,
      verifiedManufacturerUrl: links.verifiedManufacturerUrl || null,
      allDataSheetUrl: links.allDataSheetUrl,
    };
    const searchBlob = [
      part,
      item.name,
      item.type,
      item.manufacturer,
      item.familyType,
      item.subType,
      item.subSubType,
      item.series,
      item.footprint,
      item.templateId,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return {
      raw: item,
      cat25Id: c25.id,
      cat25Name: c25.name,
      cat25Number: c25.number,
      searchBlob,
      normPart: part.replace(/[^a-z0-9]/g, ''),
      summary,
    };
  });
  const categories = MASTER_25_CATEGORIES.filter((c) => (catCounts[c.id] || 0) > 0).map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    label: c.label,
    count: catCounts[c.id] || 0,
  }));
  cachedCatalogIndex = {
    indexed,
    categories,
    allFamilies: Array.from(famSet).sort(),
    allSubTypes: Array.from(subSet).sort(),
  };
  return cachedCatalogIndex;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const singleId = searchParams.get('id')?.trim();

  if (singleId) {
    const match = findCatalogEntryByDatasheetSlug(singleId);
    if (!match) {
      return NextResponse.json({ error: 'Component datasheet not found' }, { status: 404 });
    }
    const cat25 = getCategory25ForComponent(match);
    const links = resolveCatalogDatasheetLinks(match);
    return NextResponse.json({
      item: {
        ...match,
        categoryName: cat25.name,
        categoryNumber: cat25.number,
        links,
      },
    });
  }

  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const cat25Filter = (searchParams.get('cat25') || 'all').trim();
  const familyFilter = (searchParams.get('family') || 'all').trim();
  const subTypeFilter = (searchParams.get('subType') || 'all').trim();
  const subSubTypeFilter = (searchParams.get('subSubType') || 'all').trim();
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(searchParams.get('limit') || '24', 10) || 24));

  const index = getCatalogIndex();
  const isUnfiltered =
    (!cat25Filter || cat25Filter === 'all') &&
    (!familyFilter || familyFilter === 'all') &&
    (!subTypeFilter || subTypeFilter === 'all') &&
    (!subSubTypeFilter || subSubTypeFilter === 'all') &&
    !q;

  if (isUnfiltered) {
    const filteredTotal = index.indexed.length;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = index.indexed.slice(start, start + limit).map((e) => e.summary);
    return NextResponse.json({
      total: index.indexed.length,
      filteredTotal,
      page: safePage,
      limit,
      totalPages,
      categories: index.categories,
      familyTypes: index.allFamilies,
      subTypes: index.allSubTypes,
      subSubTypes: [],
      items,
    });
  }

  let filtered = index.indexed;
  if (cat25Filter && cat25Filter !== 'all') {
    filtered = filtered.filter((e) => e.cat25Id === cat25Filter);
  }

  const familySet = new Set<string>();
  for (const e of filtered) {
    if (e.raw.familyType) familySet.add(e.raw.familyType);
  }
  const familyTypes = Array.from(familySet).sort();

  if (familyFilter && familyFilter !== 'all') {
    filtered = filtered.filter((e) => e.raw.familyType === familyFilter);
  }

  const subTypeSet = new Set<string>();
  for (const e of filtered) {
    if (e.raw.subType) subTypeSet.add(e.raw.subType);
  }
  const subTypes = Array.from(subTypeSet).sort();

  if (subTypeFilter && subTypeFilter !== 'all') {
    filtered = filtered.filter((e) => e.raw.subType === subTypeFilter);
  }

  const subSubTypeSet = new Set<string>();
  for (const e of filtered) {
    if (e.raw.subSubType) subSubTypeSet.add(e.raw.subSubType);
  }
  const subSubTypes = Array.from(subSubTypeSet).sort();

  if (subSubTypeFilter && subSubTypeFilter !== 'all') {
    filtered = filtered.filter((e) => e.raw.subSubType === subSubTypeFilter);
  }

  if (q) {
    const normQ = q.replace(/[^a-z0-9]/g, '');
    filtered = filtered.filter(
      (e) => e.searchBlob.includes(q) || (normQ.length > 0 && e.normPart.includes(normQ))
    );
  }

  const filteredTotal = filtered.length;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = filtered.slice(start, start + limit).map((e) => e.summary);

  return NextResponse.json({
    total: index.indexed.length,
    filteredTotal,
    page: safePage,
    limit,
    totalPages,
    categories: index.categories,
    familyTypes,
    subTypes,
    subSubTypes,
    items,
  });
}
