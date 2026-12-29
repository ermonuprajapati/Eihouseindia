import type { ComponentTemplate } from '@/modules/engineering-lab/circuit-engine/taxonomy/types';
import { getCategory25ForComponent } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';
import {
  buildCatalogSummaryFromTemplate,
  filterCatalogRecords,
  type SearchSlimEntry,
} from '@/modules/datasheets/catalog-summary-helper';
import type {
  CatalogCategorySummary,
  CatalogDatasheetPageResult,
  CatalogDatasheetSummary,
} from '@/modules/datasheets/catalog-index';

const BUCKET_COUNT = 256;
const ALIAS_BUCKET_COUNT = 64;
const MAX_JSON_CACHE_ENTRIES = 40;

interface CatalogSampleItem {
  id: string;
  partNumber: string;
  manufacturer: string;
  footprint: string;
  localDatasheetUrl: string;
  familyType: string;
}

interface CatalogMeta {
  total: number;
  categories: CatalogCategorySummary[];
  allFamilies: string[];
  allSubTypes: string[];
  firstPageItems: CatalogDatasheetSummary[];
  catSamples?: Record<string, CatalogSampleItem[]>;
}

const jsonCache = new Map<string, unknown>();

function setCachedJson(key: string, value: unknown): void {
  if (jsonCache.has(key)) {
    jsonCache.delete(key);
  }
  while (jsonCache.size >= MAX_JSON_CACHE_ENTRIES) {
    const oldestKey = jsonCache.keys().next().value;
    if (!oldestKey) break;
    jsonCache.delete(oldestKey);
  }
  jsonCache.set(key, value);
}

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function getBucketId(dsIdLower: string): string {
  return (fnv1aHash(dsIdLower) % BUCKET_COUNT).toString(16).padStart(2, '0');
}

function getAliasBucketId(aliasKey: string): string {
  return (fnv1aHash(aliasKey) % ALIAS_BUCKET_COUNT).toString(16).padStart(2, '0');
}

async function readCatalogAssetJson<T>(relPath: string): Promise<T | null> {
  if (jsonCache.has(relPath)) {
    const hit = jsonCache.get(relPath) as T;
    jsonCache.delete(relPath);
    jsonCache.set(relPath, hit);
    return hit;
  }

  // 1. Cloudflare Workers Static Assets binding (production runtime)
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const ctx = await getCloudflareContext({ async: true });
    const assets = ctx?.env?.ASSETS;
    if (assets) {
      const res = await assets.fetch(new Request(`https://assets.local/data/catalog/${relPath}`));
      if (res.ok) {
        const parsed = (await res.json()) as T;
        setCachedJson(relPath, parsed);
        return parsed;
      }
    }
  } catch {
    // Fallback to local filesystem in Node.js / next build / Vitest
  }

  // 2. Local Node.js filesystem fallback
  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const filePath = path.join(process.cwd(), 'public', 'data', 'catalog', relPath);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as T;
    setCachedJson(relPath, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function findCatalogEntryByDatasheetSlugAsync(
  slugSegments: string | string[]
): Promise<ComponentTemplate | undefined> {
  const segments = Array.isArray(slugSegments) ? slugSegments : [slugSegments];
  const rawLast = decodeURIComponent(segments[segments.length - 1] || '').trim();
  if (!rawLast) return undefined;
  const noExt = rawLast.replace(/\.(pdf|html|json)$/i, '');

  const normPart = noExt.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const slugLower = noExt.toLowerCase();

  // Fast path: 99%+ of canonical datasheet URLs use templateId/catalogId as the direct bucket key,
  // saving alias shard reads and lowering Cloudflare Worker CPU time on uncached crawls.
  if (slugLower && !slugLower.startsWith('ds-')) {
    const directBucketId = getBucketId(slugLower);
    const directBucket = await readCatalogAssetJson<Record<string, ComponentTemplate>>(
      `buckets/${directBucketId}.json`
    );
    if (directBucket && Object.prototype.hasOwnProperty.call(directBucket, slugLower)) {
      return directBucket[slugLower];
    }
  }

  const candidateKeys = [
    `ds:${slugLower}`,
    `tid:${noExt}`,
    `type:${noExt.toUpperCase()}`,
    ...(normPart ? [`part:${normPart}`] : []),
    `slug:${slugLower}`,
  ];

  let dsIdLower: string | undefined;
  for (const key of candidateKeys) {
    const aliasShardId = getAliasBucketId(key);
    const shard = await readCatalogAssetJson<Record<string, string>>(`aliases/${aliasShardId}.json`);
    if (shard && shard[key]) {
      dsIdLower = shard[key];
      break;
    }
  }

  if (!dsIdLower) return undefined;

  const bucketId = getBucketId(dsIdLower);
  const bucket = await readCatalogAssetJson<Record<string, ComponentTemplate>>(
    `buckets/${bucketId}.json`
  );
  return bucket?.[dsIdLower];
}

export async function getSingleCatalogDatasheetAsync(singleId: string) {
  const match = await findCatalogEntryByDatasheetSlugAsync(singleId);
  if (!match) return null;
  const cat25 = getCategory25ForComponent(match);
  const links = resolveCatalogDatasheetLinks(match);
  return {
    ...match,
    categoryName: cat25.name,
    categoryNumber: cat25.number,
    links,
  };
}

export async function getRelatedDatasheetsByCatAsync(
  cat25Id: string,
  familyType: string | undefined,
  excludeCanonicalPath: string
) {
  const catSamples = await readCatalogAssetJson<Record<string, CatalogSampleItem[]>>('cat-samples.json');
  const pool =
    catSamples?.[cat25Id] ||
    (await readCatalogAssetJson<CatalogMeta>('meta.json'))?.catSamples?.[cat25Id] ||
    [];
  const byFamily = familyType ? pool.filter((item) => item.familyType === familyType) : [];
  const selectedPool = byFamily.length > 1 ? byFamily : pool;

  return selectedPool
    .filter((item) => item.localDatasheetUrl !== excludeCanonicalPath)
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      partNumber: item.partNumber,
      manufacturer: item.manufacturer,
      footprint: item.footprint,
      localDatasheetUrl: item.localDatasheetUrl,
    }));
}

