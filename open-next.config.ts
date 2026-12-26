import { defineCloudflareConfig, type OpenNextConfig } from '@opennextjs/cloudflare';
import kvIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache';
import { withRegionalCache } from '@opennextjs/cloudflare/overrides/incremental-cache/regional-cache';
import memoryQueue from '@opennextjs/cloudflare/overrides/queue/memory-queue';

type IncrementalCacheOverride = Parameters<typeof withRegionalCache>[0];

function isKvSkippedEntry(key: string, cacheType?: string): boolean {
  if (cacheType === 'fetch') return true;
  return key.includes('/datasheets/');
}

/**
 * Use Cloudflare Cache API (unlimited free reads/writes) in front of KV, and
 * keep high-cardinality `/datasheets/*` + `fetch` cache entries out of KV so
 * Free Tier stays well under the 1,000 KV writes/day and 100k reads/day caps.
 */
const selectiveKvCache: IncrementalCacheOverride = {
  name: kvIncrementalCache.name,
  get: (key, cacheType) => {
    if (isKvSkippedEntry(key, cacheType)) {
      return Promise.resolve(null);
    }
    return kvIncrementalCache.get(key, cacheType);
  },
  set: (key, value, cacheType) => {
    if (isKvSkippedEntry(key, cacheType)) {
      return Promise.resolve();
    }
    return kvIncrementalCache.set(key, value, cacheType);
  },
  delete: (key) => {
    if (isKvSkippedEntry(key)) {
      return Promise.resolve();
    }
    return kvIncrementalCache.delete(key);
  },
};

const regionalKvCache = withRegionalCache(selectiveKvCache, {
  mode: 'long-lived',
  defaultLongLivedTtlSec: 86400,
  bypassTagCacheOnCacheHit: true,
  shouldLazilyUpdateOnCacheHit: false,
});

const config: OpenNextConfig = {
  ...defineCloudflareConfig({
    incrementalCache: regionalKvCache,
    queue: memoryQueue,
    enableCacheInterception: true,
  }),
  buildCommand: 'npm run build',
};

export default config;
