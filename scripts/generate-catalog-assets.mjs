import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import esbuild from 'esbuild';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'data', 'catalog');
const BUCKET_COUNT = 256;
const ALIAS_BUCKET_COUNT = 64;
const MAX_ADMIN_SHARD_BYTES = 8_000_000;
const DEFAULT_PAGE_SIZE = 24;
const INTERNAL_RATING_KEYS = new Set([
  'id',
  'name',
  'datasheet_url',
  'simulation_model_available',
]);

function trimSummaryRatings(ratings) {
  if (!ratings || typeof ratings !== 'object') return {};
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(ratings)) {
    if (INTERNAL_RATING_KEYS.has(k) || v === undefined || v === null || v === '') continue;
    out[k] = v;
    count++;
    if (count >= 4) break;
  }
  return out;
}

function truncateDescription(desc) {
  const s = String(desc || '');
  return s.length > 220 ? `${s.slice(0, 217)}...` : s;
}

function fnv1aHash(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function getBucketId(dsId) {
  return (fnv1aHash(dsId.toLowerCase()) % BUCKET_COUNT).toString(16).padStart(2, '0');
}

function getAliasBucketId(aliasKey) {
  return (fnv1aHash(aliasKey) % ALIAS_BUCKET_COUNT).toString(16).padStart(2, '0');
}

function main() {
  const start = Date.now();
  const entrySource = `
    export { COMPONENT_CATALOG } from './src/modules/engineering-lab/circuit-engine/component-catalog';
    export { MASTER_25_CATEGORIES, getCategory25ForComponent } from './src/modules/engineering-lab/circuit-engine/component-categories-25';
    export { resolveCatalogDatasheetLinks, getCatalogDatasheetId } from './src/modules/datasheets/catalog-datasheet-resolver';
  `;

  const built = esbuild.buildSync({
    stdin: {
      contents: entrySource,
      resolveDir: ROOT,
      sourcefile: 'catalog-gen-entry.ts',
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    tsconfig: path.join(ROOT, 'tsconfig.json'),
  });

  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', built.outputFiles[0].text);
  fn(mod.exports, require, mod);

  const {
    COMPONENT_CATALOG,
    MASTER_25_CATEGORIES,
    getCategory25ForComponent,
    resolveCatalogDatasheetLinks,
    getCatalogDatasheetId,
  } = mod.exports;

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT_DIR, 'buckets'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DIR, 'aliases'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DIR, 'cat'), { recursive: true });
  fs.mkdirSync(path.join(OUT_DIR, 'pages'), { recursive: true });

  const catCounts = {};
  const famSet = new Set();
  const subSet = new Set();
  const catSamples = {};
  const byCategory = {};

  const indexItems = [];
  const searchSlimItems = [];
  const buckets = Array.from({ length: BUCKET_COUNT }, () => ({}));
  const aliasBuckets = Array.from({ length: ALIAS_BUCKET_COUNT }, () => ({}));

  const setAliasIfEmpty = (key, targetDsId) => {
    if (!key) return;
    const shard = aliasBuckets[Number.parseInt(getAliasBucketId(key), 16)];
    if (!(key in shard)) {
      shard[key] = targetDsId;
    }
  };

  for (const entry of COMPONENT_CATALOG) {
    const c25 = getCategory25ForComponent(entry);
    catCounts[c25.id] = (catCounts[c25.id] || 0) + 1;
    if (entry.familyType) famSet.add(entry.familyType);
    if (entry.subType) subSet.add(entry.subType);

    const links = resolveCatalogDatasheetLinks(entry);
    const dsId = getCatalogDatasheetId(entry);
    const dsIdLower = dsId.toLowerCase();
    const part = entry.manufacturerPartNumber || entry.partNumber || entry.type;

    const summary = {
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
      description: truncateDescription(entry.description),
      footprint: entry.footprint || 'Standard',
      packageType: entry.packageType || 'THT',
      mountingType: entry.mountingType || 'THT',
      simulationStatus: entry.simulationStatus || 'behavioral',
      pinCount: Array.isArray(entry.pins) ? entry.pins.length : 0,
      operatingTempMinC: entry.operatingTempMinC,
      operatingTempMaxC: entry.operatingTempMaxC,
      datasheetRatings: trimSummaryRatings(entry.datasheetRatings),
      localDatasheetUrl: links.localDatasheetUrl,
      datasheetUrl: links.datasheetUrl,
      verifiedManufacturerUrl: links.verifiedManufacturerUrl || null,
      allDataSheetUrl: links.allDataSheetUrl,
    };

    const bucketId = getBucketId(dsIdLower);
    indexItems.push(summary);
    searchSlimItems.push({
      i: dsIdLower,
      b: bucketId,
      p: summary.partNumber,
      n: summary.name,
      t: summary.type,
      m: summary.manufacturer,
      c: c25.id,
      f: summary.familyType,
      s: summary.subType,
      ss: summary.subSubType,
      sr: summary.series,
      fp: summary.footprint,
      tid: summary.templateId,
    });
    if (!byCategory[c25.id]) byCategory[c25.id] = [];
    byCategory[c25.id].push(summary);

    if (!catSamples[c25.id]) catSamples[c25.id] = [];
    if (catSamples[c25.id].length < 16) {
      catSamples[c25.id].push({
        id: summary.id,
        partNumber: summary.partNumber,
        manufacturer: summary.manufacturer,
        footprint: summary.footprint,
        localDatasheetUrl: summary.localDatasheetUrl,
        familyType: summary.familyType,
      });
    }

    const bucketIdx = Number.parseInt(getBucketId(dsIdLower), 16);
    if (!buckets[bucketIdx][dsIdLower]) {
      buckets[bucketIdx][dsIdLower] = entry;
    }

    setAliasIfEmpty(`ds:${dsIdLower}`, dsIdLower);
    if (entry.templateId) setAliasIfEmpty(`tid:${entry.templateId}`, dsIdLower);
    if (entry.type) setAliasIfEmpty(`type:${String(entry.type).toUpperCase()}`, dsIdLower);
    const normPartKey = String(entry.manufacturerPartNumber || entry.partNumber || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (normPartKey) setAliasIfEmpty(`part:${normPartKey}`, dsIdLower);
    if (entry.subSubType) {
      setAliasIfEmpty(
        `slug:${entry.subSubType.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        dsIdLower
      );
    }
    if (entry.partNumber) {
      setAliasIfEmpty(
        `slug:${entry.partNumber.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        dsIdLower
      );
    }
  }

  const categories = MASTER_25_CATEGORIES.filter((c) => (catCounts[c.id] || 0) > 0).map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    label: c.label,
    count: catCounts[c.id] || 0,
  }));

  const allFamilies = Array.from(famSet).sort();
  const allSubTypes = Array.from(subSet).sort();

  const meta = {
    total: indexItems.length,
    categories,
    allFamilies,
    allSubTypes,
    firstPageItems: indexItems.slice(0, DEFAULT_PAGE_SIZE),
  };

  fs.writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta));
  fs.writeFileSync(path.join(OUT_DIR, 'cat-samples.json'), JSON.stringify(catSamples));
  fs.writeFileSync(path.join(OUT_DIR, 'search-slim.json'), JSON.stringify(searchSlimItems));
  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(indexItems));

  const totalPages = Math.max(1, Math.ceil(indexItems.length / DEFAULT_PAGE_SIZE));
  for (let page = 1; page <= totalPages; page++) {
    const startIdx = (page - 1) * DEFAULT_PAGE_SIZE;
    fs.writeFileSync(
      path.join(OUT_DIR, 'pages', `all-${page}.json`),
      JSON.stringify(indexItems.slice(startIdx, startIdx + DEFAULT_PAGE_SIZE))
    );
  }

  for (let i = 0; i < ALIAS_BUCKET_COUNT; i++) {
    const aliasId = i.toString(16).padStart(2, '0');
    fs.writeFileSync(
      path.join(OUT_DIR, 'aliases', `${aliasId}.json`),
      JSON.stringify(aliasBuckets[i])
    );
  }

  for (const [catId, list] of Object.entries(byCategory)) {
    fs.writeFileSync(path.join(OUT_DIR, 'cat', `${catId}.json`), JSON.stringify(list));
  }

  for (let i = 0; i < BUCKET_COUNT; i++) {
    const bucketId = i.toString(16).padStart(2, '0');
    fs.writeFileSync(
      path.join(OUT_DIR, 'buckets', `${bucketId}.json`),
      JSON.stringify(buckets[i])
    );
  }

  for (const existingFile of fs.readdirSync(OUT_DIR)) {
    if (/^admin-catalog-\d+\.json$/.test(existingFile)) {
      fs.unlinkSync(path.join(OUT_DIR, existingFile));
    }
  }

  const adminShards = [];
  let currentShard = [];
  let currentShardBytes = 2; // '[' and ']'

  for (const item of COMPONENT_CATALOG) {
    const serializedItem = JSON.stringify(item);
    const itemBytes = Buffer.byteLength(serializedItem, 'utf8') + (currentShard.length > 0 ? 1 : 0);
    if (currentShard.length > 0 && currentShardBytes + itemBytes > MAX_ADMIN_SHARD_BYTES) {
      adminShards.push(currentShard);
      currentShard = [];
      currentShardBytes = 2;
    }
    currentShard.push(item);
    currentShardBytes += Buffer.byteLength(serializedItem, 'utf8') + (currentShard.length > 1 ? 1 : 0);
  }
  if (currentShard.length > 0) {
    adminShards.push(currentShard);
  }

  const shardSizes = [];
  const manifestShards = [];
  for (let i = 0; i < adminShards.length; i++) {
    const file = `admin-catalog-${i}.json`;
    const shardPath = path.join(OUT_DIR, file);
    const jsonPayload = JSON.stringify(adminShards[i]);
    fs.writeFileSync(shardPath, jsonPayload);
    const bytes = fs.statSync(shardPath).size;
    shardSizes.push((bytes / 1024 / 1024).toFixed(2) + 'MB');
    manifestShards.push({ file, count: adminShards[i].length, bytes });
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'admin-catalog-manifest.json'),
    JSON.stringify({
      shardCount: manifestShards.length,
      maxShardBytes: MAX_ADMIN_SHARD_BYTES,
      shards: manifestShards,
    })
  );

  const indexSizeMB = (fs.statSync(path.join(OUT_DIR, 'index.json')).size / 1024 / 1024).toFixed(2);
  console.log(
    `[generate-catalog-assets] Generated ${indexItems.length} entries into public/data/catalog in ${Date.now() - start}ms (index.json=${indexSizeMB}MB, adminShards=${shardSizes.join(',')})`
  );
}

main();