async function hydrateSlimEntries(slimItems: SearchSlimEntry[]): Promise<CatalogDatasheetSummary[]> {
  const uniqueBuckets = Array.from(new Set(slimItems.map((item) => item.b)));
  const bucketEntries = await Promise.all(
    uniqueBuckets.map(async (b) => [
      b,
      await readCatalogAssetJson<Record<string, ComponentTemplate>>(`buckets/${b}.json`),
    ] as const)
  );
  const bucketMap = new Map(bucketEntries);
  const out: CatalogDatasheetSummary[] = [];

  for (const slim of slimItems) {
    const template = bucketMap.get(slim.b)?.[slim.i];
    if (template) {
      out.push(buildCatalogSummaryFromTemplate(template));
    }
  }
  return out;
}

export async function getCatalogDatasheetPageAsync(options?: {
  q?: string;
  cat25?: string;
  family?: string;
  subType?: string;
  subSubType?: string;
  page?: number;
  limit?: number;
}): Promise<CatalogDatasheetPageResult> {
  const q = (options?.q || '').trim();
  const cat25Filter = (options?.cat25 || 'all').trim();
  const familyFilter = (options?.family || 'all').trim();
  const subTypeFilter = (options?.subType || 'all').trim();
  const subSubTypeFilter = (options?.subSubType || 'all').trim();
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(60, Math.max(1, options?.limit ?? 24));

  const meta = await readCatalogAssetJson<CatalogMeta>('meta.json');
  if (!meta) {
    return {
      total: 0,
      filteredTotal: 0,
      page: 1,
      limit,
      totalPages: 1,
      categories: [],
      familyTypes: [],
      subTypes: [],
      subSubTypes: [],
      items: [],
    };
  }

  const isUnfiltered =
    (!cat25Filter || cat25Filter === 'all') &&
    (!familyFilter || familyFilter === 'all') &&
    (!subTypeFilter || subTypeFilter === 'all') &&
    (!subSubTypeFilter || subSubTypeFilter === 'all') &&
    !q;

  if (isUnfiltered) {
    const filteredTotal = meta.total;
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const safePage = Math.min(page, totalPages);

    if (limit === 24) {
      const pageItems =
        safePage === 1
          ? meta.firstPageItems
          : await readCatalogAssetJson<CatalogDatasheetSummary[]>(`pages/all-${safePage}.json`);
      if (pageItems) {
        return {
          total: meta.total,
          filteredTotal,
          page: safePage,
          limit: 24,
          totalPages,
          categories: meta.categories,
          familyTypes: [],
          subTypes: [],
          subSubTypes: [],
          items: pageItems,
        };
      }
    }

    const index = (await readCatalogAssetJson<CatalogDatasheetSummary[]>('index.json')) || [];
    const start = (safePage - 1) * limit;
    return {
      total: meta.total,
      filteredTotal,
      page: safePage,
      limit,
      totalPages,
      categories: meta.categories,
      familyTypes: [],
      subTypes: [],
      subSubTypes: [],
      items: index.slice(start, start + limit),
    };
  }

  if (cat25Filter && cat25Filter !== 'all') {
    const safeCat = cat25Filter.replace(/[^a-zA-Z0-9_-]/g, '');
    const catItems =
      (await readCatalogAssetJson<CatalogDatasheetSummary[]>(`cat/${safeCat}.json`)) || [];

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

  // Unfiltered by category (all categories) + search/facet filter: use search-slim.json
  // instead of the 10MB+ full index.json, then hydrate only the page slice from buckets/.
  const slimAll = await readCatalogAssetJson<SearchSlimEntry[]>('search-slim.json');
  if (slimAll) {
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
    const items = await hydrateSlimEntries(filtered.slice(start, start + limit));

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
  }

  const index = (await readCatalogAssetJson<CatalogDatasheetSummary[]>('index.json')) || [];
  const { filtered, familyTypes, subTypes, subSubTypes } = filterCatalogRecords(
    index,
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
