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

  // Category counts across full 8,880 catalog
  const catCounts: Record<string, number> = { all: COMPONENT_CATALOG.length };
  for (const item of COMPONENT_CATALOG) {
    const c25 = getCategory25ForComponent(item);
    catCounts[c25.id] = (catCounts[c25.id] || 0) + 1;
  }

  // Filter by Category25
  let filtered = COMPONENT_CATALOG;
  if (cat25Filter && cat25Filter !== 'all') {
    filtered = filtered.filter((item) => getCategory25ForComponent(item).id === cat25Filter);
  }

  // Filter by keyword before deriving family/subtype options or after? After category, derive familyTypes!
  const familySet = new Set<string>();
  for (const item of filtered) {
    if (item.familyType) familySet.add(item.familyType);
  }
  const familyTypes = Array.from(familySet).sort();

  if (familyFilter && familyFilter !== 'all') {
    filtered = filtered.filter((item) => item.familyType === familyFilter);
  }

  const subTypeSet = new Set<string>();
  for (const item of filtered) {
    if (item.subType) subTypeSet.add(item.subType);
  }
  const subTypes = Array.from(subTypeSet).sort();

  if (subTypeFilter && subTypeFilter !== 'all') {
    filtered = filtered.filter((item) => item.subType === subTypeFilter);
  }

  const subSubTypeSet = new Set<string>();
  for (const item of filtered) {
    if (item.subSubType) subSubTypeSet.add(item.subSubType);
  }
  const subSubTypes = Array.from(subSubTypeSet).sort();

  if (subSubTypeFilter && subSubTypeFilter !== 'all') {
    filtered = filtered.filter((item) => item.subSubType === subSubTypeFilter);
  }

  if (q) {
    const normQ = q.replace(/[^a-z0-9]/g, '');
    filtered = filtered.filter((item) => {
      const part = (item.manufacturerPartNumber || item.partNumber || '').toLowerCase();
      const normPart = part.replace(/[^a-z0-9]/g, '');
      return (
        part.includes(q) ||
        (normQ.length > 0 && normPart.includes(normQ)) ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.type || '').toLowerCase().includes(q) ||
        (item.manufacturer || '').toLowerCase().includes(q) ||
        (item.familyType || '').toLowerCase().includes(q) ||
        (item.subType || '').toLowerCase().includes(q) ||
        (item.subSubType || '').toLowerCase().includes(q) ||
        (item.series || '').toLowerCase().includes(q) ||
        (item.footprint || '').toLowerCase().includes(q) ||
        (item.templateId || '').toLowerCase().includes(q)
      );
    });
  }

  const filteredTotal = filtered.length;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const slice = filtered.slice(start, start + limit);

  const items = slice.map((item) => {
    const c25 = getCategory25ForComponent(item);
    const links = resolveCatalogDatasheetLinks(item);
    return {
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
      datasheetRatings: item.datasheetRatings || {},
      localDatasheetUrl: links.localDatasheetUrl,
      datasheetUrl: links.datasheetUrl,
      verifiedManufacturerUrl: links.verifiedManufacturerUrl || null,
      allDataSheetUrl: links.allDataSheetUrl,
    };
  });

  const categories = MASTER_25_CATEGORIES.filter((c) => (catCounts[c.id] || 0) > 0).map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    label: c.label,
    count: catCounts[c.id] || 0,
  }));

  return NextResponse.json({
    total: COMPONENT_CATALOG.length,
    filteredTotal,
    page: safePage,
    limit,
    totalPages,
    categories,
    familyTypes,
    subTypes,
    subSubTypes,
    items,
  });
}
