import type { ComponentTemplate } from '@/modules/engineering-lab/circuit-engine/taxonomy/types';
import type {
  CatalogCategorySummary,
  CatalogDatasheetPageResult,
  CatalogDatasheetSummary,
} from '@/modules/datasheets/catalog-index';
import {
  buildCatalogSummaryFromTemplate,
  filterCatalogRecords,
  type SearchSlimEntry,
} from '@/modules/datasheets/catalog-summary-helper';

interface ClientCatalogMeta {
  total: number;
  categories: CatalogCategorySummary[];
  allFamilies: string[];
  allSubTypes: string[];
  firstPageItems: CatalogDatasheetSummary[];
}

const staticJsonCache = new Map<string, Promise<unknown>>();

function fetchStaticCatalogJson<T>(relPath: string): Promise<T> {
  const cached = staticJsonCache.get(relPath);
  if (cached) {
    return cached as Promise<T>;
  }
  const promise = fetch(`/data/catalog/${relPath}`).then((res) => {
    if (!res.ok) {
      staticJsonCache.delete(relPath);
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json() as Promise<T>;
  });
  staticJsonCache.set(relPath, promise);
  return promise;
}

/**
 * Queries static catalog JSON shards directly from Cloudflare Static Assets (0 ms Worker CPU),
 * falling back to `/api/datasheets/catalog` only if static assets are unavailable.
 */
export async function queryCatalogDatasheetsClient(options: {
  q: string;
  cat25: string;
  family: string;
  subType: string;
  subSubType: string;
  page: number;
  limit?: number;
}): Promise<CatalogDatasheetPageResult | null> {
  const q = options.q.trim();
  const cat25Filter = (options.cat25 || 'all').trim();
  const familyFilter = (options.family || 'all').trim();
  const subTypeFilter = (options.subType || 'all').trim();
  const subSubTypeFilter = (options.subSubType || 'all').trim();
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(60, Math.max(1, options.limit ?? 24));

  try {
    const meta = await fetchStaticCatalogJson<ClientCatalogMeta>('meta.json');
    const isUnfiltered =
      cat25Filter === 'all' &&
      familyFilter === 'all' &&
      subTypeFilter === 'all' &&
      subSubTypeFilter === 'all' &&
      !q;

    if (isUnfiltered && limit === 24) {
      const totalPages = Math.max(1, Math.ceil(meta.total / 24));
      const safePage = Math.min(page, totalPages);
      const items =
        safePage === 1
          ? meta.firstPageItems
          : await fetchStaticCatalogJson<CatalogDatasheetSummary[]>(`pages/all-${safePage}.json`);
      return {
        total: meta.total,
        filteredTotal: meta.total,
        page: safePage,
        limit: 24,
        totalPages,
        categories: meta.categories,
        familyTypes: [],
        subTypes: [],
        subSubTypes: [],
        items,
      };
    }

    if (cat25Filter !== 'all') {
      const safeCat = cat25Filter.replace(/[^a-zA-Z0-9_-]/g, '');
      const catItems = await fetchStaticCatalogJson<CatalogDatasheetSummary[]>(`cat/${safeCat}.json`);
      const { filtered, familyTypes, subTypes, subSubTypes } = filterCatalogRecords(
        catItems,
        (item) => item,
        { q, familyFilter, subTypeFilter, subSubTypeFilter }
      );
      const filteredTotal = filtered.length;
      const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * limit;
      return {
        total: meta.total,
        filteredTotal,
        page: safePage,
        limit,
        totalPages,
        categories: meta.categories,
        familyTypes,
        subTypes,
        subSubTypes,
        items: filtered.slice(start, start + limit),
      };
    }

    const slimAll = await fetchStaticCatalogJson<SearchSlimEntry[]>('search-slim.json');
    const { filtered, familyTypes, subTypes, subSubTypes } = filterCatalogRecords(
      slimAll,
      (item) => ({
        partNumber: item.p,
        name: item.n,
        type: item.t,
        manufacturer: item.m,
        familyType: item.f,
        subType: item.s,
        subSubType: item.ss,
        series: item.sr,
        footprint: item.fp,
        templateId: item.tid,
      }),
      { q, familyFilter, subTypeFilter, subSubTypeFilter }
    );
    const filteredTotal = filtered.length;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const pageSlice = filtered.slice(start, start + limit);

    const uniqueBuckets = Array.from(new Set(pageSlice.map((item) => item.b)));
    const bucketPairs = await Promise.all(
      uniqueBuckets.map(async (b) => [
        b,
        await fetchStaticCatalogJson<Record<string, ComponentTemplate>>(`buckets/${b}.json`),
      ] as const)
    );
    const bucketMap = new Map(bucketPairs);
    const items: CatalogDatasheetSummary[] = [];
    for (const slim of pageSlice) {
      const template = bucketMap.get(slim.b)?.[slim.i];
      if (template) {
        items.push(buildCatalogSummaryFromTemplate(template));
      }
    }

    return {
      total: meta.total,
      filteredTotal,
      page: safePage,
      limit,
      totalPages,
      categories: meta.categories,
      familyTypes,
      subTypes,
      subSubTypes,
      items,
    };
  } catch {
    const params = new URLSearchParams({
      q,
      cat25: cat25Filter,
      family: familyFilter,
      subType: subTypeFilter,
      subSubType: subSubTypeFilter,
      page: String(page),
      limit: String(limit),
    });
    const res = await fetch(`/api/datasheets/catalog?${params.toString()}`);
    if (!res.ok) return null;
    const data = (await res.json()) as CatalogDatasheetPageResult;
    return data && Array.isArray(data.items) ? data : null;
  }
}
